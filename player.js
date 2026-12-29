/* Narrated animated lessons. lessons/NN.js holds {title, steps, voice}. */
'use strict';
window.LESSONS=window.LESSONS||{};
const lightName=s=>(s.startsWith('flashing-')?'জ্বলে-নেভে ':'')+({red:'লাল',yellow:'হলুদ',green:'সবুজ'}[s.replace('flashing-','')]||s);
const COL={blue:'#1d4fb8',red:'#c2362b',green:'#17794a',yellow:'#d99a00',grey:'#66737d',black:'#222'};
function svgEl(html,vb){const d=document.createElement('div');d.className='road';d.innerHTML=`<svg viewBox="${vb}" role="img">${html}</svg>`;return d}
const carShape=(name,color)=>`<g class="car"><g class="body"><rect x="-32" y="-18" width="64" height="36" rx="9" fill="${COL[color]||color||COL.blue}"/><rect x="8" y="-14" width="12" height="28" rx="3" fill="#cfe0f5"/></g><text y="6" text-anchor="middle" font-size="18" font-weight="700" fill="#fff">${esc(name||'')}</text></g>`;
/* move each car along its path, in groups of the same "order" */
function drive(box,jobs){
  const cars=box.querySelectorAll('.car'),paths=box.querySelectorAll('path.route');let t0=null;
  const put=(i,f)=>{const p=paths[i],L=p.getTotalLength(),a=p.getPointAtLength(f*L),b=p.getPointAtLength(Math.min(L,f*L+2)),c=p.getPointAtLength(Math.max(0,f*L-2));
    const ang=Math.atan2(b.y-c.y,b.x-c.x)*180/Math.PI;cars[i].setAttribute('transform',`translate(${a.x} ${a.y})`);cars[i].querySelector('.body').setAttribute('transform',`rotate(${ang})`)};
  const step=ts=>{if(!box.isConnected)return;t0=t0||ts;const t=(ts-t0)/1000;let more=false;jobs.forEach((j,i)=>{const f=Math.max(0,Math.min(1,(t-j.at)/j.dur));put(i,f*j.end);if(f<1)more=true});if(more)requestAnimationFrame(step)};
  requestAnimationFrame(()=>{jobs.forEach((j,i)=>put(i,0));requestAnimationFrame(step)});
}
const ROADS={
  cross(r){
    const S={S:[[340,600],[340,400]],N:[[260,0],[260,200]],E:[[600,260],[400,260]],W:[[0,340],[200,340]]},T={N:[[340,200],[340,0]],S:[[260,400],[260,600]],E:[[400,340],[600,340]],W:[[200,260],[0,260]]};
    let h='<rect width="600" height="600" fill="#dfe8d8"/><rect x="200" width="200" height="600" fill="#59626b"/><rect y="200" width="600" height="200" fill="#59626b"/><g stroke="#fff" stroke-width="4" stroke-dasharray="18 14"><path d="M300 0V200M300 400V600M0 300H200M400 300H600"/></g>';
    const SP={S:[430,450],N:[170,150],E:[450,170],W:[150,430]};
    for(const k in r.sign||{}){const [x,y]=SP[k]||SP.S,v=r.sign[k];h+=v==='stop'?`<path d="M${x-14} ${y-32}h28l18 18v28l-18 18h-28l-18-18v-28z" fill="#c2362b"/><text x="${x}" y="${y+7}" text-anchor="middle" fill="#fff" font-weight="700" font-size="19">STOP</text>`:v==='giveway'?`<path d="M${x-32} ${y-24}H${x+32}L${x} ${y+30}z" fill="#fff" stroke="#c2362b" stroke-width="8"/>`:`<path d="M${x} ${y-30}l30 30-30 30-30-30z" fill="#f4c20d" stroke="#fff" stroke-width="6"/>`}
    const jobs=[];(r.cars||[]).forEach(c=>{const a=S[c.from]||S.S,b=T[c.to]||T.N,vert=c.from==='S'||c.from==='N',evert=c.to==='N'||c.to==='S';
      const ctrl=vert===evert?[(a[1][0]+b[0][0])/2,(a[1][1]+b[0][1])/2]:vert?[a[1][0],b[0][1]]:[b[0][0],a[1][1]];
      h+=`<path class="route" fill="none" d="M${a[0]} L${a[1]} Q${ctrl} ${b[0]} L${b[1]}"/>`;jobs.push({at:.8+((c.order||1)-1)*2.2,dur:2.4,end:c.stops?.28:.93})});
    h+=(r.cars||[]).map(c=>carShape(c.name,c.color)).join('');const d=svgEl(h,'0 0 600 600');drive(d,jobs);return d},
  lanes(r){
    const n=r.lanes||2,W=120,w=n*W,x=i=>40+(i-.5)*W,Y=f=>40+f*520;
    let h=`<rect width="${w+80}" height="600" fill="#dfe8d8"/><rect x="40" width="${w}" height="600" fill="#59626b"/>`;
    for(let i=1;i<n;i++){const solid=r.solid&&i===Math.floor(n/2);h+=`<path d="M${40+i*W} 0V600" stroke="#fff" stroke-width="5" ${solid?'':'stroke-dasharray="26 20"'}/>`}
    if(r.emergency)h+=`<rect x="${40+w}" width="36" height="600" fill="#7b848c"/><path d="M${40+w} 0V600" stroke="#fff" stroke-width="5"/>`;
    const jobs=[];(r.cars||[]).forEach(c=>{const y0=c.y0??.95,y1=c.y1??.1,a=x(c.lane||1),b=x(c.toLane||c.lane||1),v=c.viaLane?x(c.viaLane):null,m=(y0+y1)/2;
      const d=v!==null?`M${a} ${Y(y0)} C${a} ${Y(y0-.15)} ${v} ${Y(y0-.1)} ${v} ${Y(m)} S${b} ${Y(y1+.15)} ${b} ${Y(y1)}`:a===b?`M${a} ${Y(y0)}L${b} ${Y(y1)+(y0===y1?((c.lane||1)<=Math.floor(n/2)?.01:-.01):0)}`:`M${a} ${Y(y0)} C${a} ${Y(m)} ${b} ${Y(m)} ${b} ${Y(y1)}`;
      h+=`<path class="route" fill="none" d="${d}"/>`;jobs.push({at:.8+((c.order||1)-1)*2.2,dur:3,end:1})});
    h+=(r.cars||[]).map(c=>carShape(c.name,c.color)).join('');const d=svgEl(h,`0 0 ${w+80} 600`);
    d.querySelectorAll('.car').forEach((g,i)=>{const c=r.cars[i];if((c.y1??.1)===(c.y0??.95))g.dataset.still=1});drive(d,jobs);
    return d},
  light(r){const L=r.show||['red','yellow','green'];
    return svgEl(L.map((s,i)=>{const on=s.replace('flashing-',''),x=i*170+20;return `<g transform="translate(${x} 10)"><rect width="110" height="280" rx="18" fill="#222"/>${['red','yellow','green'].map((c,k)=>`<circle cx="55" cy="${55+k*85}" r="34" fill="${c===on?{red:'#ff3b30',yellow:'#ffc400',green:'#1fd362'}[c]:'#444'}" ${c===on&&s!==on?'class="blink"':''}/>`).join('')}<text x="55" y="312" text-anchor="middle" font-size="20">${esc(lightName(s))}</text></g>`}).join(''),`0 0 ${L.length*170+20} 340`)},
  bars(r){const m=Math.max(...r.items.map(i=>i.value));
    return svgEl(r.items.map((it,i)=>`<g transform="translate(0 ${i*66+8})"><text x="170" y="32" text-anchor="end" font-size="22">${esc(it.label)}</text><rect class="grow" style="animation-delay:${i*.5}s" x="184" y="8" height="36" rx="5" width="${380*it.value/m}" fill="${COL[it.color]||COL.blue}"/><text x="${194+380*it.value/m}" y="33" font-size="22" font-weight="700">${esc(it.text||it.value)}</text></g>`).join(''),`0 0 700 ${r.items.length*66+12}`)}
};
const pic=id=>{const q=BYID[id];return q&&q[4]?`img/${q[4]}`:''};
function item(o){
  const d=document.createElement('div');d.className='an';
  if(o.t!==undefined){d.className+=' line '+(o.tone||'');d.textContent=o.t}
  else if(o.big!==undefined)d.innerHTML=`<div class="big">${esc(o.big)}</div><div class="soft">${esc(o.sub||'')}</div>`;
  else if(o.signs){d.className+=' signs';d.innerHTML=o.signs.map(s=>`<figure><img src="${pic(s.id)}" alt=""><figcaption>${esc(s.label||'')}</figcaption></figure>`).join('')}
  else if(o.it)d.innerHTML=`<span class="chip"><b>${esc(o.it)}</b> ${esc(o.en)}</span>`;
  else if(o.vs){d.className+=' vs';d.innerHTML=['left','right'].map(k=>{const [t,...l]=o.vs[k];return `<div class="${k}"><h3>${esc(t)}</h3>${l.map(x=>`<p>${esc(x)}</p>`).join('')}</div>`}).join('')}
  else if(o.flow){d.className+=' flow';d.innerHTML=o.flow.map((x,i)=>`<span style="animation-delay:${i*.45}s">${esc(x)}</span>`).join('<b>→</b>')}
  else if(o.road){const f=ROADS[o.road.kind];if(f)d.appendChild(f(o.road))}
  return d;
}
let LP=null;
function stopLesson(){window.clearRoads?.();if(LP){LP.playing=false;clearTimeout(LP.t);LP.au.pause();document.removeEventListener('keydown',LP.key);LP=null}}
function loadLesson(n){return new Promise((ok,no)=>{if(LESSONS[n])return ok(LESSONS[n]);const s=document.createElement('script');s.src=`lessons/${String(n).padStart(2,'0')}.js`;s.onload=()=>LESSONS[n]?ok(LESSONS[n]):no();s.onerror=no;document.head.appendChild(s)})}
async function lesson(n){
  app.innerHTML='<p>পাঠ খুলছে…</p>';let L;try{L=await loadLesson(n)}catch{app.innerHTML=`<h1>এই পাঠটি খোলা গেল না। ইন্টারনেট দেখে আবার চেষ্টা করুন।</h1><a class="btn" href="#lessons">পেছনে</a>`;return}
  if(location.hash!=='#v'+n)return;stopLesson();
  app.innerHTML=`${head(esc(L.title),'#lessons')}<p class="count" id="pos"></p><div class="stage" id="stage"></div><p class="cap" id="cap" aria-live="polite"></p>
  <div class="dock">${bar(0,L.steps.length).replace('<i ','<i id="prog" ')}<div class="row"><button class="go" id="pp">▶ চালান</button></div><div class="row"><button id="back">← আগে</button><button id="re">শুরু থেকে</button><button id="fwd">পরে →</button></div></div><a class="btn" href="#ch${n}">এই অধ্যায়ের প্রশ্ন</a>`;
  const P=LP={i:Math.min(S.at?.[n]||0,L.steps.length-1),playing:false,au:new Audio(),t:0,wait:false},V=L.voice||{};
  const stage=$('#stage');
  function add(s,fresh){(s.show||[]).forEach(o=>{if(o.road)o.road.fresh=!!fresh});if(s.h!==undefined)stage.innerHTML=`<h2>${esc(s.h)}</h2>`;if((s.show||[]).some(o=>o.road))stage.querySelectorAll('.road').forEach(r=>r.parentNode.remove());(s.show||[]).forEach(o=>stage.appendChild(item(o)))}
  function rebuild(i){let a=i;while(a>0&&L.steps[a].h===undefined)a--;stage.innerHTML='';for(let k=a;k<i;k++)add(L.steps[k])}
  function say(key,text,done){clearTimeout(P.t);P.au.onended=null;P.au.pause();if(!P.playing)return;const timer=()=>P.t=setTimeout(done,Math.max(2500,text.split(' ').length*400/(S.rate||1)));
    if(!V[key])return timer();P.au.src=`voice/${V[key]}.mp3`;P.au.playbackRate=S.rate||1;P.au.onended=()=>P.t=setTimeout(done,500);P.au.onerror=timer;P.au.play().catch(()=>{})}
  function show(i){P.i=i;P.wait=false;const s=L.steps[i];(S.at=S.at||{})[n]=i;save();rebuild(i);add(s,true);$('#cap').textContent=s.say;$('#pos').textContent=`ধাপ ${bn(i+1)} / ${bn(L.steps.length)}`;$('#prog').style.width=100*(i+1)/L.steps.length+'%';
    say(String(i),s.say,()=>s.quiz?ask(s):next())}
  function ask(s){const q=BYID[s.quiz];if(!q)return next();P.wait=true;const d=document.createElement('div');d.className='an ask';d.innerHTML=`${qHtml(q)}<div class="vf"><button data-v="1"><b>VERO</b><span>সত্য</span></button><button data-v="0"><b>FALSO</b><span>মিথ্যা</span></button></div><div class="fb"></div>`;stage.appendChild(d);d.scrollIntoView({block:'nearest'});
    d.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{const right=+b.dataset.v===q[3];d.querySelectorAll('[data-v]').forEach(x=>x.disabled=true);grade(q,right);
      d.querySelector('.fb').innerHTML=`<p class="line ${right?'good':'bad'}">${right?'✓ ঠিক':'✗ হয়নি'}: ${VF(q[3])}। ${esc(s.why||'')}</p><button class="btn go" id="cont">চালিয়ে যান</button>`;$('#cont').onclick=()=>{P.playing=true;next()};P.playing=true;say(P.i+'w',s.why||'',()=>{})})}
  function next(){if(P.i<L.steps.length-1)show(P.i+1);else{play(false);(S.lesson=S.lesson||{})[n]=today();S.at[n]=0;save();$('#cap').innerHTML=`✓ পাঠ শেষ। <a class="btn go" href="#ch${n}">এবার এই অধ্যায়ের প্রশ্ন করুন</a>`}}
  function play(p){P.playing=p;$('#pp').textContent=p?'⏸ থামান':'▶ চালান';if(p)show(P.i);else{clearTimeout(P.t);P.au.pause()}}
  $('#pp').onclick=()=>play(!P.playing);$('#fwd').onclick=()=>{P.playing?next():(P.i<L.steps.length-1&&show(P.i+1))};$('#back').onclick=()=>show(Math.max(0,P.i-1));$('#re').onclick=()=>show(0);
    P.key=e=>{if(e.key===' '&&!/BUTTON|SELECT/.test(e.target.tagName)){e.preventDefault();play(!P.playing)}else if(e.key==='ArrowRight')$('#fwd').click();else if(e.key==='ArrowLeft')$('#back').click()};document.addEventListener('keydown',P.key);
  show(P.i);
}
