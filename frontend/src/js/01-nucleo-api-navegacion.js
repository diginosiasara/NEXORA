function resetLocal(){S.pts=0;S.done={};S.read={};save()}
async function api(p,o){try{const r=await fetch("/api"+p,o?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(o)}:undefined);const j=await r.json().catch(()=>null);
 if(r.ok)return j;
 if(r.status===401&&!p.startsWith("/auth/")&&ME){ME=null;resetLocal();setUser();render()}
 return {error:(j&&j.error)||"Error "+r.status}}catch(e){return null}}
function setUser(){const t=ME&&(ME.roles.includes("DOCENTE")||ME.roles.includes("ADMIN"));view=BASE.concat(t?[["docente","Panel docente"],["gestor","Gestor de cursos"]]:[]);
 const b=$("#srv");b.hidden=!API;b.title="IA: "+(AI||"extractiva");
 b.textContent=ME?"👤 "+ME.full_name+" · "+({ALUMNO:"Alumnado",DOCENTE:"Docente",ADMIN:"Admin"}[ME.role]):"🟢 Servidor simulado"+(GUEST?" · invitado":"");$("#out").hidden=!ME}
function sync(st){if(st&&typeof st.pts==="number"){S.pts=st.pts;if(st.done)S.done=st.done;if(st.read)S.read=st.read;save()}}
const lk=(c,i)=>c.lessons[i].id?"L"+c.lessons[i].id:c.id+":"+i;
const allKeys=()=>D.courses.flatMap(c=>c.lessons.map((l,i)=>lk(c,i)));
const unitsOf=c=>D.unitsBy?(D.unitsBy[c.id]||[]):(D.units[+c.id.slice(1)-1]||[]);   // con servidor, el temario sale de la API (editable)
const rk=(c,i)=>{const s=unitsOf(c)[i];return s&&s.id?"S"+s.id:(+c.id.slice(1)-1)+":"+i};      // clave de lectura: identificador de sección
async function loadCourses(){const r=await api("/courses");if(Array.isArray(r)&&r.length)D.courses=r;const u=await api("/units");if(u&&!u.error&&!Array.isArray(u))D.unitsBy=u}
function applyPrefs(){const r=document.documentElement;r.style.setProperty("--fs",S.fs);
 if(S.theme==="auto")r.removeAttribute("data-theme");else r.dataset.theme=S.theme;
 document.body.classList.toggle("focus",S.focus);document.body.classList.toggle("nomotion",S.motion);
 $("#tFocus").setAttribute("aria-pressed",S.focus);$("#tMotion").setAttribute("aria-pressed",S.motion);}
$("#tAm").onclick=()=>{S.fs=Math.max(.8,+(S.fs-.1).toFixed(1));applyPrefs();save()};
$("#tAp").onclick=()=>{S.fs=Math.min(1.8,+(S.fs+.1).toFixed(1));applyPrefs();save()};
$("#tTheme").onclick=()=>{const o=["auto","light","dark","contrast"];S.theme=o[(o.indexOf(S.theme)+1)%4];applyPrefs();save();say("Tema: "+S.theme)};
$("#tFocus").onclick=()=>{S.focus=!S.focus;applyPrefs();save()};
$("#tMotion").onclick=()=>{S.motion=!S.motion;applyPrefs();save()};
function toast(t){let e=$("#toast");if(!e){e=document.createElement("div");e.id="toast";e.setAttribute("aria-hidden","true");document.body.appendChild(e)}e.textContent=t;e.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove("on"),2200)}
function say(t){toast(t);let e=$("#live");if(!e){e=document.createElement("div");e.id="live";e.className="sr";e.setAttribute("aria-live","polite");document.body.appendChild(e)}e.textContent=t}
function level(){return Math.floor(S.pts/100)+1}
function pct(c){const n=c.lessons.length;return n?Math.round(100*c.lessons.filter((l,i)=>S.done[lk(c,i)]).length/n):0}
function go(v){location.hash=v}
function nav(v){$("#nav").innerHTML=view.map(([k,t])=>`<button data-v="${k}" ${k===v?'aria-current="page"':''}>${IC[k]||""}<span>${t}</span></button>`).join("");
 $("#nav").querySelectorAll("button").forEach(b=>b.onclick=()=>go(b.dataset.v))}
function render(){const v=(location.hash||"#campus").slice(1).split("/")[0];const ok=view.some(x=>x[0]===v)?v:"campus";const m=$("#main");
 if(API&&!ME&&!GUEST){nav("");m.innerHTML="";return login(m)}
 nav(ok);m.innerHTML="";({campus,wiki,academia,juegos,tutor,docente,gestor}[ok])(m);
 if(ok==="campus"&&API&&ME)account(m)}
$("#out").onclick=async()=>{await api("/auth/logout",{});ME=null;GUEST=false;resetLocal();await loadCourses();setUser();location.hash="campus";render()};
