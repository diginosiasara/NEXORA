const {JSDOM,VirtualConsole}=require('jsdom');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ok=(c,m)=>{console.log((c?"OK   ":"FALLO ")+m);if(!c)process.exitCode=1};
const base=process.argv[2],vc=new VirtualConsole();vc.on('jsdomError',e=>console.log('JSDOM-ERR',e.message));
async function open(jar){const html=await (await fetch(base+"/campus")).text();
 const f=async(u,o={})=>{o.headers={...(o.headers||{}),Cookie:jar.c||""};const r=await fetch(new URL(u,base).href,o);const sc=r.headers.get("set-cookie");if(sc)jar.c=sc.split(";")[0];return r};
 const dom=new JSDOM(html,{url:base+"/campus",virtualConsole:vc,runScripts:"dangerously",pretendToBeVisual:true,beforeParse(w){w.fetch=f;w.scrollTo=()=>{};w.confirm=()=>true}});await sleep(700);return dom.window}
const ev=(w,el,t)=>el.dispatchEvent(new w.Event(t,{cancelable:true,bubbles:true}));const set=(w,id,v)=>{w.document.querySelector("#f_"+id).value=v};
(async()=>{
 const tj={},aj={};let w=await open(tj),d=w.document,q=s=>d.querySelector(s);
 q("#un").value="profe";q("#pw").value="profe-pass-1";ev(w,q("#lf"),"submit");await sleep(900);w.location.hash="gestor";await sleep(800);
 ok(d.querySelectorAll("[data-se]").length===23&&/Temario: texto de las unidades \(23\)/.test(d.body.textContent),"el gestor lista las 23 secciones del curso 1");
 const primera=d.querySelector("[data-se]").closest("article").textContent;ok(/Introducción/.test(primera)&&/caracteres/.test(primera),"cada sección muestra título y tamaño: "+primera.slice(0,50).replace(/\s+/g," "));
 d.querySelector("[data-se]").click();await sleep(80);ok(d.querySelector("#f_content").rows===14&&/Introducción/.test(d.querySelector("#f_title").value),"editor precargado con el texto actual");
 set(w,"title","Introducción (editada)");set(w,"content","Texto nuevo del temario con la palabra aaabbbunica.\n\n- una viñeta\n\nSegundo párrafo con más contenido para que se indexe correctamente.");ev(w,q("#gf"),"submit");await sleep(900);
 ok(/Introducción \(editada\)/.test(d.querySelector("[data-se]").closest("article").textContent),"sección guardada y visible en el gestor");
 d.querySelector("[data-se]").click();await sleep(60);set(w,"title","x");ev(w,q("#gf"),"submit");await sleep(500);ok(/Título/.test(q("#ger").textContent),"validación visible: "+q("#ger").textContent);q("#gcn").click();
 d.querySelectorAll("[data-sd]")[0].click();await sleep(800);ok(/Introducción \(editada\)/.test(d.querySelectorAll("[data-se]")[1].closest("article").textContent),"bajar la sección la mueve a la posición 2");
 d.querySelectorAll("[data-su]")[1].click();await sleep(800);ok(/Introducción \(editada\)/.test(d.querySelectorAll("[data-se]")[0].closest("article").textContent),"subirla la devuelve a la posición 1");
 // alumnado: lee el texto nuevo
 const sw=await open(aj);const sd=sw.document,sq=s=>sd.querySelector(s);sq("#sw").click();await sleep(50);sq("#fn").value="Lectora Nueva";sq("#un").value="lectora";sq("#pw").value="clave-larga-1";ev(sw,sq("#lf"),"submit");await sleep(900);
 sw.location.hash="academia";await sleep(300);sd.querySelector("[data-c]").click();await sleep(200);
 ok(/Introducción \(editada\)/.test(sd.querySelector("[data-s]").textContent),"el alumnado ve el título editado en el índice del temario");
 sd.querySelector("[data-s]").click();await sleep(300);
 ok(/Introducción \(editada\)/.test(sq("h1").textContent)&&/aaabbbunica/.test(sq("article").textContent)&&sd.querySelectorAll("article li").length===1,"el lector muestra el texto nuevo, con su viñeta");
 ok(/Unidad 1 · sección 1 de 23/.test(sq("main .chip").textContent),"cabecera de lectura: "+sq("main .chip").textContent);
 const st=await (await sw.fetch("/api/state")).json();ok(Object.keys(st.read).length===1&&/^S\d+$/.test(Object.keys(st.read)[0]),"la lectura se guarda con clave por identificador de sección: "+Object.keys(st.read));
 sw.location.hash="tutor";await sleep(250);sq("#in").value="aaabbbunica";sq("#send").click();await sleep(900);
 const resp=[...sd.querySelectorAll(".msg.a")].pop().textContent;ok(/Unidad 1 · Introducción \(editada\)/.test(resp),"el tutor cita la sección recién editada: "+resp.slice(-70).replace(/\s+/g," "));
 process.exit(process.exitCode||0)})().catch(e=>{console.log("ERROR",e);process.exit(1)});
