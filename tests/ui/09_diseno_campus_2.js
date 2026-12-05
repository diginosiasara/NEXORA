const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ok=(c,m)=>{console.log((c?"OK   ":"FALLO ")+m);if(!c)process.exitCode=1};
const vc=new VirtualConsole();vc.on('jsdomError',e=>console.log('JSDOM-ERR',e.message));
(async()=>{
 const mk=(fetchImpl)=>new JSDOM(fs.readFileSync(require('path').join(__dirname,'..','..','frontend','nexora.html'),'utf8'),{url:"http://x.test/",virtualConsole:vc,runScripts:"dangerously",pretendToBeVisual:true,beforeParse(w){w.fetch=fetchImpl;w.scrollTo=()=>{}}});
 let dom=mk(async()=>{throw 1}),w=dom.window,d=w.document,q=s=>d.querySelector(s);await sleep(400);
 ok(d.querySelectorAll(".stats .stat").length===4,"portada: 4 paneles de estadísticas");
 ok(d.querySelectorAll(".badge").length>=10,"portada: insignias en cursos y competencias");
 q("#go").click();await sleep(100);
 ok(d.querySelectorAll(".lesson .step").length===3,"curso: lecciones numeradas con paso");
 ok(d.querySelectorAll(".callout").length===6&&d.querySelectorAll(".callout.key").length===3,"curso: recuadros Ejemplo y Recuerda");
 ok(/0\/3 lecciones/.test(q("main .chip").textContent),"curso: contador de lecciones: "+q("main .chip").textContent);
 q("[data-l]").click();await sleep(100);
 ok(q("#toast")&&q("#toast").classList.contains("on")&&/\+10/.test(q("#toast").textContent),"aviso emergente al ganar puntos: "+(q("#toast")||{}).textContent);
 ok(q(".lesson.done .step").textContent==="✓"&&/completada/.test(q(".lesson.done h3").textContent),"lección completada: ✓ y texto para lector de pantalla");
 q("[data-s]").click();await sleep(100);ok(!!q(".rp i"),"lector: barra de progreso de lectura");
 w.location.hash="juegos";await sleep(150);ok(d.querySelectorAll(".card.game").length===2,"juegos: 2 tarjetas con icono");
 q("#g2").click();await sleep(100);const cards=d.querySelectorAll(".mem button");ok(cards.length===12&&cards[0].textContent==="?","memoria: 12 cartas boca abajo");cards[0].click();ok(cards[0].dataset.s==="up","memoria: carta se voltea");
 w.location.hash="wiki";await sleep(250);q("#q").value="zzzz";q("#q").dispatchEvent(new w.Event("input",{bubbles:true}));await sleep(80);ok(!!q(".card.empty"),"wiki: estado vacío con mensaje");
 // acceso con servidor ficticio
 dom=mk(async u=>({ok:true,status:200,json:async()=>String(u).includes("health")?{ok:true,ollama:null}:{user:null}}));w=dom.window;d=w.document;q=s=>d.querySelector(s);await sleep(500);
 ok(!!q(".auth .hero .feat")&&d.querySelectorAll(".feat li").length===3&&!!q("form#lf"),"acceso: panel de marca + formulario");
 const pw=q("#pw");ok(pw.type==="password","contraseña oculta por defecto");const tg=pw.nextElementSibling;ok(tg&&tg.textContent==="Mostrar contraseña","botón mostrar contraseña");tg.click();ok(pw.type==="text"&&tg.getAttribute("aria-pressed")==="true"&&tg.textContent==="Ocultar contraseña","mostrar/ocultar funciona y es accesible");
})().catch(e=>{console.log("ERROR",e);process.exit(1)});
