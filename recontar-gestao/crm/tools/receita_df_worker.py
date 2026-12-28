#!/usr/bin/env python3
"""
RECONTAR - processador gratuito dos DADOS ABERTOS do CNPJ (Receita Federal).

O que faz:
  1. Pergunta ao seu site quais CNAEs estão configurados no CRM e a janela de abertura (ex.: 90 dias).
  2. Baixa, um por vez, os arquivos oficiais da Receita (Estabelecimentos, Empresas, Simples).
  3. Fica só com empresas do DF, ATIVAS, abertas dentro da janela e com CNAE principal ou
     secundário igual a um dos CNAEs do CRM.
  4. Envia para a Captação do CRM em lotes de 100. Empresa que já está na fila é atualizada.

Precisa só de Python 3.9+ (nada para instalar). Variáveis de ambiente:
  RCRM_SITE          endereço do site, ex.: https://rebecacontabilidade.com.br
  RCRM_IMPORT_TOKEN  chave gerada em WordPress > RECONTAR CRM > Captação DF
  RCRM_RFB_BASE      (opcional) endereço da pasta da Receita, se ela mudar de lugar
  RCRM_MONTH         (opcional) competência AAAA-MM; sem isso, usa a mais recente publicada

A Receita publica a base uma vez por mês, então uma empresa aparece aqui algumas semanas depois de aberta.
"""
import csv
import datetime as dt
import io
import json
import os
import sys
import tempfile
import time
import urllib.error
import urllib.request
import zipfile

# Endereços conhecidos da Receita (o primeiro que responder é usado). {m} = AAAA-MM.
BASES = [
    "https://arquivos.receitafederal.gov.br/dados/cnpj/dados_abertos_cnpj/{m}/",
    "https://arquivos.receitafederal.gov.br/public.php/webdav/{m}/",
]
WEBDAV_SHARE = "YggdBLfdninEJX9"  # pasta pública da Receita (usada como usuário no endereço webdav)
UA = "Mozilla/5.0 (RECONTAR CRM; dados abertos CNPJ)"
PORTE = {"01": "ME", "03": "EPP", "05": "DEMAIS", "00": ""}
csv.field_size_limit(10_000_000)


def log(*a):
    print(time.strftime("%H:%M:%S"), *a, flush=True)


def req(url, data=None, headers=None, method=None, timeout=60):
    h = {"User-Agent": UA}
    h.update(headers or {})
    if "/public.php/webdav/" in url:
        import base64
        h["Authorization"] = "Basic " + base64.b64encode((WEBDAV_SHARE + ":").encode()).decode()
    body = json.dumps(data).encode() if data is not None else None
    if body is not None:
        h["Content-Type"] = "application/json"
    return urllib.request.urlopen(urllib.request.Request(url, data=body, headers=h, method=method), timeout=timeout)


def site_api(path, data=None):
    site = os.environ["RCRM_SITE"].rstrip("/")
    tok = os.environ["RCRM_IMPORT_TOKEN"]
    try:
        with req(site + "/wp-json/rcrm/v1/" + path, data, {"X-Recontar-Token": tok}, "POST" if data is not None else "GET") as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        raise SystemExit("O site recusou (%s): %s" % (e.code, e.read().decode(errors="replace")[:300]))


def existe(url):
    try:
        with req(url, headers={"Range": "bytes=0-0"}, timeout=30) as r:
            return r.status in (200, 206)
    except Exception:
        return False


def achar_base():
    """Descobre a competência mais recente publicada e o endereço que funciona."""
    if os.environ.get("RCRM_RFB_BASE"):
        bases = [os.environ["RCRM_RFB_BASE"].rstrip("/") + "/{m}/"]
    else:
        bases = BASES
    hoje = dt.date.today()
    meses = [os.environ["RCRM_MONTH"]] if os.environ.get("RCRM_MONTH") else [
        (hoje.replace(day=1) - dt.timedelta(days=31 * i)).strftime("%Y-%m") for i in range(4)]
    for m in meses:
        for b in bases:
            base = b.format(m=m)
            if existe(base + "Estabelecimentos0.zip"):
                return m, base
    raise SystemExit("Não encontrei os arquivos da Receita. Se o endereço mudou, informe RCRM_RFB_BASE.")


def baixar(url):
    """Baixa para um arquivo temporário (os ZIPs têm centenas de MB) e devolve o caminho."""
    fd, path = tempfile.mkstemp(suffix=".zip")
    os.close(fd)
    for tentativa in range(4):
        try:
            with req(url, timeout=300) as r, open(path, "wb") as out:
                while True:
                    bloco = r.read(1 << 20)
                    if not bloco:
                        break
                    out.write(bloco)
            return path
        except Exception as e:  # rede instável: tenta de novo
            log("falhou", url, e, "- tentando de novo")
            time.sleep(20 * (tentativa + 1))
    os.remove(path)
    raise SystemExit("Não consegui baixar " + url)


def linhas(zip_path):
    with zipfile.ZipFile(zip_path) as z:
        for nome in z.namelist():
            with z.open(nome) as f:
                yield from csv.reader(io.TextIOWrapper(f, encoding="latin-1", newline=""), delimiter=";", quotechar='"')


def bate_cnae(codigos, alvos):
    for c in codigos:
        for a in alvos:
            if c.startswith(a):
                return True
    return False


def filtrar_estabelecimentos(path, alvos, desde, ate):
    """Layout oficial: 0-2 CNPJ, 4 fantasia, 5 situação, 10 início, 11 CNAE, 12 secundários, 19 UF,
    20 município, 21/22 DDD/telefone, 27 e-mail."""
    out = {}
    for r in linhas(path):
        if len(r) < 28 or r[19] != "DF" or r[5] not in ("02", "2"):
            continue
        ini = r[10]
        if not (len(ini) == 8 and desde <= ini <= ate):
            continue
        sec = [x for x in r[12].split(",") if x]
        if not bate_cnae([r[11]] + sec, alvos):
            continue
        cnpj = r[0] + r[1] + r[2]
        out[cnpj] = {
            "basico": r[0], "cnpj": cnpj, "trade_name": r[4].strip(), "cnae": r[11], "secondary_cnaes": ",".join(sec),
            "opened_on": "%s-%s-%s" % (ini[:4], ini[4:6], ini[6:]), "state": "DF", "registration_status": "02",
            "city": "Brasília", "phone": (r[21] + r[22]).strip(), "email": r[27].strip().lower(),
        }
    return out


def main():
    for v in ("RCRM_SITE", "RCRM_IMPORT_TOKEN"):
        if not os.environ.get(v):
            raise SystemExit("Falta a variável " + v)
    cfg = site_api("official-config")
    alvos = [c for c in cfg.get("cnaes", []) if c]
    if not alvos:
        raise SystemExit("Nenhum CNAE configurado no CRM. Configure em WordPress > RECONTAR CRM.")
    dias = int(cfg.get("recent_days") or 90)
    portes = ["ME", "EPP"] if cfg.get("size_filter", "ME,EPP") == "ME,EPP" else [cfg["size_filter"]]
    hoje = dt.date.today()
    desde, ate = (hoje - dt.timedelta(days=dias)).strftime("%Y%m%d"), hoje.strftime("%Y%m%d")
    log("CNAEs do CRM:", ", ".join(alvos), "| abertas desde", desde)

    mes, base = achar_base()
    log("competência", mes, "em", base)

    est = {}
    for i in range(10):
        p = baixar(base + "Estabelecimentos%d.zip" % i)
        achados = filtrar_estabelecimentos(p, alvos, desde, ate)
        os.remove(p)
        est.update(achados)
        log("Estabelecimentos%d: %d empresas do DF nos CNAEs" % (i, len(achados)))
    if not est:
        log("Nenhuma empresa nova nos CNAEs do CRM nesta competência.")
        return
    basicos = {e["basico"] for e in est.values()}

    emp = {}  # razão social e porte: 0 básico, 1 razão social, 5 porte
    for i in range(10):
        p = baixar(base + "Empresas%d.zip" % i)
        for r in linhas(p):
            if len(r) > 5 and r[0] in basicos:
                emp[r[0]] = (r[1].strip(), PORTE.get(r[5], ""))
        os.remove(p)
    simples = {}  # 0 básico, 1 opção Simples, 4 opção MEI
    try:
        p = baixar(base + "Simples.zip")
        for r in linhas(p):
            if len(r) > 4 and r[0] in basicos:
                simples[r[0]] = (r[1], r[4])
        os.remove(p)
    except SystemExit as e:
        log("Simples indisponível (o regime fica 'a confirmar'):", e)

    lote, enviados = [], 0
    for e in est.values():
        nome, porte = emp.get(e["basico"], ("", ""))
        if not nome or porte not in portes:
            continue
        op, mei = simples.get(e["basico"], ("", ""))
        item = {k: v for k, v in e.items() if k != "basico"}
        item.update(company=nome, company_size=porte, simples_option=op, mei_option=mei)
        lote.append(item)
        if len(lote) == 100:
            site_api("official-ingest", {"month": mes, "companies": lote})
            enviados += len(lote)
            lote = []
    if lote:
        site_api("official-ingest", {"month": mes, "companies": lote})
        enviados += len(lote)
    log("Enviadas %d empresas para a Captação do CRM." % enviados)


if __name__ == "__main__":
    main()
