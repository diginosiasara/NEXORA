const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ok=(c,m)=>{console.log((c?"OK   ":"FALLO ")+m);if(!c)process.exitCode=1};
const base=process.argv[2],outbox=process.argv[3];let cookie="";
const f=async(u,o={})=>{o.headers={...(o.headers||{}),Cookie:cookie};const r=await fetch(new URL(u,base).href,o);const sc=r.headers.get("set-cookie");if(sc)cookie=sc.split(";")[0];return r};
const vc=new VirtualConsole();vc.on('jsdomError',e=>console.log('JSDOM-ERR',e.message));
(async()=>{
 const dom=new JSDOM(fs.readFileSync(require('path').join(__dirname,'..','..','frontend','nexora.html'),'utf8'),{url:base+"/",virtualConsole:vc,runScripts:"dangerously",pretendToBeVisual:true,beforeParse(w){w.fetch=f;w.scrollTo=()=>{};w.confirm=()=>true}});
 const w=dom.window,d=w.document,q=s=>d.querySelector(s),ev=(el,t)=>el.dispatchEvent(new w.Event(t,{cancelable:true,bubbles:true}));
 await sleep(600);
 // admin con clave predeterminada
 q("#un").value="Admin";q("#pw").value="Admin*123";ev(q("#lf"),"submit");await sleep(900);
 ok(q("#srv").textContent.includes("Admin"),"Admin entra con Admin*123 (usuario en mayúscula): "+q("#srv").textContent);
 ok(!!q("#mcw")&&/predeterminada/.test(q("#mcw").textContent),"aviso de contraseña predeterminada visible");
 q("#pc").value="Admin*123";q("#pn").value="Admin*123";ev(q("#pf"),"submit");await sleep(500);ok(/distinta/.test(q("#pm").textContent),"rechaza repetir la misma contraseña: "+q("#pm").textContent);
 q("#pc").value="Admin*123";q("#pn").value="Nueva*Clave-9";ev(q("#pf"),"submit");await sleep(700);
 ok(/cambiada/.test(q("#pm").textContent)&&!q("#mcw"),"cambio correcto y desaparece el aviso");
 q("#out").click();await sleep(400);
 q("#un").value="admin";q("#pw").value="Admin*123";ev(q("#lf"),"submit");await sleep(600);ok(/incorrectos/.test(q("#er").textContent),"la clave antigua ya no entra");
 // recuperación
 q("#fp").click();await sleep(50);ok(!!q("#rq"),"pantalla de recuperación");
 q("#un").value="admin";q("#rq").click();await sleep(700);ok(/código/.test(q("#ms").textContent),"mensaje tras solicitar código");
 const txt=fs.readFileSync(outbox+"/correos.log","utf8");const code=[...txt.matchAll(/código es ([A-Z2-9]{10})/g)].pop()[1];
 q("#cd").value="ZZZZZZZZZZ";q("#pw").value="Otra*Clave-77";ev(q("#lf"),"submit");await sleep(600);ok(/no válido|caducado/.test(q("#er").textContent),"código erróneo rechazado");
 q("#cd").value=code;q("#pw").value="Otra*Clave-77";ev(q("#lf"),"submit");await sleep(800);
 ok(/actualizada/.test(q("#ms").textContent),"recuperación con el código correcto");
 q("#un").value="admin";q("#pw").value="Otra*Clave-77";ev(q("#lf"),"submit");await sleep(800);ok(q("#srv").textContent.includes("Admin")&&!q("#mcw"),"entra con la nueva clave, sin aviso");
 process.exit(process.exitCode||0)})().catch(e=>{console.log("ERROR",e);process.exit(1)});
