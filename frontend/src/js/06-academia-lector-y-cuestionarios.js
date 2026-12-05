let curC=null,rd=null;
const md=x=>{let h="",ul=false;for(const p of x.split("\n\n")){if(p.startsWith("- ")){if(!ul){h+="<ul>";ul=true}h+="<li>"+esc(p.slice(2))+"</li>"}else{if(ul){h+="</ul>";ul=false}h+="<p>"+esc(p)+"</p>"}}return h+(ul?"</ul>":"")};
function reader(m){const cc=D.courses.find(x=>x.id===rd.c)||{id:rd.c},U=unitsOf(cc),s=U[rd.i],k=rk(cc,rd.i);if(!s){rd=null;render();return}S.read=S.read||{};if(!S.read[k]){S.read[k]=1;S.pts+=2;save();if(API&&ME)api("/section/read",{key:k}).then(sync)}
 m.innerHTML=`<div class="rp" aria-hidden="true"><i></i></div><button class="btn alt" id="rb">← Índice de la unidad</button><p class="chip">Unidad ${+rd.c.slice(1)} · sección ${rd.i+1} de ${U.length} · ${Math.max(1,Math.round(s.md.length/1200))} min de lectura</p><h1>${esc(s.title)}</h1><article class="prose">${md(s.md)}</article><div class="row"><button class="btn alt" id="rp" ${rd.i?'':'disabled'}>← Anterior</button><button class="btn" id="rn" ${rd.i<U.length-1?'':'disabled'}>Siguiente →</button></div>`;
 $("#rb").onclick=()=>{rd=null;render()};$("#rp").onclick=()=>{rd.i--;render();scrollTo(0,0)};$("#rn").onclick=()=>{rd.i++;render();scrollTo(0,0)}}
function academia(m){
 if(rd)return reader(m);
 if(!curC){m.innerHTML=`<h1>Academia</h1><div class="grid">${D.courses.map(c=>`<article class="card course" style="--k:${c.color}"><span class="badge" aria-hidden="true">${c.emoji}</span><h3>${esc(c.num)} · ${esc(c.title)}</h3><p>${esc(c.desc)}</p><button class="btn" data-c="${c.id}">Abrir</button></article>`).join("")}</div>`;
  m.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>{curC=b.dataset.c;render()});return}
 const c=D.courses.find(x=>x.id===curC);
 m.innerHTML=`<button class="btn alt" id="back">← Cursos</button><h1>${c.emoji} ${esc(c.title)}</h1><div class="row"><span class="chip">${c.lessons.filter((_,i)=>S.done[lk(c,i)]).length}/${c.lessons.length} lecciones</span><span class="chip">${unitsOf(c).length} secciones de lectura</span></div><div class="bar"><i style="width:${pct(c)}%"></i></div>
 ${c.lessons.map((l,i)=>{const k=lk(c,i),d=S.done[k];return `<article class="card lesson${d?' done':''}"><span class="step" aria-hidden="true">${d?"✓":i+1}</span><h3><span class="sr">Lección ${i+1}${d?", completada":""}: </span>${esc(l.title)}</h3><ul>${l.bullets.map(b=>`<li>${esc(b)}</li>`).join("")}</ul><div class="callout"><strong>Ejemplo</strong><br>${esc(l.example)}</div><div class="callout key"><strong>💡 Recuerda</strong><br>${esc(l.retro)}</div><button class="btn ${d?'alt':''}" data-l="${k}" ${d?'disabled':''}>${d?'Completada':'Marcar completada (+10)'}</button></article>`}).join("")}
 ${unitsOf(c).length?"<h2>📖 Temario completo (texto íntegro)</h2>":""}${API&&unitsOf(c).length?`<p><a href="/content/courses/Unidad0${c.id.slice(1)}.pdf" target="_blank" rel="noopener">Abrir PDF original de la unidad</a></p>`:""}<div class="grid">${unitsOf(c).map((s,i)=>`<button class="opt" data-s="${i}">${(S.read||{})[rk(c,i)]?"✓ ":""}${esc(s.title)}</button>`).join("")}</div>
 ${c.quiz.length?'<h2>Cuestionario</h2><div id="qz"></div>':""}`;
 m.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>{rd={c:c.id,i:+b.dataset.s};render();scrollTo(0,0)});
 $("#back").onclick=()=>{curC=null;render()};
 m.querySelectorAll("[data-l]").forEach(b=>b.onclick=async()=>{S.done[b.dataset.l]=1;S.pts+=10;save();if(API&&ME)sync(await api("/lesson/complete",{key:b.dataset.l}));say("Lección completada, +10 puntos");render()});
 if(c.quiz.length)quiz($("#qz"),c.quiz.map(q=>({q:q.q,o:q.options,a:q.answer,w:q.why})),5,c.id);}
function quiz(el,Q,pp,kid){let i=0,sc=0,ans=[];(function step(){if(i>=Q.length){const p=Math.round(100*sc/Q.length),srv=API&&ME;
 const show=g=>{el.innerHTML=`<div class="card"><h3>Resultado: ${sc}/${Q.length} (${p}%)</h3><p>${g==null?"":"+"+g+" puntos. "}${p>=60?'¡Superado!':'Repasa las lecciones e inténtalo de nuevo.'}</p><button class="btn" id="rq">Repetir</button></div>`;$("#rq").onclick=()=>{i=0;sc=0;ans=[];step()}};
 if(srv&&kid){show(null);api("/quiz/submit",{course:kid,answers:ans}).then(r=>{if(r&&r.result){sync(r);show(r.result.gain)}})}   // corrige el servidor
 else if(srv){const before=S.pts;show(null);api("/points",{points:sc*pp,reason:"GAME"}).then(r=>{sync(r);show(Math.max(0,S.pts-before))})}
 else{S.pts+=sc*pp;save();show(sc*pp)}return}
 const q=Q[i];el.innerHTML=`<div class="card"><div class="bar" aria-hidden="true"><i style="width:${100*i/Q.length}%"></i></div><p class="chip">Pregunta ${i+1} de ${Q.length}</p><h3>${esc(q.q)}</h3>${q.o.map((o,k)=>`<button class="opt" data-k="${k}"><b class="ltr" aria-hidden="true">${"ABCD"[k]}</b><span>${esc(o)}</span></button>`).join("")}<p id="fb" aria-live="polite"></p></div>`;
 el.querySelectorAll(".opt").forEach(b=>b.onclick=()=>{const k=+b.dataset.k;ans[i]=k;el.querySelectorAll(".opt").forEach(x=>x.disabled=true);
  el.querySelectorAll(".opt")[q.a].classList.add("ok");if(k!==q.a)b.classList.add("bad");else sc++;
  $("#fb").textContent=(k===q.a?"Correcto. ":"Incorrecto. ")+(q.w||"");const n=document.createElement("button");n.className="btn";n.textContent="Siguiente";n.onclick=()=>{i++;step()};el.firstChild.appendChild(n);n.focus()})})()}

