const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ok=(c,m)=>{console.log((c?"OK   ":"FALLO ")+m);if(!c)process.exitCode=1};
const base=process.argv[2];let cookie="";
const f=async(u,o={})=>{o.headers={...(o.headers||{}),Cookie:cookie};const r=await fetch(new URL(u,base).href,o);const sc=r.headers.get("set-cookie");if(sc)cookie=sc.split(";")[0];return r};
const vc=new VirtualConsole();vc.on('jsdomError',e=>console.log('JSDOM-ERR',e.message));
(async()=>{
 const dom=new JSDOM(fs.readFileSync(require('path').join(__dirname,'..','..','frontend','nexora.html'),'utf8'),{url:base+"/",virtualConsole:vc,runScripts:"dangerously",pretendToBeVisual:true,beforeParse(w){w.fetch=f;w.scrollTo=()=>{};w.confirm=()=>true}});
 const w=dom.window,d=w.document,q=s=>d.querySelector(s),ev=(el,t)=>el.dispatchEvent(new w.Event(t,{cancelable:true,bubbles:true}));
 await sleep(600);
 // alumno: no ve editor
 q("#sw").click();await sleep(50);q("#fn").value="Alu Uno";q("#un").value="aluuno";q("#pw").value="clave-larga-1";ev(q("#lf"),"submit");await sleep(800);
 w.location.hash="wiki";await sleep(500);ok(!q("#wnew"),"alumno: sin botón de nueva ficha");ok(d.querySelectorAll("#res .card").length===24,"alumno: ve 24 fichas desde la API");
 q("#out").click();await sleep(400);
 q("#un").value="profe";q("#pw").value="profe-pass-1";ev(q("#lf"),"submit");await sleep(800);
 w.location.hash="wiki";await sleep(500);ok(!!q("#wnew"),"docente: botón de nueva ficha");
 q("#wnew").click();await sleep(50);q("#wt").value="Microlearning";q("#wc").value="Contenido";q("#wd").value="Aprendizaje en píldoras breves y enfocadas.";q("#wx").value="Vídeos de 3 minutos";ev(q("#wfm"),"submit");await sleep(700);
 ok(d.querySelectorAll("#res .card").length===25,"nueva ficha creada (25 fichas)");
 const card=[...d.querySelectorAll("#res .card")].find(c=>c.textContent.includes("Microlearning"));ok(!!card,"la ficha aparece en la lista");
 card.querySelector("[data-e]").click();await sleep(50);ok(q("#wt").value==="Microlearning","editar: formulario precargado");
 q("#wt").value="Microaprendizaje";ev(q("#wfm"),"submit");await sleep(700);ok(d.body.textContent.includes("Microaprendizaje")&&!d.body.textContent.includes("Microlearning"),"ficha editada");
 q("#wnew").click();await sleep(50);q("#wt").value="Zz";q("#wc").value="X";q("#wd").value="corta";ev(q("#wfm"),"submit");await sleep(500);ok(/Categoría|Definición/.test(q("#wer").textContent),"validación visible: "+q("#wer").textContent);
 q("#wcn").click();
 [...d.querySelectorAll("#res .card")].find(c=>c.textContent.includes("Microaprendizaje")).querySelector("[data-d]").click();await sleep(700);
 ok(d.querySelectorAll("#res .card").length===24,"ficha eliminada (24 fichas)");
 process.exit(process.exitCode||0)})().catch(e=>{console.log("ERROR",e);process.exit(1)});
