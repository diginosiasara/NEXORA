const nz=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
function best(w){let top=null,bs=0;D.units.forEach((U,u)=>U.forEach((s,i)=>s.md.split("\n\n").forEach(p=>{if(p.length<80)return;const n=nz(p);const sc=w.reduce((a,k)=>a+(n.includes(k)?1:0),0);if(sc>bs){bs=sc;top={u,i,t:s.title,p:p.length>700?p.slice(0,700)+"…":p}}})));return bs>=Math.min(2,w.length)?top:null}
function tutor(m){
 m.innerHTML=`<h1>Tutor IA</h1><p>Pregunta sobre el temario. Esta versión recupera fragmentos de la Wiki y del texto íntegro de las 4 unidades (RAG local) y cita siempre su origen.</p><div class="chat" id="chat" aria-live="polite"></div><div class="row" aria-label="Preguntas sugeridas">${["¿Qué es un LMS?","¿Qué es SCORM?","¿Qué es la gamificación?","¿Qué es xAPI?"].map(s=>`<button class="btn alt sm" data-q="${s}">${s}</button>`).join("")}</div><form id="f" class="row" onsubmit="return false"><label class="sr" for="in">Tu pregunta</label><input id="in" type="text" placeholder="¿Qué diferencia hay entre LMS y LXP?" style="flex:1"><button class="btn" id="send">Preguntar</button></form>
 <p class="note">En el despliegue completo, esta capa llama a <code>NX_PKG_AI_ROUTER</code> (Ollama local o proveedor externo) con el mismo contexto recuperado. Si el contenido no está en el temario, el tutor lo indica como no verificado.</p>`;
 const add=(c,h)=>{const d=document.createElement("div");d.className="msg "+c;d.innerHTML=h;$("#chat").appendChild(d)};
 add("a","Hola, soy el tutor de NEXORA. ¿Qué concepto quieres repasar?");
 const ask=()=>{const t=$("#in").value.trim();if(!t)return;$("#in").value="";add("u",esc(t));
  if(API&&ME){api("/chat",{question:t}).then(r=>{if(!r||r.error)return add("a",esc((r&&r.error)||"El servidor no ha respondido."));add("a",`<p>${esc(r.answer)}</p><div class="src">${r.verified?"Origen: "+esc(r.sources.join(" · ")):"Origen: NO VERIFICADO"} · motor: ${esc(r.engine)}</div>`)});return}
  const w=t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").split(/\W+/).filter(x=>x.length>2);
  const sc=D.wikiTerms.map(x=>({x,s:w.reduce((a,k)=>a+((x.term+" "+x.def).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").includes(k)?(x.term.toLowerCase()===k?3:1):0),0)})).filter(r=>r.s>0).sort((a,b)=>b.s-a.s).slice(0,2);
  if(!sc.length){const hit=best(w);if(!hit){add("a","No encuentro esto en el temario, así que no puedo verificarlo. <div class='src'>Origen: NO VERIFICADO</div>");return}
   add("a",`<p>${esc(hit.p)}</p><div class="src">Origen: Unidad ${hit.u+1} · ${esc(hit.t)} <button class="btn alt" data-go="${hit.u}:${hit.i}">Abrir sección</button></div>`);
   $("#chat").querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>{const[a,c]=b.dataset.go.split(":");rd={c:"c"+(+a+1),i:+c};go("academia");render()});return}
  add("a",sc.map(r=>`<p><strong>${esc(r.x.term)}</strong>: ${esc(r.x.def)}<br><em>Ejemplo:</em> ${esc(r.x.example)}</p>`).join("")+`<div class="src">Origen: Wiki NEXORA (${sc.map(r=>esc(r.x.term)).join(", ")})</div>`)};
 m.querySelectorAll("[data-q]").forEach(b=>b.onclick=()=>{$("#in").value=b.dataset.q;ask()});$("#send").onclick=ask;$("#in").onkeydown=e=>{if(e.key==="Enter")ask()};}
