{
// Scroll-driven 3D scenes. Each scene is 70 rendered frames, packed as webp in <p|l><scene><a|b>.bin
// (p = phone, l = wide screen, a = every 5th frame, b = the rest). data-scenes picks the scenes to play.
// Tooth models: BodyParts3D, (c) The Database Center for Life Science, CC BY 4.0. Keep the credit in the footer.
const N=70, NEAR=12, END=.97, STEP=5, BG='#132a47', BASE=document.currentScript.src.replace(/[^/]*$/,'');
const $=q=>document.querySelector(q), story=$('.story'), IDS=story.dataset.scenes.split(',').map(Number), S=IDS.length, stage=$('.stage'), cv=$('.stage canvas'), cx=cv.getContext('2d',{alpha:false});
const says=[...document.querySelectorAll('.say')], steps=[...document.querySelectorAll('.parts li')], hint=$('.story-hint'), bar=$('.story-bar i');
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
let side='', W=0, H=0, top0=0, len=1, tops=[], cur=0, pos=0, vel=0, soft=14, scene=0, dir=1, from=null, last=null, fadeAt=0, running=false, prev=0, step=-2;
let HH=0, blobs=[], bits=[], busy=new Set(), gen=0;

// Coarse frames of every scene first. The rest wait for the page to load, and for the visitor to get near the scene.
// Nothing is downloaded until the visitor is within about one screen of the scene.
let close=false, asked=new Set(), ready=document.readyState==='complete'; const thrifty=navigator.connection&&navigator.connection.saveData;
async function get(s,n){
  const g=gen, key=s+n; if(asked.has(key)) return; asked.add(key);
  try{
    const r=await fetch(BASE+side+IDS[s]+n+'.bin'); if(!r.ok) throw Error(r.status);
    const b=await r.arrayBuffer(); if(g!==gen) return;
    const v=new DataView(b), c=v.getUint32(0,true); let p=4+c*8;
    for(let q=0;q<c;q++){ const l=v.getUint32(8+q*8,true); blobs[s*N+v.getUint32(4+q*8,true)]=new Blob([new Uint8Array(b,p,l)],{type:'image/webp'}); p+=l; }
    feed(); go();
  }catch(e){ if(g===gen) setTimeout(()=>asked.delete(key),3000); }
}
async function load(){
  if(!close) return;
  const g=++gen; bits.forEach(b=>b&&b.close()); blobs=[]; bits=[]; busy.clear(); asked.clear();
  await get(0,'a'); for(let s=1;s<S&&g===gen;s++) await get(s,'a');
  if(g===gen) fill();
}
function fill(){ if(close&&ready&&!thrifty) for(const s of [scene,scene+1]) if(s<S&&(s===scene||asked.has(s+'a'))) get(s,'b'); }
addEventListener('load',()=>{ ready=true; fill() });
// Decode only the frames near the current one, off the drawing path
function feed(){
  const c=Math.round(cur), lo=scene*N, hi=lo+N-1, want=[];
  for(let d=0;d<=NEAR;d++) for(const i of d?[c+d*dir,c-d*dir]:[c]) if(i>=lo&&i<=hi) want.push(i);
  for(let i=lo;i<=hi;i+=STEP) want.push(i);
  if(scene<S-1) for(let i=hi+1;i<hi+1+N;i+=STEP) want.push(i);
  if(scene>0) for(let i=lo-1;i>=lo-N;i-=1) if((i%N)%STEP===0) want.push(i);
  const keep=new Set(want);
  for(let i=0;i<bits.length;i++) if(bits[i]&&!keep.has(i)&&!(from&&from.i===i)&&!(last&&last.i===i)){ bits[i].close(); bits[i]=undefined; }
  for(const i of want){ if(busy.size>=4) break; if(bits[i]||busy.has(i)||!blobs[i]) continue;
    const g=gen; busy.add(i);
    createImageBitmap(blobs[i]).then(b=>{ if(g!==gen){b.close();return} bits[i]=b; busy.delete(i); feed(); go() },()=>{ if(g===gen){busy.delete(i);blobs[i]=undefined} }); }
}
function near(c){ const lo=scene*N, hi=lo+N-1, r=Math.round(c);
  for(let d=0;d<N;d++){ if(r-d>=lo&&bits[r-d]) return r-d; if(r+d<=hi&&bits[r+d]) return r+d; } return -1; }
function size(){
  const w=stage.clientWidth, s=matchMedia('(max-width:760px),(max-aspect-ratio:21/20)').matches?'p':'l';
  const d=Math.min(devicePixelRatio||1,(s==='p'?Math.max(600,w):Math.max(1440,w))/w), cw=Math.round(w*d);
  const head=$('.head'); HH=head&&getComputedStyle(head).position==='sticky'?head.offsetHeight:0; story.style.setProperty('--hh',HH+'px');
  top0=story.getBoundingClientRect().top+scrollY-HH; const h=stage.clientHeight, ch=Math.round(h*d); len=Math.max(1,story.offsetHeight-h); tops=says.map(e=>e.offsetTop*d);
  if(cw!==W||ch!==H){ cv.width=W=cw; cv.height=H=ch; }
  if(s!==side){ side=s; from=last=null; load(); }
  go();
}
// Wide screens: model on the left. Phones: model above the text
function draw(i,c,al){
  const m=bits[i]; if(!m||al<=0) return; const s=Math.floor(i/N), id=IDS[s]; let x,y,w,h;
  if(side==='l'){ const f=id<2?0:id>2?1:Math.max(0,(c-s*N)/(N-1)*1.6-.6), k=Math.max(W/m.width,H/m.height)*(1-.2*f);
    w=m.width*k; h=m.height*k; x=-W*.045*f; y=(H-h)*(.5+.5*f); }
  else { const k=Math.max(W/m.width,H/m.height*.9); w=m.width*k; h=m.height*k; x=(W-w)/2; y=Math.min(0,tops[s]*.52-h*.38); }
  cx.globalAlpha=al;
  if(from){ if(y>0) cx.fillRect(0,0,W,y); if(y+h<H) cx.fillRect(0,y+h,W,H-y-h); if(x+w<W) cx.fillRect(x+w,y,W-x-w,h); }
  cx.drawImage(m,x,y,w,h);
}
// Motion follows the scroll with inertia, so separate mouse wheel ticks merge into one movement
function follow(to,dt){
  const e=Math.exp(-soft*dt), d=pos-to, q=(vel+soft*d)*dt;
  vel=(vel-soft*q)*e; pos=to+(d+q)*e;
  if(Math.abs(pos-to)<.0006&&Math.abs(vel)<.004){ pos=to; vel=0; return true }
  return false;
}
function tick(now){
  const p=Math.max(0,Math.min(1,(scrollY-top0)/len)), x=Math.min(p*S,S-.0001), q=Math.floor(x);
  const to=q+(still?END:Math.round(Math.min(1,(x-q)/END)*(N-1))/(N-1)*END), dt=Math.min(.05,(now-prev)/1000||.016); prev=now;
  let done=true; if(still) pos=to; else done=follow(to,dt);
  const s=Math.max(0,Math.min(S-1,Math.floor(pos+1e-6))); dir=vel<0?-1:1;
  if(s!==scene){ from=last; fadeAt=now; scene=s; says.forEach((e,i)=>e.classList.toggle('on',i===s)); stage.classList.toggle('busy',IDS[s]===1); fill(); }
  cur=s*N+Math.max(0,Math.min(1,(pos-s)/END))*(N-1);
  if(Math.abs(cur-Math.round(cur))<.02) cur=Math.round(cur);
  feed();
  const k=from?Math.min(1,(now-fadeAt)/(still?1:320)):1, a=Math.floor(cur), t=cur-a;
  cx.globalAlpha=1; cx.fillStyle=BG; cx.fillRect(0,0,W,H);
  if(k>=1) from=null;
  if(from){ const o=from; from=null; draw(o.i,o.c,1); from=o; }
  if(bits[a]&&(t<.05||bits[a+1])&&a>=s*N){ draw(a,cur,k); if(t>=.05) draw(a+1,cur,k*t); last={i:a,c:cur}; }
  else { const n=near(cur); if(n>=0){ draw(n,cur,k); last={i:n,c:cur}; } }
  const f=(cur-s*N)/(N-1), n=IDS[s]===1?(f<.4?0:f<.64?1:2):-1;
  if(n!==step){ step=n; steps.forEach((e,i)=>e.classList.toggle('on',i===n)); }
  bar.style.transform='scaleX('+p.toFixed(4)+')'; const o=p>.02?0:1; if(hint.o!==o) hint.style.opacity=hint.o=o;
  if(!done||from) requestAnimationFrame(tick); else { running=false; prev=0; }
}
function go(){ if(!running){ running=true; requestAnimationFrame(tick); } }
addEventListener('scroll',go,{passive:true}); addEventListener('wheel',()=>{soft=7.5},{passive:true}); addEventListener('touchstart',()=>{soft=15},{passive:true}); addEventListener('resize',size); document.fonts&&document.fonts.ready.then(size);
stage.classList.toggle('busy',IDS[0]===1);
new IntersectionObserver((e,o)=>{ if(e.some(x=>x.isIntersecting)){ o.disconnect(); close=true; load(); } },{rootMargin:'120% 0px'}).observe(story);
size();
}
