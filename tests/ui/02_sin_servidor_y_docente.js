const {JSDOM,VirtualConsole}=require('jsdom');
const fs=require('fs'); const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ok=(c,m)=>{console.log((c?"OK   ":"FALLO ")+m);if(!c)process.exitCode=1};
function mk(html,url,fetchImpl){const vc=new VirtualConsole();vc.on('jsdomError',e=>console.log('JSDOM-ERR',e.message));
 return new JSDOM(html,{url,virtualConsole:vc,runScripts:"dangerously",pretendToBeVisual:true,beforeParse(w){w.fetch=fetchImpl;w.scrollTo=()=>{}}})}
(async()=>{
 // A) sin servidor (como la página publicada)
 const html=fs.readFileSync(require('path').join(__dirname,'..','..','frontend','nexora.html'),'utf8');
 let dom=mk(html,"https://example.test/",async()=>{throw new Error("sin red")}); let w=dom.window,d=w.document,q=s=>d.querySelector(s);
 await sleep(400);
 ok(!!q("h1")&&q("h1").textContent.includes("NEXORA"),"sin servidor: campus se pinta");
 ok(q("#srv").hidden,"sin servidor: indicador oculto");
 ok(!q("#lf"),"sin servidor: no exige login");
 w.location.hash="wiki"; await sleep(200); ok(d.querySelectorAll("#res .card").length===24,"wiki: 24 fichas");
 q("#q").value="scorm"; q("#q").dispatchEvent(new w.Event("input",{bubbles:true})); await sleep(100); ok(d.querySelectorAll("#res .card").length>=1&&d.querySelectorAll("#res .card").length<24,"wiki: filtra por búsqueda");
 w.location.hash="academia"; await sleep(150); q("[data-c]").click(); await sleep(100);
 ok(d.querySelectorAll("[data-s]").length>=10,"academia: índice del temario completo ("+d.querySelectorAll("[data-s]").length+" secciones)");
 q("[data-s]").click(); await sleep(100); ok(d.querySelectorAll("article p").length>=1,"lector: muestra el texto de la sección");
 w.location.hash="tutor"; await sleep(150); q("#in").value="¿Qué es un LMS?"; q("#send").click(); await sleep(150);
 ok(/Origen/.test([...d.querySelectorAll(".msg.a")].pop().textContent),"tutor local cita origen");
 w.location.hash="juegos"; await sleep(100); q("#g1").click(); await sleep(100); ok(d.querySelectorAll(".opt").length===3,"juego quiz relámpago");
 q("#tAp").click(); ok(w.document.documentElement.style.getPropertyValue("--fs")==="1.1","botón A+ aumenta el texto");
 // B) panel docente con servidor
 const base=process.argv[2]; let cookie="";
 const f=async(u,o={})=>{o.headers={...(o.headers||{}),Cookie:cookie};const r=await fetch(new URL(u,base).href,o);const sc=r.headers.get("set-cookie");if(sc)cookie=sc.split(";")[0];return r};
 dom=mk(fs.readFileSync(require('path').join(__dirname,'..','..','frontend','nexora.html'),'utf8'),base+"/",f); w=dom.window;d=w.document;q=s=>d.querySelector(s);
 await sleep(600); q("#un").value="profe";q("#pw").value="profe-pass-1";q("#lf").dispatchEvent(new w.Event("submit",{cancelable:true,bubbles:true})); await sleep(800);
 ok([...d.querySelectorAll("nav button")].some(b=>b.textContent==="Panel docente"),"docente ve 'Panel docente'");
 [...d.querySelectorAll("nav button")].find(b=>b.textContent==="Panel docente").click(); await sleep(800);
 ok(d.querySelector("h1").textContent==="Panel docente"&&d.querySelectorAll(".tb tbody tr").length>=1,"panel docente muestra alumnado ("+d.querySelectorAll(".tb tbody tr").length+" filas) y finalización por curso: "+d.querySelectorAll("#main .bar").length);
 ok(!d.body.innerHTML.includes("pw_hash"),"no se expone ningún hash");
 process.exit(process.exitCode||0)
})().catch(e=>{console.log("ERROR",e);process.exit(1)});
