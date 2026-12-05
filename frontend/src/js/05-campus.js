function campus(m){
 const ks=allKeys(),tot=ks.length,dn=ks.filter(k=>S.done[k]).length,pa=tot?Math.round(100*dn/tot):0;
 m.innerHTML=`<section class="hero split"><div><p class="eyebrow">Intelligent Learning Ecosystem</p><h1>Bienvenida/o${ME?", "+esc(ME.full_name.split(" ")[0]):""} a NEXORA</h1><p>Conocimiento, formación y tutoría con IA en un único ecosistema. Continúa donde lo dejaste.</p>
 <div class="row"><button class="btn light" id="go">${dn?"Continuar aprendiendo":"Empezar ahora"}</button><span class="chip glass">⭐ ${S.pts} puntos</span><span class="chip glass">Nivel ${level()}</span></div></div>
 <div class="ring" role="img" aria-label="${pa}% del temario completado" style="--p:${pa}"><b>${pa}%</b><small>${dn}/${tot} lecciones</small></div></section>
 <div class="stats"><div class="stat"><b>${S.pts}</b><span>puntos</span></div><div class="stat"><b>${level()}</b><span>nivel · faltan ${100-S.pts%100} pts</span></div><div class="stat"><b>${dn}</b><span>lecciones completadas</span></div><div class="stat"><b>${Object.keys(S.read||{}).length}</b><span>secciones leídas</span></div></div>
 <h2>Tus cursos</h2><div class="grid">${D.courses.map(c=>`<article class="card course" style="--k:${c.color}"><span class="badge" aria-hidden="true">${c.emoji}</span><h3>${esc(c.title)}</h3><p>${esc(c.desc)}</p><div class="bar" role="progressbar" aria-valuenow="${pct(c)}" aria-valuemin="0" aria-valuemax="100" aria-label="Progreso"><i style="width:${pct(c)}%"></i></div><div class="row"><button class="btn" data-c="${c.id}">${pct(c)?'Continuar':'Empezar'}</button></div></article>`).join("")}</div>
 <h2>Competencias</h2><div class="grid">${D.competencias.map(c=>`<div class="card"><span class="badge" aria-hidden="true">${c.emoji}</span><h3>${esc(c.title)}</h3><p>${esc(c.desc)}</p></div>`).join("")}</div>
 <p class="note">Progreso y puntos se guardan en este navegador. En el despliegue con Oracle APEX se persisten en <code>NX_LESSON_COMPLETIONS</code> y <code>NX_POINTS_LEDGER</code>.</p>`;
 $("#go").onclick=()=>{const c=D.courses.find(x=>pct(x)<100)||D.courses[0];curC=c.id;go("academia")};
 m.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>{curC=b.dataset.c;go("academia")});}
