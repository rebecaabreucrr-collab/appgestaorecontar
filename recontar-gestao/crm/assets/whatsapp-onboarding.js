(function(){
'use strict';
const cfg=window.RCRMWAOnboard||{};
const $=s=>document.querySelector(s);
function status(msg,err){const el=$('#rcrm-wa-onboarding-status');if(el){el.innerHTML='<div class="notice '+(err?'notice-error':'notice-info')+' inline"><p>'+String(msg).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))+'</p></div>';}}
function syncStatus(msg,err){const el=$('#rcrm-wa-sync-status');if(el){el.innerHTML='<div class="notice '+(err?'notice-error':'notice-success')+' inline"><p>'+String(msg).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))+'</p></div>';}}
async function api(path,body){const r=await fetch(cfg.rest+path,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-WP-Nonce':cfg.nonce},body:JSON.stringify(body||{})});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.message||'Falha na integração com a Meta.');return j;}
let sessionData={};
window.addEventListener('message',function(event){
  try{const h=new URL(event.origin).hostname;if(!(h==='facebook.com'||h.endsWith('.facebook.com')))return;}catch(e){return;}
  let d=event.data;try{if(typeof d==='string')d=JSON.parse(d);}catch(e){return;}
  if(!d||d.type!=='WA_EMBEDDED_SIGNUP')return;
  if(d.event==='FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING'||d.event==='FINISH'){
    sessionData=d.data||{};status('Meta concluiu o cadastro. Salvando WABA e Phone Number ID no CRM…');
    api('onboarding',{waba_id:sessionData.waba_id||sessionData.messaging_account_id||'',phone_number_id:sessionData.phone_number_id||''}).then(res=>{
      status((res.message||'Onboarding salvo.')+(res.phone_number_id?' Phone Number ID identificado.':'')+(res.warnings&&res.warnings.length?' Aviso: '+res.warnings.join(' | '):''),!res.coexistence);
      if(res.coexistence)setTimeout(()=>location.reload(),1800);
    }).catch(e=>status(e.message,true));
  }else if(d.event==='CANCEL'||d.event==='FINISH_ONLY_WABA'){status('Cadastro encerrado sem concluir a Coexistência.',true);}
});
function loadFB(){return new Promise((resolve,reject)=>{if(window.FB){resolve();return;}window.fbAsyncInit=function(){FB.init({appId:String(cfg.appId),autoLogAppEvents:true,xfbml:false,version:String(cfg.graphVersion||'v26.0')});resolve();};const old=document.getElementById('facebook-jssdk');if(old)return;const s=document.createElement('script');s.id='facebook-jssdk';s.async=true;s.defer=true;s.crossOrigin='anonymous';s.src='https://connect.facebook.net/pt_BR/sdk.js';s.onerror=()=>reject(new Error('Não foi possível carregar o SDK da Meta.'));document.head.appendChild(s);});}
document.addEventListener('DOMContentLoaded',function(){
  const btn=$('#rcrm-wa-start-onboarding');if(btn)btn.addEventListener('click',async function(){
    if(!cfg.appId||!cfg.configId){status('Configure App ID e Configuration ID antes de continuar.',true);return;}
    if(!confirm('Abrir o fluxo oficial de Coexistência da Meta? Não escolha migração dedicada nem desconecte o WhatsApp Business App.'))return;
    try{await loadFB();status('Abrindo Cadastro incorporado da Meta…');FB.login(function(response){if(!response||!response.authResponse){status('Login cancelado ou não concluído.',true);return;}if(!sessionData.waba_id)status('Autorização recebida. Conclua todas as etapas do popup da Meta e confirme no WhatsApp Business App.');},{config_id:String(cfg.configId),response_type:'code',override_default_response_type:true,extras:{setup:{},featureType:'whatsapp_business_app_onboarding',sessionInfoVersion:'3',version:'v4'}});}catch(e){status(e.message,true);}
  });
  const sync=$('#rcrm-wa-start-sync');if(sync)sync.addEventListener('click',async function(){if(!confirm('Solicitar agora a sincronização única de contatos e histórico do WhatsApp Business? Esta solicitação só pode ser feita uma vez após o onboarding.'))return;sync.disabled=true;try{const r=await api('sync',{});syncStatus('Contatos: '+r.result.contacts+'; histórico: '+r.result.history+'. Mantenha o WhatsApp Business aberto enquanto a Meta prepara os dados.');}catch(e){sync.disabled=false;syncStatus(e.message,true);}});
});
})();
