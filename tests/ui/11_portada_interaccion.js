const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ok=(c,m)=>{console.log((c?"OK   ":"FALLO ")+m);if(!c)process.exitCode=1};
const vc=new VirtualConsole();vc.on('jsdomError',e=>console.log('JSDOM-ERR',e.message));
const mk=(io)=>new JSDOM(fs.readFileSync(require('path').join(__dirname,'..','..','index.html'),'utf8'),{url:"http://x.test/",virtualConsole:vc,runScripts:"dangerously",beforeParse(w){w.fetch=async()=>{throw 1};
 Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async t=>{w.__copied=t}}});
 if(io)w.IntersectionObserver=class{constructor(cb){this.cb=cb;w.__io=this;this.els=[]}observe(e){this.els.push(e)}unobserve(){}}}});
(async()=>{
 let dom=mk(true),w=dom.window,d=w.document,q=s=>d.querySelector(s);await sleep(200);
 ok(d.documentElement.classList.contains("js"),"clase js en <html>");
 ok(d.querySelectorAll(".steps .step").length===3&&d.querySelectorAll("details.faq").length===6&&d.querySelectorAll("#comparar tbody tr").length===7,"3 pasos, 6 preguntas frecuentes y tabla comparativa de 7 filas");
 ok(d.querySelectorAll("#comparar thead th[scope=col]").length===3&&d.querySelectorAll("#comparar tbody th[scope=row]").length===7,"tabla con cabeceras de columna y fila (accesible)");
 ok(["como","funciones","acceso","comparar","tecnologia","estado","faq"].every(id=>d.getElementById(id)),"todas las secciones existen");
 const hrefs=[...d.querySelectorAll('nav a[href^="#"], .menu-panel a')].map(a=>a.getAttribute("href").slice(1));ok(hrefs.every(id=>d.getElementById(id)),"todos los enlaces del menú apuntan a una sección existente ("+hrefs.length+")");
 // tema
 const b=q("#theme");ok(/automático/.test(b.getAttribute("aria-label")),"tema inicial automático");
 b.click();ok(d.documentElement.getAttribute("data-theme")==="light"&&/claro/.test(b.getAttribute("aria-label")),"1.º clic: claro");
 b.click();ok(d.documentElement.getAttribute("data-theme")==="dark"&&b.textContent==="☾","2.º clic: oscuro");
 ok(w.localStorage.getItem("nx-landing-theme")==="dark","tema guardado en el navegador");
 b.click();ok(!d.documentElement.hasAttribute("data-theme")&&/automático/.test(b.getAttribute("aria-label")),"3.er clic: vuelve a automático");
 // menú móvil
 const m=q("#menu");m.setAttribute("open","");q(".menu-panel a").dispatchEvent(new w.MouseEvent("click",{bubbles:true}));ok(!m.hasAttribute("open"),"el menú móvil se cierra al elegir una sección");
 // copiar
 q('[data-copy="lanzar.bat"]').click();await sleep(50);ok(w.__copied==="lanzar.bat"&&/Copiado: lanzar\.bat/.test(q("#copied").textContent),"botón copiar: portapapeles y aviso accesible");
 q('[data-copy="./lanzar.sh"]').click();await sleep(50);ok(w.__copied==="./lanzar.sh","copiar comando de Linux/macOS");
 ok(q("#copied").getAttribute("role")==="status","aviso de copiado en región role=status");
 // aparición
 ok(d.querySelectorAll(".reveal").length>15&&d.querySelectorAll(".reveal.in").length===0,"elementos preparados para aparecer: "+d.querySelectorAll(".reveal").length);
 w.__io.cb(w.__io.els.map(e=>({isIntersecting:true,target:e})));ok(d.querySelectorAll(".reveal.in").length===d.querySelectorAll(".reveal").length,"al entrar en pantalla aparecen todos");
 const css=q("style").textContent;ok(/prefers-reduced-motion:reduce\)\{\.js \.reveal\{opacity:1/.test(css),"con «reducir movimiento» no se ocultan elementos");
 // sin IntersectionObserver el contenido queda visible
 dom=mk(false);await sleep(150);ok(dom.window.document.querySelectorAll(".reveal").length===0,"sin IntersectionObserver no se oculta nada");
})().catch(e=>{console.log("ERROR",e);process.exit(1)});
