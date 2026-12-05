const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ok=(c,m)=>{console.log((c?"OK   ":"FALLO ")+m);if(!c)process.exitCode=1};
const base=process.argv[2],vc=new VirtualConsole();vc.on('jsdomError',e=>console.log('JSDOM-ERR',e.message));let jar="";
(async()=>{
 const f=async(u,o={})=>{o.headers={...(o.headers||{}),Cookie:jar};const r=await fetch(new URL(u,base).href,o);const sc=r.headers.get("set-cookie");if(sc)jar=sc.split(";")[0];return r};
 const dom=new JSDOM(await (await fetch(base+"/campus")).text(),{url:base+"/campus",virtualConsole:vc,runScripts:"dangerously",pretendToBeVisual:true,beforeParse(w){w.fetch=f;w.scrollTo=()=>{};w.confirm=()=>true}});await sleep(600);
 const w=dom.window,d=w.document,q=s=>d.querySelector(s),ev=(el,t)=>el.dispatchEvent(new w.Event(t,{cancelable:true,bubbles:true}));
 q("#un").value="profe";q("#pw").value="profe-pass-1";ev(q("#lf"),"submit");await sleep(900);w.location.hash="gestor";await sleep(700);
 const a=[...d.querySelectorAll("a")].find(x=>/Exportar/.test(x.textContent));ok(a&&a.getAttribute("href")==="/api/course/export?id=1"&&a.hasAttribute("download"),"enlace «Exportar (JSON)» del curso: "+(a&&a.getAttribute("href")));
 const txt=await (await f("/api/course/export?id=1")).text();ok(JSON.parse(txt).nexora_course===1,"la exportación es un JSON de NEXORA");
 const pick=async(content,name="curso.json")=>{const inp=q("#gfi");Object.defineProperty(inp,"files",{configurable:true,value:[new w.File([content],name,{type:"application/json"})]});ev(inp,"change");await sleep(900)};
 ok(!!q("#gim")&&q("#gfi").hidden,"botón «Importar curso» y selector de archivo oculto");
 await pick("esto no es json");ok(/no es un JSON válido/.test(q("#ged").textContent)&&q("#ged [role=alert]"),"JSON inválido: aviso visible");
 await pick(JSON.stringify({nexora_course:1,title:"ab",lessons:[],questions:[]}));ok(/Título/.test(q("#ged").textContent),"curso inválido: muestra el error del servidor: "+q("#ged").textContent);
 ok(d.querySelectorAll("#gl [data-g]").length===4,"nada importado tras los errores (4 cursos)");
 await pick(txt);ok(d.querySelectorAll("#gl [data-g]").length===5&&/Borrador/.test(q("main h2").textContent),"importación correcta: 5 cursos y el nuevo en borrador");
 ok(d.querySelectorAll("[data-le]").length===3&&d.querySelectorAll("[data-qe]").length===3,"el curso importado trae 3 lecciones y 3 preguntas");
 q("#gcd").click();await sleep(700);ok(d.querySelectorAll("#gl [data-g]").length===4,"limpieza: curso importado eliminado");
 process.exit(process.exitCode||0)})().catch(e=>{console.log("ERROR",e);process.exit(1)});
