function login(m){let mode="login",msg="",err="";
 const draw=()=>{const reg=mode==="reg",fg=mode==="forgot";
  m.innerHTML=`<div class="auth"><section class="hero"><p class="eyebrow">Intelligent Learning Ecosystem</p><h1>${fg?"Recuperar contraseña":"Accede a NEXORA"}</h1><p>${fg?"Pide un código de un solo uso y úsalo para elegir una contraseña nueva.":"Guarda tu progreso en tu cuenta y continúa desde cualquier dispositivo."}</p><ul class="feat"><li>📚 Temario completo de 4 unidades</li><li>🤖 Tutor que cita sus fuentes</li><li>♿ Accesible y adaptable a ti</li></ul></section>
  <form class="card" id="lf" novalidate><h2>${fg?"Recuperación":reg?"Crear cuenta":"Iniciar sesión"}</h2>
  ${reg?'<label for="fn">Nombre y apellidos</label><input id="fn" type="text" autocomplete="name" required>':""}
  <label for="un">Usuario</label><input id="un" type="text" autocomplete="username" autocapitalize="none" required>
  ${fg?`<button class="btn alt" type="button" id="rq" style="margin-top:.6rem">Solicitar código</button>
  <label for="cd">Código de recuperación</label><input id="cd" type="text" autocomplete="one-time-code" autocapitalize="characters" required>
  <label for="pw">Contraseña nueva (mínimo 8 caracteres)</label><input id="pw" type="password" autocomplete="new-password" required>`
  :`<label for="pw">Contraseña${reg?" (mínimo 8 caracteres)":""}</label><input id="pw" type="password" autocomplete="${reg?"new-password":"current-password"}" required>`}
  <p id="ms" role="status" style="color:var(--ok)">${esc(msg)}</p><p id="er" role="alert" style="color:var(--bad)">${esc(err)}</p>
  <div class="row"><button class="btn" type="submit">${fg?"Cambiar contraseña":reg?"Crear cuenta":"Entrar"}</button><button class="btn alt" type="button" id="sw">${reg||fg?"Volver a iniciar sesión":"Crear cuenta"}</button></div>
  ${mode==="login"?'<p><button class="btn alt" type="button" id="fp">¿Has olvidado tu contraseña?</button></p>':""}
  <p><button class="btn alt" type="button" id="gu">Continuar sin cuenta (progreso solo en este navegador)</button></p></form></div>`;
  $("#sw").onclick=()=>{mode=mode==="login"?"reg":"login";msg=err="";draw()};
  if($("#fp"))$("#fp").onclick=()=>{mode="forgot";msg=err="";draw()};
  $("#gu").onclick=()=>{GUEST=true;setUser();render()};
  if(fg)$("#rq").onclick=async()=>{const u=$("#un").value;if(!u.trim()){err="Escribe tu usuario";msg="";draw();return}
   const r=await api("/auth/forgot",{username:u});msg=(r&&r.message)||"";err=r?(r.error||""):"No se pudo conectar con el servidor";draw();$("#un").value=u;$("#cd").focus()};
  $("#lf").onsubmit=async e=>{e.preventDefault();const u=$("#un").value;
   if(fg){const r=await api("/auth/reset",{username:u,code:$("#cd").value,password:$("#pw").value});
    if(r&&r.ok){mode="login";msg="Contraseña actualizada. Ya puedes iniciar sesión.";err="";draw();return}
    err=(r&&r.error)||"No se pudo conectar con el servidor";msg="";draw();$("#un").value=u;return}
   const b={username:u,password:$("#pw").value};if(reg)b.full_name=$("#fn").value;
   const r=await api(reg?"/auth/register":"/auth/login",b);
   if(!r||r.error){err=(r&&r.error)||"No se pudo conectar con el servidor";msg="";draw();$("#un").value=u;return}
   ME=r.user;sync(await api("/state"));await loadCourses();setUser();location.hash="campus";render()};
  const pw=$("#pw"),tg=document.createElement("button");tg.type="button";tg.className="btn alt sm";tg.textContent="Mostrar contraseña";tg.setAttribute("aria-pressed","false");tg.onclick=()=>{const s=pw.type==="password";pw.type=s?"text":"password";tg.textContent=s?"Ocultar contraseña":"Mostrar contraseña";tg.setAttribute("aria-pressed",String(s))};pw.after(tg);
  $("#un").focus()};draw()}
