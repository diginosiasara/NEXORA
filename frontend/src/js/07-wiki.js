async function wiki(m){
 let T=D.wikiTerms;
 if(API){const r=await api("/wiki");if(Array.isArray(r))T=r.map(x=>({id:x.article_id,cat:x.category,term:x.term,emoji:x.emoji,def:x.definition,example:x.example,fact:x.fun_fact}))}
 const can=!!(API&&ME&&(ME.roles.includes("DOCENTE")||ME.roles.includes("ADMIN")));let cat="Todas",q="";
 const cats=()=>["Todas",...new Set(T.map(t=>t.cat))];
 m.innerHTML=`<h1>Wiki</h1>${can?'<div class="row"><button class="btn" id="wnew">＋ Nueva ficha</button></div><div id="wed"></div>':""}<label class="sr" for="q">Buscar</label><input id="q" type="search" placeholder="Buscar concepto…"><div class="row" id="cats" role="group" aria-label="Categorías"></div><div class="grid" id="res"></div>`;
 const edit=t=>{t=t||{};$("#wed").innerHTML=`<form class="card" id="wfm" novalidate style="margin-bottom:1rem"><h2>${t.id?"Editar ficha":"Nueva ficha"}</h2>
  <label for="wt">Término</label><input id="wt" type="text" maxlength="120" value="${esc(t.term||"")}" required>
  <label for="wc">Categoría</label><input id="wc" type="text" maxlength="80" list="wcl" value="${esc(t.cat||"")}" required><datalist id="wcl">${cats().slice(1).map(c=>`<option value="${esc(c)}">`).join("")}</datalist>
  <label for="we">Emoji</label><input id="we" type="text" maxlength="8" value="${esc(t.emoji||"📘")}">
  <label for="wd">Definición (10–1000 caracteres)</label><textarea id="wd" rows="3" maxlength="1000" required>${esc(t.def||"")}</textarea>
  <label for="wx">Ejemplo</label><textarea id="wx" rows="2" maxlength="1000">${esc(t.example||"")}</textarea>
  <label for="wk">Dato curioso</label><textarea id="wk" rows="2" maxlength="500">${esc(t.fact||"")}</textarea>
  <p id="wer" role="alert" style="color:var(--bad)"></p><div class="row"><button class="btn" type="submit">Guardar</button><button class="btn alt" type="button" id="wcn">Cancelar</button></div></form>`;
  $("#wcn").onclick=()=>{$("#wed").innerHTML=""};$("#wt").focus();
  $("#wfm").onsubmit=async e=>{e.preventDefault();const r=await api("/wiki/save",{article_id:t.id||null,term:$("#wt").value,category:$("#wc").value,emoji:$("#we").value,definition:$("#wd").value,example:$("#wx").value,fun_fact:$("#wk").value});
   if(!r||r.error)return $("#wer").textContent=(r&&r.error)||"Sin conexión con el servidor";render()}};
 if(can)$("#wnew").onclick=()=>edit();
 const draw=()=>{$("#cats").innerHTML=cats().map(c=>`<button class="btn ${c===cat?'':'alt'}" aria-pressed="${c===cat}" data-c="${esc(c)}">${esc(c)}</button>`).join("");
  $("#cats").querySelectorAll("button").forEach(b=>b.onclick=()=>{cat=b.dataset.c;draw()});
  const r=T.filter(t=>(cat==="Todas"||t.cat===cat)&&(t.term+t.def).toLowerCase().includes(q));
  $("#res").innerHTML=r.map(t=>`<article class="card wk" style="--k:${catColor(t.cat)}"><span class="chip">${esc(t.cat)}</span><h3><span aria-hidden="true">${esc(t.emoji)}</span> ${esc(t.term)}</h3><p>${esc(t.def)}</p><p><strong>Ejemplo:</strong> ${esc(t.example)}</p><p class="src">💡 ${esc(t.fact)}</p>${can&&t.id?`<div class="row"><button class="btn alt" data-e="${t.id}">Editar</button><button class="btn alt" data-d="${t.id}">Eliminar</button></div>`:""}</article>`).join("")||'<div class="card empty"><b>Sin resultados</b><p>Prueba con otra palabra o cambia de categoría.</p></div>';
  $("#res").querySelectorAll("[data-e]").forEach(b=>b.onclick=()=>{edit(T.find(x=>x.id==b.dataset.e));scrollTo(0,0)});
  $("#res").querySelectorAll("[data-d]").forEach(b=>b.onclick=async()=>{const x=T.find(y=>y.id==b.dataset.d);if(!confirm("¿Eliminar la ficha «"+x.term+"»?"))return;const r=await api("/wiki/delete",{article_id:x.id});if(r&&r.ok)render()})};
 $("#q").oninput=e=>{q=e.target.value.toLowerCase();draw();$("#q").focus()};draw()}

