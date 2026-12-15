(() => {
  'use strict';
  const root=document.querySelector('.pad-codi');
  const {show,btn,consult,box}=window.PadCodiViewV2(root,{
    mode:'CoDi · Demo local',
    amountHint:'Un centavo ficticio',
    footer:'Simulación sin dinero. No se genera un QR ni se contacta a ningún banco.'
  });
  let state='start',timer;
  function display(next,focus=true) {
    clearTimeout(timer);
    state=next;
    const render=(step,title,body,tone='')=>show(step,title,body,tone,focus);
    switch(state) {
      case 'start':
      case 'free':
        render(1,'Revisa el importe',`<p>${next==='free'?'El folio de ejemplo está libre. ':''}Ensaya un cobro con CoDi. Primero comprobaremos si el folio de prueba está disponible.</p>${btn('prepare','Preparar prueba')}${consult()}`);
        break;
      case 'prepare':
        render(2,'Confirma la prueba',`<p>El folio está libre. Tienes 90 segundos para continuar. Solo puedes simular una emisión por recorrido.</p>
          <label><input type="checkbox" data-accept> Autorizo una sola emisión simulada por $0.01 MXN ficticio.</label>
          ${btn('issue','Simular emisión')}${btn('cancel','Cancelar',true)}`);
        box.querySelector('[data-op=issue]').disabled=true;
        timer=setTimeout(()=>display('timeout',false),90000);
        break;
      case 'timeout':
        render(2,'Terminó el plazo',`<p>Pasaron los 90 segundos. Puedes volver a preparar la prueba.</p>${btn('prepare','Preparar prueba')}`,'clock');
        break;
      case 'issue':
        render(3,'En espera de pago',`<p>En el piloto, aquí aparecería el QR. Elige qué respuesta quieres ensayar.</p>
          ${btn('paid','Simular confirmación')}
          <div class="pc-demo-options">${btn('expired','QR vencido',true)}${btn('review','Sin respuesta',true)}</div>`,'scan');
        break;
      case 'paid':
        render(3,'Simulación confirmada',`<p>El folio de prueba quedó confirmado por $0.01 MXN ficticio. Puedes consultar el mismo resultado.</p>${consult()}`,'check');
        break;
      case 'review':
        render(3,'Estado sin confirmar',`<p role="alert">El servicio simulado no respondió. Evita repetir el pago. Consulta el folio para ensayar la recuperación.</p>${btn('status','Consultar estado')}`,'warning');
        break;
      case 'expired':
        render(3,'El QR de prueba venció',`<p>Este folio quedó cerrado. Reinicia la demo para ensayar otro resultado.</p>${consult()}`,'clock');
    }
  }
  root.addEventListener('change',e=>{
    if(state==='prepare'&&e.target.matches('[data-accept]')) box.querySelector('[data-op=issue]').disabled=!e.target.checked;
  });
  root.addEventListener('click',e=>{
    const b=e.target.closest('button[data-op]');
    if(!b||b.disabled||!box.contains(b)) return;
    const op=b.dataset.op;
    if(op==='issue' && !(state==='prepare'&&box.querySelector('[data-accept]').checked)) return;
    if(op==='status') return display(state==='review'?'paid':state==='start'?'free':state);
    display(op==='cancel'?'start':op);
  });
  document.getElementById('reset').addEventListener('click',()=>display('start'));
  display('start',false);
})();
