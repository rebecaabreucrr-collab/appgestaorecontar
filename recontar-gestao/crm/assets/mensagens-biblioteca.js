/* RECONTAR CRM 4.7.0 — biblioteca oficial de mensagens com fluxo mais intuitivo. */
(()=>{'use strict';
const rootSel='#rcrm-sales';
const objRoot='#rcrm-objections';
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const categories=['Primeiro contato','Follow-up','Diagnóstico','Pós-reunião','Proposta','Objeção','Reativação','Indicação','Outro'];
const channels=['WhatsApp','Instagram','E-mail','Telefone / roteiro','Outro'];
const variables=[['{responsavel}','Responsável'],['{empresa}','Empresa'],['{segmento}','Segmento'],['{municipio}','Município']];
let items=[],metrics={},selectedId='',draft=null,dirty=false,lead=null,leadSearchTimer=0,filter={q:'',segment:'',category:'',favorite:false};
const $=s=>document.querySelector(rootSel+' '+s);
const $o=s=>document.querySelector(objRoot+' '+s), $$o=s=>Array.from(document.querySelectorAll(objRoot+' '+s));
let objectionSearchTimer=0;

async function api(path,body,method){
  const verb=method||(body?'POST':'GET');
  const url=RCRM.rest+path+(verb==='GET'?(path.includes('?')?'&':'?')+'_r='+Date.now():'');
  const res=await fetch(url,{method:verb,body:body?JSON.stringify(body):undefined,cache:'no-store',credentials:'same-origin',headers:{'Content-Type':'application/json','X-WP-Nonce':RCRM.nonce}});
  const x=await res.json().catch(()=>({}));
  if(!res.ok)throw Error(x.message||'Erro de comunicação com o CRM');
  return x;
}
function status(msg,error=false){const e=$('#msg-status');if(!e)return;e.textContent=msg||'';e.className=error?'rcrm-msg-status is-error':'rcrm-msg-status';}
function fresh(){return {id:'',title:'',segment:'',vertical:'',category:'Primeiro contato',channel:'WhatsApp',favorite:0,active:1,content:''};}
function normalizeItem(x){return {...fresh(),...x,favorite:Number(x?.favorite||0),active:x?.active===0||x?.active==='0'?0:1};}
function selected(){return items.find(x=>String(x.id)===String(selectedId))||null;}
function segmentList(){return [...new Set(items.map(x=>String(x.segment||'Geral').trim()||'Geral'))].sort((a,b)=>a.localeCompare(b,'pt-BR'));}
function verticalList(){return [...new Set(items.map(x=>String(x.vertical||'Geral').trim()||'Geral'))].sort((a,b)=>a.localeCompare(b,'pt-BR'));}
function performance(id){const r=(metrics.models||[]).find(x=>String(x.modelo)===String(id));if(!r)return {used:0,replies:0,rate:null};const used=Number(r.empresas_abordadas||0),replies=Number(r.empresas_responderam||0);return {used,replies,rate:used?100*replies/used:null};}
function filtered(){
  const q=norm(filter.q);
  return items.filter(x=>{
    if(filter.segment&&x.segment!==filter.segment)return false;
    if(filter.category&&x.category!==filter.category)return false;
    if(filter.favorite&&!Number(x.favorite))return false;
    if(q&&!norm([x.title,x.segment,x.vertical,x.category,x.channel,x.content].join(' ')).includes(q))return false;
    return true;
  }).sort((a,b)=>Number(b.favorite)-Number(a.favorite)||String(a.segment).localeCompare(String(b.segment),'pt-BR')||String(a.vertical).localeCompare(String(b.vertical),'pt-BR')||String(a.title).localeCompare(String(b.title),'pt-BR'));
}
function personalized(raw,l=lead){
  const base=String(raw||'');
  if(!l)return base;
  const vars={responsavel:l.contact_name||'',empresa:l.trade_name||l.company||'',segmento:l.segment||'',municipio:l.city||''};
  return base.replace(/\{(responsavel|empresa|segmento|municipio)\}/g,(m,k)=>vars[k]||'['+k+' não informado]');
}
function rateText(p){return p.rate===null?'Sem uso registrado':`${p.used} abordada(s) · ${p.replies} resposta(s) · ${p.rate.toFixed(1).replace('.',',')}%`;}
function selectedMeta(x){if(!x)return 'Crie um novo modelo ou selecione um da biblioteca.';return `${x.segment||'Geral'} → ${x.vertical||'Geral'} · ${x.category||'Primeiro contato'} · ${x.channel||'WhatsApp'}`;}
function metricCard(title,val,desc){return `<div class="metric"><label>${safe(title)}</label><strong>${safe(val)}</strong><small>${safe(desc)}</small></div>`;}
function shell(){return `<div class="rcrm-msg-page rcrm-msg-page-v470">
  <section class="panel rcrm-msg-hero">
    <div class="rcrm-msg-hero-copy">
      <span class="pill">Biblioteca 4.7.0</span>
      <h1>Modelos de abordagens</h1>
      <p>Cadastre, organize, teste e use suas mensagens em um fluxo mais simples: <strong>1. escolha ou crie</strong>, <strong>2. edite</strong>, <strong>3. teste e use</strong>.</p>
    </div>
    <div class="rcrm-msg-hero-actions">
      <button type="button" class="primary" id="msg-new">+ Nova mensagem</button>
      <button type="button" id="msg-clear-filters">Limpar filtros</button>
    </div>
  </section>
  <section class="rcrm-msg-metrics" id="msg-metrics"></section>
  <section class="rcrm-msg-steps">
    <div class="panel rcrm-step-card"><strong>1. Biblioteca</strong><small>Filtre por segmento, tipo ou favoritas e escolha o modelo base.</small></div>
    <div class="panel rcrm-step-card"><strong>2. Edição</strong><small>Ajuste nome, público, canal e o texto da mensagem com variáveis.</small></div>
    <div class="panel rcrm-step-card"><strong>3. Prévia e uso</strong><small>Teste com uma empresa real, copie, abra o WhatsApp ou registre a abordagem.</small></div>
  </section>
  <div class="rcrm-msg-workspace">
    <aside class="panel rcrm-msg-library">
      <div class="rcrm-msg-library-head">
        <div>
          <h2>Biblioteca</h2>
          <p id="msg-count">0 mensagem(ns)</p>
        </div>
        <button type="button" id="msg-new-inline">Nova</button>
      </div>
      <div class="rcrm-msg-filters">
        <label>Buscar<input type="search" id="msg-q" placeholder="Título, vertente ou texto"></label>
        <label>Segmento<select id="msg-segment-filter"></select></label>
        <label>Tipo<select id="msg-category-filter"></select></label>
        <label class="rcrm-msg-check"><input type="checkbox" id="msg-favorite-filter"> Somente favoritas</label>
      </div>
      <div id="msg-list"></div>
    </aside>
    <section class="rcrm-msg-main">
      <div class="panel rcrm-msg-editor" id="msg-editor"></div>
    </section>
    <aside class="panel rcrm-msg-preview-panel">
      <div class="rcrm-msg-preview-head">
        <div>
          <h2>Prévia e uso</h2>
          <p id="msg-preview-meta">Escolha uma mensagem para ver a prévia.</p>
        </div>
      </div>
      <div class="rcrm-msg-preview-box">
        <label>Escolher empresa para teste<input id="msg-lead-search" type="search" autocomplete="off" placeholder="Nome, CNPJ ou responsável"></label>
        <div id="msg-lead-results"></div>
        <div id="msg-lead-selected" class="rcrm-road-selected">Nenhuma empresa selecionada. A prévia abaixo usará apenas o texto-base.</div>
        <label>Prévia personalizada<textarea id="msg-preview" rows="11" readonly></textarea></label>
        <div class="rcrm-road-actions rcrm-msg-preview-actions">
          <button type="button" id="msg-copy-preview">Copiar prévia</button>
          <button type="button" id="msg-open-whatsapp">Abrir WhatsApp</button>
          <button type="button" id="msg-go-outreach">Registrar abordagem</button>
        </div>
        <p class="hint">Abrir WhatsApp apenas prepara a conversa. O registro oficial continua sendo feito na <strong>Central de Primeiras Abordagens</strong>.</p>
      </div>
    </aside>
  </div>
  <p id="msg-status" class="rcrm-msg-status" role="status" aria-live="polite"></p>
 </div>`;}
function renderMetrics(){
  const box=$('#msg-metrics');if(!box)return;
  const segments=segmentList().filter(x=>norm(x)!=='geral').length;
  const verts=[...new Set(items.filter(x=>norm(x.vertical)!=='geral').map(x=>`${x.segment}::${x.vertical}`))].length;
  const fav=items.filter(x=>Number(x.favorite)).length;
  const active=items.filter(x=>Number(x.active)).length;
  box.innerHTML=[metricCard('Mensagens',items.length,'modelos cadastrados'),metricCard('Ativas',active,'prontas para uso'),metricCard('Segmentos',segments,'além de Geral'),metricCard('Vertentes',verts,'recortes cadastrados'),metricCard('Favoritas',fav,'atalhos prioritários')].join('');
}
function renderFilters(){
  const seg=$('#msg-segment-filter'),cat=$('#msg-category-filter');
  if(seg)seg.innerHTML=`<option value="">Todos os segmentos</option>${segmentList().map(x=>`<option value="${safe(x)}" ${filter.segment===x?'selected':''}>${safe(x)}</option>`).join('')}`;
  if(cat)cat.innerHTML=`<option value="">Todos os tipos</option>${categories.map(x=>`<option value="${safe(x)}" ${filter.category===x?'selected':''}>${safe(x)}</option>`).join('')}`;
  const q=$('#msg-q');if(q&&q.value!==filter.q)q.value=filter.q;
  const fav=$('#msg-favorite-filter');if(fav)fav.checked=!!filter.favorite;
}
function renderList(){
  const list=$('#msg-list'),rows=filtered();if(!list)return;
  const count=$('#msg-count');if(count)count.textContent=`${rows.length} de ${items.length} modelo(s)`;
  if(!rows.length){list.innerHTML='<div class="empty">Nenhuma mensagem encontrada com esses filtros.</div>';return;}
  const grouped={};
  rows.forEach(x=>{const key=x.segment||'Geral';(grouped[key]||(grouped[key]=[])).push(x);});
  let html='';
  Object.keys(grouped).sort((a,b)=>a.localeCompare(b,'pt-BR')).forEach(group=>{
    html+=`<section class="rcrm-msg-group-wrap"><div class="rcrm-msg-group-head"><strong>${safe(group)}</strong><span>${grouped[group].length} modelo(s)</span></div>`;
    grouped[group].forEach(x=>{
      const p=performance(x.id);
      html+=`<button type="button" class="rcrm-msg-card ${String(x.id)===String(selectedId)?'is-active':''}" data-msg-id="${safe(x.id)}">
        <span class="rcrm-msg-star">${Number(x.favorite)?'★':'☆'}</span>
        <span class="rcrm-msg-card-copy">
          <strong>${safe(x.title)}</strong>
          <small>${safe(x.vertical||'Geral')} · ${safe(x.category||'Primeiro contato')}</small>
          <em>${safe(rateText(p))}</em>
        </span>
        <span class="rcrm-msg-tags">${Number(x.active)?'<span class="pill">Ativa</span>':'<span class="pill is-muted">Inativa</span>'}</span>
      </button>`;
    });
    html+='</section>';
  });
  list.innerHTML=html;
  list.querySelectorAll('[data-msg-id]').forEach(b=>b.onclick=()=>choose(b.dataset.msgId));
}
function editorHTML(){
  const x=draft||fresh(),p=x.id?performance(x.id):{used:0,replies:0,rate:null};
  return `<div class="rcrm-msg-section-head">
    <div>
      <h2>${x.id?'Editar mensagem':'Nova mensagem'}</h2>
      <p>${x.id?safe(rateText(p)):'Cadastre a estrutura da mensagem e depois escreva o texto.'}</p>
    </div>
    <div class="rcrm-msg-head-side">
      ${x.id?`<span class="pill">ID ${safe(x.id)}</span>`:''}
      ${dirty?'<span class="pill is-warning">Alterações não salvas</span>':''}
    </div>
  </div>
  <div class="rcrm-msg-selected-bar"><strong>Modelo atual:</strong> ${safe(x.title||'Nova mensagem')}</div>
  <form id="msg-form">
    <input type="hidden" name="id" value="${safe(x.id)}">
    <div class="rcrm-msg-editor-grid">
      <section class="rcrm-msg-block">
        <h3>Dados da mensagem</h3>
        <div class="rcrm-msg-formgrid">
          <label class="wide">Nome da mensagem<input name="title" maxlength="120" required value="${safe(x.title)}" placeholder="Ex.: Cabeleireiro — abordagem consultiva"></label>
          <label>Segmento<input name="segment" list="msg-segments" maxlength="120" required value="${safe(x.segment)}" placeholder="Ex.: Beleza"><datalist id="msg-segments">${segmentList().map(v=>`<option value="${safe(v)}"></option>`).join('')}</datalist></label>
          <label>Vertente<input name="vertical" list="msg-verticals" maxlength="120" required value="${safe(x.vertical)}" placeholder="Ex.: Cabeleireiros"><datalist id="msg-verticals">${verticalList().map(v=>`<option value="${safe(v)}"></option>`).join('')}</datalist></label>
          <label>Tipo de mensagem<select name="category">${categories.map(v=>`<option ${x.category===v?'selected':''}>${safe(v)}</option>`).join('')}</select></label>
          <label>Canal principal<select name="channel">${channels.map(v=>`<option ${x.channel===v?'selected':''}>${safe(v)}</option>`).join('')}</select></label>
          <label class="rcrm-msg-check"><input type="checkbox" name="favorite" ${Number(x.favorite)?'checked':''}> Favorita</label>
          <label class="rcrm-msg-check"><input type="checkbox" name="active" ${Number(x.active)?'checked':''}> Ativa para uso</label>
        </div>
        <p class="hint">Use <strong>Segmento</strong> para a área ampla e <strong>Vertente</strong> para o recorte específico. Ex.: <strong>Beleza → Cabeleireiro</strong>.</p>
      </section>
      <section class="rcrm-msg-block">
        <div class="rcrm-msg-block-head"><h3>Texto da mensagem</h3><small>Insira variáveis para personalizar automaticamente.</small></div>
        <div class="rcrm-msg-variable-row"><span>Inserir variável:</span>${variables.map(([v,l])=>`<button type="button" data-msg-var="${safe(v)}">${safe(l)}</button>`).join('')}</div>
        <label>Texto<textarea name="content" id="msg-content" rows="13" maxlength="5000" required placeholder="Escreva a mensagem. Você pode usar {responsavel}, {empresa}, {segmento} e {municipio}.">${safe(x.content)}</textarea></label>
      </section>
    </div>
    <div class="rcrm-msg-editor-actions">
      <button type="submit" class="primary">${x.id?'Salvar alterações':'Criar mensagem'}</button>
      ${x.id?'<button type="button" id="msg-duplicate">Duplicar</button><button type="button" id="msg-copy">Copiar texto</button><button type="button" id="msg-delete" class="danger">Excluir</button>':''}
    </div>
  </form>`;
}
function renderEditor(){
  const box=$('#msg-editor');if(!box)return;box.innerHTML=editorHTML();
  const form=$('#msg-form');if(!form)return;
  form.querySelectorAll('input,select,textarea').forEach(el=>el.addEventListener('input',()=>{dirty=true;renderEditorDirtyBadge();updatePreview();updatePreviewMeta();}));
  form.querySelectorAll('input,select,textarea').forEach(el=>el.addEventListener('change',()=>{dirty=true;renderEditorDirtyBadge();updatePreviewMeta();}));
  form.onsubmit=save;
  document.querySelectorAll(rootSel+' [data-msg-var]').forEach(b=>b.onclick=()=>insertVariable(b.dataset.msgVar));
  const dup=$('#msg-duplicate'),copy=$('#msg-copy'),del=$('#msg-delete');
  if(dup)dup.onclick=duplicate;if(copy)copy.onclick=copyCurrent;if(del)del.onclick=remove;
  updatePreview();updatePreviewMeta();
}
function renderEditorDirtyBadge(){const head=$('#msg-editor .rcrm-msg-head-side');if(head&&!head.querySelector('.is-warning')&&dirty){head.insertAdjacentHTML('beforeend','<span class="pill is-warning">Alterações não salvas</span>');}}
function choose(id){if(dirty&&!confirm('Há alterações não salvas. Deseja descartá-las e abrir outra mensagem?'))return;selectedId=String(id);draft=normalizeItem(selected());dirty=false;renderList();renderEditor();}
function newMessage(){if(dirty&&!confirm('Há alterações não salvas. Deseja descartá-las e criar uma nova mensagem?'))return;selectedId='';draft=fresh();dirty=false;renderList();renderEditor();setTimeout(()=>$('#msg-form [name="title"]')?.focus(),0);}
function formData(){const f=$('#msg-form'),o=Object.fromEntries(new FormData(f).entries());o.favorite=f.elements.favorite.checked?1:0;o.active=f.elements.active.checked?1:0;o.segment=String(o.segment||'').trim()||'Geral';o.vertical=String(o.vertical||'').trim()||'Geral';o.title=String(o.title||'').trim();o.content=String(o.content||'').trim();return o;}
async function save(e){
  e.preventDefault();
  const data=formData();
  if(!data.title||!data.content){status('Informe o nome e o texto da mensagem.',true);return;}
  const btn=e.currentTarget.querySelector('button[type="submit"]');
  btn.disabled=true;btn.textContent='Salvando…';
  try{
    const out=data.id?await api('script/'+encodeURIComponent(data.id),data,'POST'):await api('scripts',data,'POST');
    selectedId=out.id;dirty=false;status(data.id?'Mensagem atualizada.':'Mensagem criada.');await reload();
  }catch(err){status(err.message,true);btn.disabled=false;btn.textContent=data.id?'Salvar alterações':'Criar mensagem';}
}
async function duplicate(){const data=formData();data.id='';data.title=(data.title||'Mensagem')+' — variação';try{const out=await api('scripts',data,'POST');selectedId=out.id;dirty=false;status('Variação criada. Edite o texto e salve.');await reload();}catch(e){status(e.message,true);}}
async function remove(){const x=selected();if(!x||!confirm(`Excluir a mensagem “${x.title}”? O histórico de abordagens já registrado será preservado.`))return;try{await api('script/'+encodeURIComponent(x.id),null,'DELETE');selectedId='';draft=null;dirty=false;status('Mensagem excluída da biblioteca.');await reload();}catch(e){status(e.message,true);}}
async function copyCurrent(){const text=$('#msg-content')?.value||'';if(!text.trim())return status('A mensagem está vazia.',true);try{await navigator.clipboard.writeText(text);status('Texto copiado.');}catch(_){status('Não foi possível copiar automaticamente.',true);}}
function insertVariable(v){const ta=$('#msg-content');if(!ta)return;const a=ta.selectionStart??ta.value.length,b=ta.selectionEnd??a;ta.value=ta.value.slice(0,a)+v+ta.value.slice(b);ta.selectionStart=ta.selectionEnd=a+v.length;ta.focus();dirty=true;updatePreview();updatePreviewMeta();renderEditorDirtyBadge();}
function updatePreview(){const ta=$('#msg-content'),pv=$('#msg-preview');if(pv)pv.value=personalized(ta?.value||draft?.content||'');}
function updatePreviewMeta(){const box=$('#msg-preview-meta');if(!box)return;const data=$('#msg-form')?formData():draft||fresh();box.textContent=selectedMeta(data)+(lead?` · Testando com ${lead.trade_name||lead.company}`:'');}
async function searchLead(q){
  const box=$('#msg-lead-results');if(!box)return;
  if(q.length<2){box.innerHTML='';return;}
  box.innerHTML='<p class="hint">Buscando…</p>';
  try{
    const d=await api('outreach/leads?q='+encodeURIComponent(q));
    box.innerHTML=(d.items||[]).map(x=>`<button type="button" class="rcrm-road-result" data-msg-lead="${Number(x.id)}"><strong>${safe(x.trade_name||x.company)}</strong><small>${safe(x.cnpj||'')} · ${safe(x.segment||'Sem segmento')}</small></button>`).join('')||'<p class="hint">Nenhuma empresa encontrada.</p>';
    box.querySelectorAll('[data-msg-lead]').forEach(b=>b.onclick=()=>{lead=d.items.find(x=>Number(x.id)===Number(b.dataset.msgLead));box.innerHTML='';$('#msg-lead-selected').innerHTML=`<strong>${safe(lead.trade_name||lead.company)}</strong><small>${safe(lead.segment||'Sem segmento')} · ${safe(lead.contact_name||'Responsável não informado')}</small>`;updatePreview();updatePreviewMeta();});
  }catch(e){box.innerHTML=`<p class="hint">${safe(e.message)}</p>`;}
}
function phone(raw){let v=String(raw||'').replace(/\D/g,'');if(v.length===10||v.length===11)v='55'+v;return v.startsWith('55')&&(v.length===12||v.length===13)?v:'';}
function wire(){
  $('#msg-new').onclick=newMessage;
  $('#msg-new-inline').onclick=newMessage;
  $('#msg-q').oninput=e=>{filter.q=e.target.value;renderList()};
  $('#msg-segment-filter').onchange=e=>{filter.segment=e.target.value;renderList()};
  $('#msg-category-filter').onchange=e=>{filter.category=e.target.value;renderList()};
  $('#msg-favorite-filter').onchange=e=>{filter.favorite=e.target.checked;renderList()};
  $('#msg-clear-filters').onclick=()=>{filter={q:'',segment:'',category:'',favorite:false};renderFilters();renderList();};
  $('#msg-lead-search').oninput=e=>{clearTimeout(leadSearchTimer);leadSearchTimer=setTimeout(()=>searchLead(e.target.value.trim()),250)};
  $('#msg-copy-preview').onclick=async()=>{const text=$('#msg-preview').value.trim();if(!text)return status('Escolha uma mensagem para gerar a prévia.',true);try{await navigator.clipboard.writeText(text);status('Prévia copiada.');}catch(_){status('Não foi possível copiar automaticamente.',true)}};
  $('#msg-open-whatsapp').onclick=()=>{if(!lead)return status('Selecione uma empresa para abrir o WhatsApp.',true);if(Number(lead.opt_out))return status('Empresa marcada como Não contatar.',true);const n=phone(lead.phone);if(!n)return status('A empresa não possui telefone válido com DDD.',true);const text=$('#msg-preview').value.trim();if(!text)return status('A mensagem está vazia.',true);window.open('https://wa.me/'+n+'?text='+encodeURIComponent(text),'_blank','noopener,noreferrer');status('WhatsApp aberto. O envio só conta como abordagem quando a interação for registrada ou confirmada pelo canal oficial.');};
  $('#msg-go-outreach').onclick=()=>{if(!lead)return status('Selecione uma empresa para registrar a abordagem.',true);const current=selected();const payload={lead_id:Number(lead.id),template_kind:current?.id||'personalizada',message:$('#msg-preview').value||'',saved_at:Date.now()};try{sessionStorage.setItem('rcrm_outreach_handoff',JSON.stringify(payload));}catch(_){window.RCRMOutreachHandoff=payload;}window.RCRMNavigateTo?.('abordagem',Number(lead.id));};
}
async function reload(){
  const [scripts,stats]=await Promise.all([api('scripts'),api('outreach/metrics').catch(()=>({models:[]}))]);
  items=(scripts||[]).map(normalizeItem);metrics=stats||{};
  if(selectedId&&!items.some(x=>String(x.id)===String(selectedId)))selectedId='';
  if(!selectedId&&items[0])selectedId=items[0].id;
  draft=selectedId?normalizeItem(selected()):fresh();
  renderMetrics();renderFilters();renderList();renderEditor();
}
async function mount(){const root=document.querySelector(rootSel);if(!root)return;root.innerHTML=shell();wire();try{await reload();}catch(e){status(e.message,true);}}

function objStatus(msg,error=false){const e=$o('#obj-msg');if(e){e.textContent=msg;e.className=error?'is-error':'is-success';}}
function objectionsHtml(){return `<div class="pagehead"><div><h1>Objeções</h1><p>Biblioteca para estudo das objeções registradas, com campo editável de contorno.</p></div></div>
<div class="panel"><div class="rcrm-out-history-header"><div><h2>Objeções registradas</h2><p>Toda objeção fica guardada para consulta e estudo.</p></div><label>Buscar objeção<input id="obj-find" placeholder="Pesquisar empresa, CNPJ ou texto da objeção" autocomplete="off"></label></div><div id="obj-list">Carregando objeções...</div></div><p id="obj-msg" role="status"></p>`;}
async function loadObjections(q=''){const list=$o('#obj-list');if(!list)return;list.innerHTML='Carregando objeções...';try{const data=await api('sales/objections'+(q?('?q='+encodeURIComponent(q)):''));const rows=Array.isArray(data.items)?data.items:[];if(!rows.length){list.innerHTML='<p class="empty">Nenhuma objeção registrada.</p>';return;}list.innerHTML=`<div class="tablewrap"><table><thead><tr><th>Data</th><th>Empresa</th><th>Motivo</th><th>Objeção registrada</th><th>Contorno de objeção</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${safe(x.created_at||'')}</td><td><strong>${safe(x.trade_name||x.company)}</strong><small>${safe(x.cnpj||'')}</small></td><td>${safe(x.category_label||'—')}</td><td class="rcrm-out-note">${safe(x.detail||x.note||'—')}</td><td><textarea rows="4" data-contour-id="${Number(x.id)}" placeholder="Descreva aqui como contornar e superar essa objeção.">${safe(x.contour||'')}</textarea><div class="rcrm-road-actions"><button type="button" data-save-contour="${Number(x.id)}" class="primary">Salvar contorno</button><button type="button" data-open-company="${Number(x.lead_id)}">Abrir empresa</button></div></td></tr>`).join('')}</tbody></table></div>`;$$o('[data-save-contour]').forEach(btn=>btn.onclick=async()=>{const id=Number(btn.dataset.saveContour),field=$o(`[data-contour-id="${id}"]`);try{btn.disabled=true;const res=await api('sales/objections',{update_contour:true,id,contour:field?.value||''});objStatus(res.message||'Contorno salvo.');}catch(e){objStatus(e.message,true);}finally{btn.disabled=false;}});$$o('[data-open-company]').forEach(btn=>btn.onclick=()=>window.RCRMNavigateTo?.('abordagem',Number(btn.dataset.openCompany)));}catch(e){list.innerHTML='<p class="empty">'+safe(e.message)+'</p>';}}
function mountObjections(){const root=document.querySelector(objRoot);if(!root)return;root.innerHTML=objectionsHtml();const find=$o('#obj-find');if(find)find.oninput=()=>{clearTimeout(objectionSearchTimer);objectionSearchTimer=setTimeout(()=>loadObjections(find.value.trim()),300);};loadObjections();}
const libraryApi={mount,mountObjections};
window.RCRMMessageLibrary470=libraryApi;
window.RCRMSales=libraryApi;
})();
