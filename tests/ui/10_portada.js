const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ok=(c,m)=>{console.log((c?"OK   ":"FALLO ")+m);if(!c)process.exitCode=1};
const vc=new VirtualConsole();vc.on('jsdomError',e=>console.log('JSDOM-ERR',e.message));
const mk=(file,fetchImpl)=>new JSDOM(fs.readFileSync(file,'utf8'),{url:"http://x.test/",virtualConsole:vc,runScripts:"dangerously",beforeParse(w){w.fetch=fetchImpl}});
(async()=>{
 for(const [file,exp,label] of [[require('path').join(__dirname,'..','..','index.html'),"frontend/nexora.html","repositorio"],[require('path').join(__dirname,'..','..','dist','landing-publicada.html'),"https://example.test/campus","publicada"]]){
  let dom=mk(file,async()=>{throw 1});await sleep(200);let d=dom.window.document;
  const links=[...d.querySelectorAll(".js-campus")];
  ok(links.length===3&&links.every(a=>a.getAttribute("href")===exp),`${label}: 3 enlaces al campus → ${exp}`);
  ok(!d.getElementById("status").classList.contains("on")&&/Modo demostración/.test(d.getElementById("status").textContent),`${label}: sin servidor indica modo demostración`);
  ok(["inicio","funciones","acceso","tecnologia","estado"].every(id=>d.getElementById(id)),`${label}: secciones del menú existen`);
  ok(d.querySelectorAll("h1").length===1&&d.querySelector("main")&&d.querySelector("footer")&&d.querySelector('a[href="#inicio"].sr'),`${label}: un h1, main, footer y enlace de salto`);
  ok(d.querySelectorAll("a[href^='doc/']").length===(label==="repositorio"?5:0),`${label}: enlaces a la documentación: ${d.querySelectorAll("a[href^='doc/']").length}`);
 }
 const dom=mk(require('path').join(__dirname,'..','..','index.html'),async()=>({ok:true,json:async()=>({ok:true,ollama:null})}));await sleep(300);const d=dom.window.document;
 ok([...d.querySelectorAll(".js-campus")].every(a=>a.getAttribute("href")==="/campus"),"con servidor: los enlaces apuntan a /campus");
 ok(d.getElementById("status").classList.contains("on")&&/Servidor NEXORA activo/.test(d.getElementById("status").textContent),"con servidor: estado «activo»: "+d.getElementById("status").textContent);
})().catch(e=>{console.log("ERROR",e);process.exit(1)});
