function account(m){
 if(ME.must_change)m.insertAdjacentHTML("afterbegin",`<div class="card" id="mcw" role="alert" style="border-color:var(--bad);margin-bottom:1rem"><strong>⚠ Estás usando la contraseña predeterminada.</strong> Cámbiala ahora en «Mi cuenta» (al final de esta página).</div>`);
 m.insertAdjacentHTML("beforeend",`<section class="card" style="margin-top:1rem"><h2>Mi cuenta y mis datos</h2><p>Puedes cambiar tu contraseña, descargar tus datos o eliminar tu cuenta.</p>
 <form id="pf" novalidate><label for="pc">Contraseña actual</label><input id="pc" type="password" autocomplete="current-password"><label for="pn">Contraseña nueva (mínimo 8 caracteres)</label><input id="pn" type="password" autocomplete="new-password"><p id="pm" role="status"></p><button class="btn" type="submit">Cambiar contraseña</button></form>
 <div class="row"><a class="btn alt" style="text-decoration:none" href="/api/me/export" download>Descargar mis datos</a><button class="btn alt" id="del">Eliminar mi cuenta</button></div><p id="dm" role="alert"></p></section>`);
 $("#pf").onsubmit=async e=>{e.preventDefault();const r=await api("/me/password",{current:$("#pc").value,new:$("#pn").value}),pm=$("#pm");
  if(r&&r.ok){ME.must_change=false;pm.style.color="var(--ok)";pm.textContent="Contraseña cambiada. Se han cerrado tus otras sesiones.";$("#pc").value=$("#pn").value="";const b=$("#mcw");if(b)b.remove()}
  else{pm.style.color="var(--bad)";pm.textContent=(r&&r.error)||"No se pudo conectar con el servidor"}};
 $("#del").onclick=async()=>{const pw=prompt("Para eliminar tu cuenta y todo tu progreso, escribe tu contraseña:");if(!pw)return;const r=await api("/me/delete",{password:pw});
  if(r&&r.ok){ME=null;resetLocal();setUser();render()}else $("#dm").textContent=(r&&r.error)||"No se pudo eliminar"}}
addEventListener("scroll",()=>{const i=document.querySelector(".rp i");if(i){const h=document.documentElement;i.style.width=Math.min(100,100*scrollY/Math.max(1,h.scrollHeight-innerHeight))+"%"}},{passive:true});
addEventListener("hashchange",()=>{render();$("#main").focus()});

