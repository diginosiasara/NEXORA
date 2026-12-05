
const D=__DATA__;
const $=s=>document.querySelector(s), esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const SV=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IC={campus:SV('<path d="M3 11l9-8 9 8M5 10v10h14V10"/>'),wiki:SV('<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 19V5"/>'),academia:SV('<path d="M2 9l10-5 10 5-10 5zM6 11v5c3 2.5 9 2.5 12 0v-5"/>'),juegos:SV('<rect x="3" y="8" width="18" height="10" rx="5"/><path d="M8 11v4M6 13h4M16 12h.01M18 14h.01"/>'),tutor:SV('<path d="M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 16l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>'),docente:SV('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),gestor:SV('<path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>')};
const catColor=c=>`hsl(${[...c].reduce((a,x)=>a+x.charCodeAt(0),0)*37%360} 65% 45%)`;
const BASE=[["campus","Campus"],["wiki","Wiki"],["academia","Academia"],["juegos","Juegos"],["tutor","Tutor IA"]];
let view=BASE,ME=null,GUEST=false,AI=null;
let S={pts:0,done:{},fs:1,theme:"auto",focus:false,motion:false};
try{Object.assign(S,JSON.parse(localStorage.getItem("nexora")||"{}"))}catch(e){}
const save=()=>{try{localStorage.setItem("nexora",JSON.stringify(S))}catch(e){}};
let API=false;
