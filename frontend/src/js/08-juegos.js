const sh=a=>[...a].sort(()=>Math.random()-.5);
function juegos(m){
 m.innerHTML=`<h1>Juegos</h1><div class="grid"><article class="card game" style="--k:#F59E0B"><span class="badge" aria-hidden="true">⚡</span><h3>Quiz relámpago</h3><p>Preguntas rápidas de todo el temario.</p><button class="btn" id="g1">Jugar</button></article><article class="card game" style="--k:#7C3AED"><span class="badge" aria-hidden="true">🧠</span><h3>Memoria</h3><p>Une cada término con su definición.</p><button class="btn" id="g2">Jugar</button></article></div><div id="game" style="margin-top:1rem"></div>`;
 $("#g1").onclick=()=>{quiz($("#game"),sh(D.lightningPool).slice(0,6).map(x=>({q:x.q,o:x.options,a:x.answer,w:""})),3)};
 $("#g2").onclick=()=>memory($("#game"));}
function memory(el){const cards=sh(D.memoryPairs.slice(0,6).flatMap((p,i)=>[{id:i,t:p.term},{id:i,t:p.def}]));let sel=null,ok=0,moves=0;
 el.innerHTML=`<p aria-live="polite" id="mi">Movimientos: 0</p><div class="mem">${cards.map((c,i)=>`<button data-i="${i}" aria-label="Carta ${i+1}">?</button>`).join("")}</div>`;
 const bs=[...el.querySelectorAll(".mem button")];
 bs.forEach(b=>b.onclick=()=>{const i=+b.dataset.i;if(b.dataset.s)return;b.dataset.s="up";b.textContent=cards[i].t;
  if(sel===null){sel=i;return}moves++;$("#mi").textContent="Movimientos: "+moves;const a=sel;sel=null;
  if(cards[a].id===cards[i].id){bs[a].dataset.s=b.dataset.s="done";if(++ok===cards.length){S.pts+=20;save();if(API&&ME)api("/points",{points:20,reason:"GAME"}).then(sync);$("#mi").textContent=`¡Completado en ${moves} movimientos! +20 puntos`}}
  else setTimeout(()=>{[bs[a],b].forEach(x=>{delete x.dataset.s;x.textContent="?"})},800)})}
