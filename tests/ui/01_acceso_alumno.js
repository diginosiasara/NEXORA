const {JSDOM}=require('jsdom');
const base=process.argv[2]; let cookie="";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function run(){
 const html=await (await fetch(base+"/campus")).text();
 const vc=new (require('jsdom').VirtualConsole)();vc.on('jsdomError',e=>console.log('JSDOM-ERR',e.message,(e.detail&&e.detail.stack||e.stack||'').split('\n').slice(0,4).join(' | ')));vc.on('error',(...a)=>console.log('CONSOLE-ERR',...a));
 const dom=new JSDOM(html,{virtualConsole:vc,url:base+"/campus",runScripts:"dangerously",pretendToBeVisual:true,beforeParse(w){
  w.fetch=async(u,o={})=>{o.headers={...(o.headers||{}),Cookie:cookie};const r=await fetch(new URL(u,base).href,o);const sc=r.headers.get("set-cookie");if(sc)cookie=sc.split(";")[0];return r};
  w.scrollTo=()=>{};w.prompt=()=>null}});
 const w=dom.window,d=w.document,q=s=>d.querySelector(s);
 const ok=(c,m)=>{console.log((c?"OK   ":"FALLO ")+m);if(!c)process.exitCode=1};
 await sleep(600);
 ok(!!q("#lf"),"pantalla de acceso al abrir sin sesión");
 ok(q("#srv").textContent.includes("Servidor simulado"),"indicador de servidor");
 q("#sw").click(); await sleep(50);
 q("#fn").value="Lucía Gómez";q("#un").value="lucia";q("#pw").value="clave-segura-1";
 q("#lf").dispatchEvent(new w.Event("submit",{cancelable:true,bubbles:true})); await sleep(900);
 ok(q("h1").textContent.includes("Lucía"),"registro y saludo personalizado: "+q("h1").textContent);
 ok(q("#srv").textContent.includes("Alumnado"),"chip de rol: "+q("#srv").textContent);
 ok(![...d.querySelectorAll("nav button")].some(b=>b.textContent==="Panel docente"),"alumno no ve el panel docente");
 ok(!!q("#del"),"bloque Mi cuenta visible");
 w.location.hash="academia"; await sleep(200); q("[data-c]").click(); await sleep(100);
 const b=q("[data-l]"); b.click(); await sleep(600);
 ok(q("[data-l]").disabled,"lección marcada completada (persistida en servidor)");
 const st=await (await w.fetch("/api/state")).json(); ok(st.pts>=10&&st.done["L1"]===1,"estado en servidor: "+JSON.stringify({pts:st.pts}));
 w.location.hash="tutor"; await sleep(200); q("#in").value="¿Qué es SCORM?"; q("#send").click(); await sleep(900);
 const msgs=[...d.querySelectorAll(".msg.a")].pop().textContent; ok(/Origen/.test(msgs)&&/motor/.test(msgs),"tutor responde vía servidor con origen y motor");
 q("#out").click(); await sleep(500);
 ok(!!q("#lf"),"cerrar sesión vuelve al acceso");
 // docente
 cookie=""; q("#gu")&&0;
 const r=await fetch(base+"/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:"profe",password:"profe-pass-1"})});
 cookie=r.headers.get("set-cookie").split(";")[0]; w.location.hash="docente"; w.dispatchEvent(new w.HashChangeEvent("hashchange"));
 const me=await (await w.fetch("/api/auth/me")).json(); ok(me.user&&me.user.role==="DOCENTE","sesión docente");
 w.location.reload&&0; dom.window.close();
}
run().catch(e=>{console.log("ERROR",e);process.exit(1)});
