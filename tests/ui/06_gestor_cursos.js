const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ok=(c,m)=>{console.log((c?"OK   ":"FALLO ")+m);if(!c)process.exitCode=1};
const base=process.argv[2],vc=new VirtualConsole();vc.on('jsdomError',e=>console.log('JSDOM-ERR',e.message));
async function open(jar){const html=await (await fetch(base+"/campus")).text();
 const f=async(u,o={})=>{o.headers={...(o.headers||{}),Cookie:jar.c||""};const r=await fetch(new URL(u,base).href,o);const sc=r.headers.get("set-cookie");if(sc)jar.c=sc.split(";")[0];return r};
 const dom=new JSDOM(html,{url:base+"/campus",virtualConsole:vc,runScripts:"dangerously",pretendToBeVisual:true,beforeParse(w){w.fetch=f;w.scrollTo=()=>{};w.confirm=()=>true}});await sleep(600);return dom.window}
const ev=(w,el,t)=>el.dispatchEvent(new w.Event(t,{cancelable:true,bubbles:true}));
const set=(w,id,v)=>{w.document.querySelector("#f_"+id).value=v};
(async()=>{
 const tj={},aj={};let w=await open(tj),d=w.document,q=s=>d.querySelector(s);
 q("#un").value="profe";q("#pw").value="profe-pass-1";ev(w,q("#lf"),"submit");await sleep(900);
 ok([...d.querySelectorAll("nav button")].some(b=>b.textContent==="Gestor de cursos"),"docente ve «Gestor de cursos» en el menú");
 w.location.hash="gestor";await sleep(700);ok(d.querySelectorAll("#gl [data-g]").length===4&&d.querySelectorAll("[data-le]").length===3,"gestor lista los 4 cursos y las 3 lecciones del primero");
 q("#gnew").click();await sleep(50);set(w,"title","Curso UI");set(w,"desc","Creado desde la interfaz");set(w,"emoji","🧪");set(w,"color","#0f766e");set(w,"status","DRAFT");ev(w,q("#gf"),"submit");await sleep(700);
 ok(d.querySelectorAll("#gl [data-g]").length===5&&/Curso UI/.test(q("main h2").textContent)&&/Borrador/.test(q("main h2").textContent),"curso creado y seleccionado, en borrador");
 q("#gln").click();await sleep(50);set(w,"title","Lección UI");set(w,"bullets","uno\ndos\n\ntres");set(w,"example","Un ejemplo");set(w,"takeaway","Recordar");ev(w,q("#gf"),"submit");await sleep(700);
 ok(d.querySelectorAll("[data-le]").length===1,"lección creada");
 q("#gln").click();await sleep(50);set(w,"title","x");ev(w,q("#gf"),"submit");await sleep(500);ok(/Título/.test(q("#ger").textContent),"error de validación visible: "+q("#ger").textContent);q("#gcn").click();
 q("#gqn").click();await sleep(50);set(w,"prompt","¿Funciona el gestor?");set(w,"options","No\nSí\nQuizá");set(w,"answer","2");set(w,"why","Lo comprobamos");ev(w,q("#gf"),"submit");await sleep(700);
 ok(/Sí ✓ \(correcta\)/.test(d.body.textContent),"pregunta creada con la opción correcta marcada");
 // alumno: el borrador no aparece
 w.close();w=await open(aj);d=w.document;q=s=>d.querySelector(s);q("#sw").click();await sleep(50);q("#fn").value="Alumna UI";q("#un").value="alumnaui";q("#pw").value="clave-larga-1";ev(w,q("#lf"),"submit");await sleep(900);
 ok(d.querySelectorAll(".card.course").length===4,"alumnado: el curso en borrador no aparece");
 // el docente lo publica
 const tw=await open(tj);const td=tw.document,tq=s=>td.querySelector(s);tw.location.hash="gestor";await sleep(700);
 [...td.querySelectorAll("#gl [data-g]")].pop().click();await sleep(400);tq("#gce").click();await sleep(50);
 td.querySelector("#f_status").value="PUBLISHED";ev(tw,tq("#gf"),"submit");await sleep(700);ok(/Publicado/.test(tq("main h2").textContent),"docente publica el curso");
 // el alumno lo ve, estudia y hace el cuestionario
 w.close();w=await open(aj);d=w.document;q=s=>d.querySelector(s);
 ok(d.querySelectorAll(".card.course").length===5,"alumnado: ahora ve 5 cursos");
 w.location.hash="academia";await sleep(300);[...d.querySelectorAll("[data-c]")].pop().click();await sleep(150);
 ok(/Curso UI/.test(q("h1").textContent),"curso nuevo: título visible: "+q("h1").textContent);{const i=q("main").textContent.indexOf("Temario completo");ok(i<0,"sin bloque de temario inexistente"+(i>=0?" · aparece en: «"+q("main").textContent.slice(Math.max(0,i-40),i+60).replace(/\s+/g," ")+"»":""))}
 q("[data-l]").click();await sleep(700);ok(q("[data-l]").disabled,"lección completada (guardada en servidor)");
 const st=await (await w.fetch("/api/state")).json();ok(Object.keys(st.done).some(k=>/^L\d+$/.test(k)&&k!=="L1")&&st.pts>=10,"progreso con clave por identificador: "+Object.keys(st.done));
 d.querySelectorAll("#qz .opt")[1].click();await sleep(50);d.querySelector("#qz .card .btn").click();await sleep(700);
 ok(/Resultado: 1\/1/.test(q("#qz").textContent)&&/\+5 puntos/.test(q("#qz").textContent),"cuestionario corregido por el servidor: "+q("#qz .card h3").textContent+" "+q("#qz .card p").textContent);
 // limpieza: el docente elimina el curso
 const tw2=await open(tj);const d2=tw2.document;tw2.location.hash="gestor";await sleep(700);[...d2.querySelectorAll("#gl [data-g]")].pop().click();await sleep(400);d2.querySelector("#gcd").click();await sleep(700);
 ok(d2.querySelectorAll("#gl [data-g]").length===4,"docente elimina el curso (vuelven 4)");
 const st2=await (await w.fetch("/api/state")).json();ok(!Object.keys(st2.done).some(k=>k!=="L1"&&/^L\d+$/.test(k)),"al eliminar el curso desaparece la finalización del alumno");
 process.exit(process.exitCode||0)})().catch(e=>{console.log("ERROR",e);process.exit(1)});
