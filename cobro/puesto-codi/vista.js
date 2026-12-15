// Presentación sin transporte. Todos los mensajes provienen de plantillas locales.
(() => {
  'use strict';
  const strokes = {
    arrow:'M4 12h16m-6-6 6 6-6 6',
    back:'M20 12H4m6-6-6 6 6 6',
    lock:'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2ZM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
    check:'M5 12l5 5L20 6',
    repeat:'M4 10a8 8 0 1 1 2 8M4 4v6h6',
    warning:'M12 9v4m0 4v.1M10 4 2 18q-1 2 2 2h16q3 0 2-2L14 4q-2-3-4 0Z',
    clock:'M12 3a9 9 0 1 0 .01 0M12 7v5l4 2',
    scan:'M3 9V5q0-2 2-2h4m6 0h4q2 0 2 2v4m0 6v4q0 2-2 2h-4m-6 0H5q-2 0-2-2v-4M2 12h20'
  };
  const icon=name=>`<svg class="pc-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${strokes[name]}"/></svg>`;
  const stand=`<svg class="pc-store" width="48" height="48" viewBox="0 0 160 160" aria-hidden="true" focusable="false">
  <g fill="#093f36" stroke-linejoin="round">
    <path d="M14 46h13v82H14zm119 0h13v82h-13zM8 149l23-5h99l25 6-37 2 9 2H36l9-2Z"/>
    <path fill="#28895a" d="M18 58h4v41l-4-4zm119 0h4v38l-4 5z"/>
    <path fill="#fff0bd" d="M18 59h2l-2 21zm119 0h2l-2 21z"/>

    <g transform="scale(1 .91)">
      <path fill="#ef4125" d="M5 43 25 12q2-4 7-4h96q5 0 7 4l20 31v4c0 17-25 18-30 3-5 15-25 15-30 0-5 15-25 15-30 0-5 15-25 15-30 0C30 65 5 64 5 47Z"/>
      <path fill="#fff3cf" d="M35 43 48 8h21l-4 35v7c-5 15-25 15-30 0zm60 0L91 8h21l13 35v7c-5 15-25 15-30 0z"/>
      <path fill="#ff851a" d="M69 8h22l4 35v7c-5 15-25 15-30 0v-7z"/>
      <path fill="#ffc044" d="M71 12h15L70 37ZM26 17l7-4h7L13 38Zm95-5h7l15 23Z"/>
      <path fill="#fffbea" d="M31 12h11l-13 4-8 8zm20 0h11L41 35zm23 0h10l-11 4-3 10zm21 0h11l9 19zm22 0h10l10 12-11-8Z"/>
      <path fill="#cb291d" d="M6 44h29v6C30 65 5 64 5 47Zm119 0h30v3c0 17-25 18-30 3Z"/>
      <path fill="#ff6240" d="M8 45h19q-2 9-12 9zm120 0h19q-1 9-12 9Z"/>
      <path fill="#e85812" d="M65 44h30v6c-5 15-25 15-30 0Z"/>
      <path fill="#ffac25" d="M68 45h19q-2 9-12 9Z"/>
      <path fill="#f7c273" d="M36 49q17 12 22-5h7v6c-5 15-25 15-29-1Zm60 0q17 12 22-5h7v6c-5 15-25 15-29-1Z"/>
      <g fill="none" stroke="#093f36">
        <path stroke-width="3.2" d="M5 43h150M35 50v-7L48 8m17 42v-7l4-35m26 42v-7L91 8m34 42v-7L112 8"/>
        <path stroke-width="5.6" d="M5 43 25 12q2-4 7-4h96q5 0 7 4l20 31v4c0 17-25 18-30 3-5 15-25 15-30 0-5 15-25 15-30 0-5 15-25 15-30 0C30 65 5 64 5 47Z"/>
      </g>
    </g>

    <path d="M77 88C62 59 40 73 25 67c9 19 31 30 52 21ZM79 86c8-23 30-22 51-20-11 9-13 32-51 20Z"/>
    <path fill="#159055" d="M34 72q25-1 36 11-24 7-36-11Zm51 11q14-18 38-14-14 19-38 14Z"/>
    <path fill="#a9d641" d="M34 72q20 3 35 11l-18-5-1 4-4-6Zm51 11q16-12 36-13l-13 4-7 6 1-4Z"/>

    <path fill="#f52853" d="M22 90c8-11 24-8 34 2 9 8 13 27 5 33H31C21 117 15 100 22 90Z"/>
    <path fill="#ba1041" d="M21 106q14 16 32-16l10 33-32 2Z"/>
    <path fill="#ff8154" d="M21 101q0-17 18-15-11 5-9 21Z"/>
    <path fill="#fff0b4" d="M23 98q-1-8 10-10l-6 6-2 8Z"/>
    <path fill="none" stroke="#093f36" stroke-width="4.5" d="M22 90c8-11 24-8 34 2 9 8 13 27 5 33H31C21 117 15 100 22 90Z"/>
    <path fill="#fd9741" stroke="#093f36" stroke-width="3.4" d="M20 93q-8-8 5-13 11-4 12 4-6 10-17 9Z"/>
    <path d="M20 88q6-6 13-5ZM33 102l3-4 2 5-4 2Zm9-9 3-3 1 4-3 2Zm-1 18 4-4 1 5-4 1Z"/>

    <path fill="#58ab2d" stroke="#093f36" stroke-width="5" d="M95 115c-4-14 6-29 21-32 17-4 30 8 28 24-1 9-6 16-15 20h-27Z"/>
    <circle cx="120" cy="104" r="20" fill="#fffac3" stroke="#8dbf20" stroke-width="3.5"/>
    <path fill="#c7df25" d="M120 100l-10-10q9-7 19 0Zm-4 2-13 1q0-6 5-11zm8 0 8-10q5 5 5 11Zm-8 4-8 10q-5-4-5-11zm8 0 13-1q0 6-5 11Zm-4 2 10 10q-10 6-20 0Z"/>
    <path fill="#87ba27" d="M113 90q7-4 14 0l-4 4 1-3Zm14 18 9-2-4 8Zm-13 10 6-8 3 6-3-2Z"/>
    <path fill="#ffffde" d="M105 100l3-6 2 2zm13-9h4l-2 5Z"/>

    <path stroke="#093f36" stroke-width="2.5" d="M76 87q0-9-7-14l5-4q8 8 7 18Z"/>
    <path fill="#ffb511" d="M78 83c15-3 27 8 27 23 0 9-4 16-13 22H51q-9-5-2-13c8-8 2-35 29-32Z"/>
    <path fill="#ff7020" d="M58 91q12-13 31-7 19 8 14 31-13-5-22-16-10-12-23-8Z"/>
    <path fill="#ed3821" d="M71 84q28-8 33 20l-9-8 2 6q-11-13-26-18Z"/>
    <path fill="#ffdb29" d="M51 116q7-23 21-23-14 22 11 19-15 10-32 4Z"/>
    <path fill="#e65a12" d="M58 123q31 2 45-17l-2 13-11 9Z"/>
    <path fill="#fffcbd" d="M56 111q0-19 16-20-9 4-16 20Zm8-21q3-4 9-3Z"/>
    <path fill="#ba3d18" d="m81 95 2-1 1 2-2 1Zm5 4 2-1 1 2-2 1Zm5 4 2-1 1 2-2 1Zm-8-1 2-1 1 2-2 1Zm5 4 2-1 1 2-2 1Z"/>
    <path fill="none" stroke="#093f36" stroke-width="5" d="M78 83c15-3 27 8 27 23 0 9-4 16-13 22H51q-9-5-2-13c8-8 2-35 29-32Z"/>

    <path fill="#ff9d23" stroke="#093f36" stroke-width="5.5" d="M15 128h130l-5 20H20Z"/>
    <path fill="#e25524" d="M20 131h120l-3 12-29 2 6-5-51-1 17-2-58 1Z"/>
    <path fill="#fff1c2" stroke="#093f36" stroke-width="5" d="M9 122h142v10H9Z"/>
    <path fill="#ffbe4e" d="M12 129h98l-19-3h57v4H12Z"/>
  </g>
</svg>`;
  // Frutero dibujado a mano. La base sigue el borde del boleto.
  const grove=`<svg class="pc-grove" viewBox="0 0 380 154" aria-hidden="true" fill="none">
    <g stroke="#447260" stroke-width="1.2">
      <path d="M-10 56Q72 46 202 142M-10 66Q72 58 202 153M-10 78Q72 70 185 154M-10 90Q72 82 162 154M-10 102Q72 94 140 154M-10 114Q72 106 119 154M-10 126Q72 118 93 154M-10 138Q72 130 70 154"/>
      <path d="M390 30Q266 40 151 154M390 41Q266 51 169 154M390 52Q270 62 189 154M390 63Q276 73 211 154M390 74Q282 84 232 154M390 85Q290 95 251 154M390 96Q296 106 270 154M390 107Q306 117 292 154M390 118Q318 128 314 154M390 129Q340 139 336 154"/>
    </g>
    <g stroke="#103d32" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <path fill="#9cc578" d="M234 141Q233 72 326 68Q302 135 234 141Z"/>
      <path d="M240 133Q261 105 305 81"/>
      <path fill="#dffa80" d="M158 78Q100 91 67 28Q132 23 158 78Z"/>
      <path d="M157 78Q128 54 90 39"/>
      <path fill="#ff8449" d="M168 62C219 46 252 108 223 159H123C80 110 120 43 168 62Z"/>
      <path d="M168 67Q164 40 180 22" stroke="#f8da95" stroke-width="5"/>
      <path fill="#9dc67b" d="M172 48Q182 2 245 14Q225 58 172 48Z"/>
      <path d="M178 44Q194 30 222 21"/>
      <path d="M121 111Q124 90 139 84" stroke="#ffdb8c" stroke-width="6"/>
      <path fill="#dffa80" d="M185 146Q181 105 207 85C248 55 300 97 294 142Q280 178 208 164Z"/>
      <path d="M196 135Q194 112 213 94M201 140Q236 148 271 118" stroke="#749843"/>
      <path fill="#ffb554" d="M147 157Q153 112 221 110Q216 155 194 163Z"/>
      <path d="M158 153Q176 134 204 120"/>
    </g>
    <g stroke="#dffa80" stroke-width="2" stroke-linecap="round"><path d="M266 37v18m-8-9h16M67 83v13m-6-6h12"/></g>
  </svg>`;

  // Solo el controlador privado y la maqueta local eligen su texto y acciones.
  window.PadCodiViewV2 = function(root,{mode,amountHint,footer}) {
    root.innerHTML=`<header class="pc-head"><div class="pc-logo">${stand}<span>Puesto al Día<span>.</span></span></div>
      <span class="pc-role">${icon('lock')} ${mode}</span></header>
      <div class="pc-grid"><div class="pc-face">
        <div class="pc-summary"><div class="pc-eyebrow">Importe de prueba</div>
        <div class="pc-price">$0.01 <small>MXN</small></div>
        <div class="pc-amount-hint">${amountHint}</div></div>${grove}
      </div><div class="pc-ticket">
        <div class="pc-screen"><p>Abriendo el panel…</p></div>
        <div class="pc-live" role="status" aria-live="polite" aria-atomic="true"></div>
      </div></div>
      <div class="pc-foot">${footer}</div>`;
    const box=root.querySelector('.pc-screen'),live=root.querySelector('.pc-live');
    const btn=(op,label,secondary=false)=>`<button type="button" data-op="${op}" class="${secondary?'pc-quiet':'pc-main'}">${op==='status'?icon('repeat'):''}${label}${secondary?'':icon('arrow')}</button>`;
    const consult=()=>btn('status','Consultar estado',true);
    function show(step,title,body,tone='',focus=false) {
      const steps=['Revisar','Emitir','Resultado'];
      const trail=step? `<ol class="pc-track" aria-label="Avance">${steps.map((label,i)=>{
        const done=i+1<step;
        return `<li class="${done?'pc-done':''}" ${i+1===step?'aria-current="step"':''}><span aria-hidden="true">${done?icon('check'):i+1}</span>${label}</li>`;
      }).join('')}</ol>`:'';
      const sign=tone?`<div class="pc-sign pc-${tone}">${icon(tone)}</div>`:'';
      box.innerHTML=`${trail}${sign}<h2 tabindex="-1">${title}</h2>${body}`;
      if (focus) {
        live.textContent='';
        box.querySelector('h2').focus({preventScroll:false});
      } else if(live.textContent!==title) live.textContent=title;
    }
    return {show,box,btn,consult,icon};
  };
})();
