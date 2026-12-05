const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ok=(c,m)=>{console.log((c?"OK   ":"FALLO ")+m);if(!c)process.exitCode=1};
const base=process.argv[2];let cookie="",posts=[];
const f=async(u,o={})=>{o.headers={...(o.headers||{}),Cookie:cookie};if(o.body)posts.push([u,o.body]);const r=await fetch(new URL(u,base).href,o);const sc=r.headers.get("set-cookie");if(sc)cookie=sc.split(";")[0];return r};
const vc=new VirtualConsole();vc.on('jsdomError',e=>console.log('JSDOM-ERR',e.message));
(async()=>{
 const dom=new JSDOM(await (await fetch(base+"/campus")).text(),{url:base+"/campus",virtualConsole:vc,runScripts:"dangerously",pretendToBeVisual:true,beforeParse(w){w.fetch=f;w.scrollTo=()=>{}}});
 const w=dom.window,d=w.document,q=s=>d.querySelector(s),ev=(el,t)=>el.dispatchEvent(new w.Event(t,{cancelable:true,bubbles:true}));await sleep(600);
 q("#sw").click();await sleep(50);q("#fn").value="Quiz Test";q("#un").value="quiztest";q("#pw").value="clave-larga-1";ev(q("#lf"),"submit");await sleep(900);
 w.location.hash="academia";await sleep(200);q("[data-c]").click();await sleep(100);
 for(let n=0;n<3;n++){d.querySelector("#qz .opt").click();await sleep(30);d.querySelector("#qz .card .btn").click();await sleep(30)}
 await sleep(700);
 const sub=posts.filter(p=>p[0].includes("/quiz/submit"));ok(sub.length===1,"el campus envía las respuestas a /quiz/submit");
 const body=JSON.parse(sub[0][1]);ok(Array.isArray(body.answers)&&body.answers.length===3&&body.course==="c1"&&!("score" in body),"envía opciones elegidas, no la nota: "+sub[0][1]);
 ok(!posts.some(p=>p[0].includes("/quiz/finish")),"ya no usa /quiz/finish");
 ok(/Resultado: \d\/3/.test(q("#qz").textContent)&&/puntos/.test(q("#qz").textContent),"muestra el resultado con los puntos concedidos por el servidor: "+q("#qz .card p").textContent);
 const st=await (await w.fetch("/api/state")).json();ok(typeof st.pts==="number","estado sincronizado con el servidor: "+st.pts+" pts");
 process.exit(process.exitCode||0)})().catch(e=>{console.log("ERROR",e);process.exit(1)});
