#!/usr/bin/env python3
"""Gera crm/assets/crm-app.css: o CSS do CRM valendo só dentro de .rcrm-app-page,
para o CRM morar dentro da página do app sem mexer no resto (uso: python3 scope-css.py)."""
import re, sys
P = '.rcrm-app-page'

def split_sel(s):
    out, depth, cur = [], 0, ''
    for ch in s:
        if ch in '([': depth += 1
        elif ch in ')]': depth -= 1
        if ch == ',' and depth == 0: out.append(cur); cur = ''
        else: cur += ch
    out.append(cur)
    return [x.strip() for x in out if x.strip()]

def scope_sel(sel):
    sel = re.sub(r'^(html|body)(?=$|[\s.:#\[>])', P, sel)
    if sel.startswith(P): return sel
    return P + ' ' + sel

def scope(css):
    out, i, n = [], 0, len(css)
    while i < n:
        j = css.find('{', i)
        if j < 0: out.append(css[i:]); break
        head = css[i:j].strip()
        # acha o fim do bloco
        depth, k = 1, j + 1
        while k < n and depth:
            if css[k] == '{': depth += 1
            elif css[k] == '}': depth -= 1
            k += 1
        body = css[j + 1:k - 1]
        if head.startswith('@media') or head.startswith('@supports') or head.startswith('@container'):
            out.append(head + '{' + scope(body) + '}')
        elif head.startswith('@'):
            out.append(head + '{' + body + '}')
        else:
            out.append(','.join(scope_sel(s) for s in split_sel(head)) + '{' + body + '}')
        i = k
    return ''.join(out)

if __name__ == '__main__':
    src = open('crm/assets/crm.css', encoding='utf-8').read()
    src = re.sub(r'/\*.*?\*/', '', src, flags=re.S)
    res = scope(src)
    assert '.rcrm-app-page .top{' in res and '.rcrm-app-page *{' in res, 'escopo falhou'
    open('crm/assets/crm-app.css', 'w', encoding='utf-8').write(res)
    print('crm-app.css ok (%d bytes)' % len(res))
