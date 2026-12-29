'use strict';
/* Bangla + Italian, phone only, one thing per screen. */
const $=s=>document.querySelector(s), app=$('#app'), KEY='patente-bn-v1';
let S=Object.assign({q:{},w:{},sims:[],at:{},lesson:{},hideBn:false},JSON.parse(localStorage.getItem(KEY)||'{}'));
const save=()=>localStorage.setItem(KEY,JSON.stringify(S));
const today=()=>new Date().toLocaleDateString('en-CA');
const bn=n=>String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
const BYID=Object.fromEntries(Q.map(q=>[q[0],q])), byCh=n=>Q.filter(q=>q[1]===n);
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const CHBN=['রাস্তা, যানবাহন ও চালকের দায়িত্ব','বিপদের সাইন','নিষেধের সাইন','বাধ্যতামূলক সাইন','অগ্রাধিকারের সাইন','রাস্তার ওপর আঁকা দাগ','ট্রাফিক বাতি ও ট্রাফিক পুলিশ','দিক ও তথ্যের সাইন','রাস্তার কাজের অস্থায়ী সাইন','সাইনের নিচের বাড়তি প্লেট','গতি ও রেল ক্রসিং','নিরাপদ দূরত্ব','রাস্তায় অবস্থান ও গাড়ি ঘোরানো','মোড়ে কে আগে যাবে','ওভারটেক','থামা ও পার্কিং','গাড়ি নষ্ট হওয়া ও হাইওয়ে','লাইট, হর্ন ও ড্যাশবোর্ডের চিহ্ন','সিটবেল্ট, শিশুর সিট ও হেলমেট','লাইসেন্স, কাগজপত্র ও জরিমানা','দুর্ঘটনা ও আচরণ','মদ, মাদক ও প্রাথমিক চিকিৎসা','দায় ও বীমা','তেল খরচ ও পরিবেশ','গাড়ির যন্ত্রাংশ ও ব্রেক'];
const chPic=n=>{const q=Q.find(x=>x[1]===n&&x[4]);return q?`<img class="thumb" src="img/${q[4]}" alt="" loading="lazy">`:`<span class="thumb none">${bn(n)}</span>`};
const bar=(a,b)=>`<div class="bar"><i style="width:${b?100*a/b:0}%"></i></div>`;
const VF=v=>v?'<span lang="it">VERO</span> (সত্য)':'<span lang="it">FALSO</span> (মিথ্যা)';
const head=(title,back='#home')=>`<header class="top"><a class="back" href="${back}">← পেছনে</a><h1>${title}</h1></header>`;
const meaning=q=>BN[q[0]]?`<p class="mean">${esc(BN[q[0]])}</p>`:'';
const qHtml=(q,withBn=true)=>`${q[4]?`<img class="pic" src="img/${q[4]}" alt="">`:''}<p class="stm" lang="it">${esc(q[2])}</p>${withBn?meaning(q):''}`;
function speak(t){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='it-IT';u.rate=.85;speechSynthesis.speak(u)}
/* a miss stays in "my mistakes" until it is answered right twice in a row */
function grade(q,right){
  const x=S.q[q[0]]||{w:0,ok:0};
  if(right)x.ok++;else{x.w++;x.ok=0}
  S.q[q[0]]=x;save();
}
const wrongList=()=>Q.filter(q=>S.q[q[0]]?.w&&S.q[q[0]].ok<2);
let sess=null;
/* ---------- practice ---------- */
function practise(list,title,back){
  if(!list.length){app.innerHTML=head(title,back)+'<div class="card center"><h2>এখানে আর কিছু বাকি নেই</h2></div><a class="btn go" href="#home">শুরুতে ফিরুন</a>';return}
  sess={list,i:0,right:0,title,back};ask();
}
function ask(){
  const s=sess,q=s.list[s.i];
  app.innerHTML=head(s.title,s.back)+`<p class="count">প্রশ্ন ${bn(s.i+1)} / ${bn(s.list.length)}</p>${bar(s.i,s.list.length)}
  <div class="card">${qHtml(q,!S.hideBn)}<div id="bnx"></div>
  <div class="row"><button id="say">🔊 শুনুন</button><button id="tg">${S.hideBn?'বাংলায় অর্থ':'বাংলা লুকান'}</button></div></div>
  <div class="vf"><button data-a="1"><b lang="it">VERO</b><span>সত্য</span></button><button data-a="0"><b lang="it">FALSO</b><span>মিথ্যা</span></button></div><div id="fb" aria-live="polite"></div>`;
  $('#say').onclick=()=>speak(q[2]);
  $('#tg').onclick=()=>{if(S.hideBn&&!$('#bnx').innerHTML){$('#bnx').innerHTML=meaning(q);return}S.hideBn=!S.hideBn;save();ask()};
  app.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{
    const right=+b.dataset.a===q[3];grade(q,right);if(right)s.right++;
    app.querySelectorAll('[data-a]').forEach(x=>x.disabled=true);b.classList.add(right?'was-right':'was-wrong');
    if(!$('.card .mean'))$('#bnx').innerHTML=meaning(q);
    $('#fb').innerHTML=`<div class="result ${right?'ok':'no'}"><h2>${right?'✓ ঠিক হয়েছে':'✗ হয়নি'}</h2><p>সঠিক উত্তর: ${VF(q[3])}</p></div><button class="btn go" id="nx">পরের প্রশ্ন →</button>`;
    $('#nx').onclick=()=>{s.i++;if(s.i<s.list.length){ask();scrollTo(0,0)}else done()};
    $('#nx').scrollIntoView({block:'nearest'});
  });
}
function done(){
  const s=sess;sess=null;
  app.innerHTML=head(s.title,s.back)+`<div class="card center"><h2>শেষ!</h2><p class="figure">${bn(s.right)} / ${bn(s.list.length)}</p><p>সঠিক উত্তর</p></div><a class="btn go" href="${s.back}">আরও অনুশীলন করুন</a><a class="btn" href="#home">শুরুতে ফিরুন</a>`;
  if(location.hash===s.back)$('.btn.go').onclick=()=>route();
}
/* ---------- exam: same as the real one, Italian only ---------- */
function exam(){
  const extra=[5,12,13,17,22];let list=[];
  for(let n=1;n<=25;n++)list.push(...shuffle(byCh(n)).slice(0,extra.includes(n)?2:1));
  sess={exam:true,list:shuffle(list),i:0,ans:[],end:Date.now()+20*6e4};
  sess.tick=setInterval(()=>{if(!sess?.exam)return;const c=$('#clock');if(c)c.textContent=left();if(Date.now()>=sess.end)finish()},500);
  examAsk();
}
const left=()=>{const t=Math.max(0,(sess.end-Date.now())/1000|0);return bn(`${t/60|0}:${String(t%60).padStart(2,'0')}`)};
function examAsk(){
  const s=sess,q=s.list[s.i],missing=s.list.filter((x,i)=>s.ans[i]===undefined).length;
  app.innerHTML=`<header class="top"><a class="back" href="#home" id="quit">✕ বন্ধ</a><h1>প্রশ্ন ${bn(s.i+1)} / ${bn(30)}</h1><span id="clock">${left()}</span></header>
  <div class="card">${qHtml(q,false)}<div class="row"><button id="say">🔊 শুনুন</button></div></div>
  <div class="vf"><button data-a="1" aria-pressed="${s.ans[s.i]===1}"><b lang="it">VERO</b><span>সত্য</span></button><button data-a="0" aria-pressed="${s.ans[s.i]===0}"><b lang="it">FALSO</b><span>মিথ্যা</span></button></div>
  <div class="row"><button id="pv" ${s.i?'':'disabled'}>← আগেরটা</button><button id="nx" ${s.i<29?'':'disabled'}>পরেরটা →</button></div>
  <div class="grid">${s.list.map((x,i)=>`<button data-go="${i}" class="${s.ans[i]===undefined?'':'done'}" ${i===s.i?'aria-current="step"':''}>${bn(i+1)}</button>`).join('')}</div>
  <button class="btn go" id="hand">পরীক্ষা জমা দিন</button>`;
  const go=i=>{s.i=i;examAsk()};
  $('#say').onclick=()=>speak(q[2]);
  app.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{s.ans[s.i]=+b.dataset.a;go(Math.min(29,s.i+1))});
  app.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(+b.dataset.go));
  $('#pv').onclick=()=>go(s.i-1);$('#nx').onclick=()=>go(s.i+1);
  $('#quit').onclick=e=>{const b=e.currentTarget;if(!b.dataset.sure){e.preventDefault();b.dataset.sure=1;b.textContent='আবার চাপলে বন্ধ হবে'}};
  $('#hand').onclick=e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent=missing?`${bn(missing)}টি বাকি আছে। আবার চাপুন`:'জমা দিতে আবার চাপুন'}else finish()};
}
function finish(){
  const s=sess;clearInterval(s.tick);sess=null;
  const wrong=s.list.filter((q,i)=>s.ans[i]!==q[3]);s.list.forEach((q,i)=>grade(q,s.ans[i]===q[3]));
  S.sims.push({d:today(),e:wrong.length});save();
  const pass=wrong.length<=3;
  app.innerHTML=head('ফলাফল')+`<div class="result ${pass?'ok':'no'}"><h2>${pass?'✓ পাস করেছেন':'✗ পাস হয়নি'}</h2><p>ভুল: ${bn(wrong.length)}টি (সর্বোচ্চ ৩টি ভুল চলবে)</p></div><a class="btn go" href="#home">শুরুতে ফিরুন</a>${wrong.map(q=>`<div class="card">${qHtml(q)}<p class="ans">সঠিক উত্তর: ${VF(q[3])}</p></div>`).join('')}`;
  scrollTo(0,0);
}
/* ---------- words ---------- */
function words(){
  const list=[...W.filter(w=>S.w[w[0]]===0),...W.filter(w=>S.w[w[0]]===undefined),...W.filter(w=>S.w[w[0]]===1)].slice(0,20);let i=0;
  const show=()=>{const w=list[i];
    if(!w){app.innerHTML=head('ইতালিয়ান শব্দ')+'<div class="card center"><h2>শেষ!</h2></div><button class="btn go" id="more">আরও শব্দ</button><a class="btn" href="#home">শুরুতে ফিরুন</a>';$('#more').onclick=words;return}
    app.innerHTML=head('ইতালিয়ান শব্দ')+`<p class="count">শব্দ ${bn(i+1)} / ${bn(list.length)}</p>${bar(i,list.length)}<div class="card center"><p class="word" lang="it">${esc(w[0])}</p><p class="meaning" id="m" hidden>${esc(WB[w[0]]||'')}</p><div class="row"><button id="say">🔊 শুনুন</button></div></div><button class="btn go" id="sh">অর্থ দেখুন</button><div class="row" id="yn" hidden><button id="no">পারিনি</button><button class="go" id="yes">পেরেছি</button></div>`;
    $('#say').onclick=()=>speak(w[0]);
    $('#sh').onclick=()=>{$('#m').hidden=$('#yn').hidden=false;$('#sh').hidden=true};
    const mark=v=>{S.w[w[0]]=v;save();i++;show()};
    $('#yes').onclick=()=>mark(1);$('#no').onclick=()=>mark(0)};
  show();
}
/* ---------- pages ---------- */
const tile=(href,icon,title,sub)=>`<a class="tile" href="${href}"><span class="ic">${icon}</span><span><b>${title}</b><small>${sub}</small></span></a>`;
const vids=n=>V.filter(v=>v[0]===n);
const PAGES={
  home(){
    const seen=Object.keys(S.q).length,w=wrongList().length;
    app.innerHTML=`<header class="hello"><h1>ড্রাইভিং লাইসেন্স পরীক্ষা</h1><p>ইতালিয়ান প্রশ্ন, বাংলায় শেখা</p></header>
    ${tile('#lessons','▶️','ভিডিও পাঠ','বাংলায় শুনে ও দেখে শিখুন')}${tile('#practise','✏️','প্রশ্ন অনুশীলন','অধ্যায় ধরে ধরে')}${tile('#exam','📝','পরীক্ষা দিন','৩০টি প্রশ্ন, ২০ মিনিট')}${tile('#mistakes','❗','আমার ভুল',w?`${bn(w)}টি প্রশ্ন`:'এখনো কিছু নেই')}${tile('#words','🔤','ইতালিয়ান শব্দ','জরুরি শব্দ ও অর্থ')}
    <p class="hint center">দেখা হয়েছে ${bn(seen)} / ${bn(Q.length)} প্রশ্ন</p>${bar(seen,Q.length)}
    <a class="hint center block" href="#help">কীভাবে ব্যবহার করবেন</a>`;
  },
  lessons(){app.innerHTML=head('ভিডিও পাঠ')+CHBN.map((t,i)=>{const n=i+1;return tile('#v'+n,chPic(n),`${bn(n)}. ${t}`,S.lesson[n]?'✓ দেখা হয়েছে':S.at[n]?'বাকিটা দেখুন':'দেখুন')}).join('')},
  practise(){app.innerHTML=head('অধ্যায় বেছে নিন')+CHBN.map((t,i)=>{const n=i+1,all=byCh(n),seen=all.filter(q=>S.q[q[0]]).length;return tile('#ch'+n,chPic(n),`${bn(n)}. ${t}`,`${bn(seen)} / ${bn(all.length)} প্রশ্ন${bar(seen,all.length)}`)}).join('')},
  exam(){
    app.innerHTML=head('পরীক্ষা')+`<div class="card"><p>আসল পরীক্ষার মতো:</p><ul><li>৩০টি প্রশ্ন, ২০ মিনিট</li><li>সর্বোচ্চ ৩টি ভুল চলবে</li><li>প্রশ্ন শুধু ইতালিয়ানে</li></ul></div><button class="btn go" id="s">পরীক্ষা শুরু করুন</button>${S.sims.slice(-10).reverse().map(x=>`<p class="hint">${x.e<=3?'✓ পাস':'✗ পাস হয়নি'} · ভুল ${bn(x.e)}টি</p>`).join('')}`;
    $('#s').onclick=exam;
  },
  mistakes(){
    const m=wrongList().sort((a,b)=>S.q[b[0]].w-S.q[a[0]].w);
    app.innerHTML=head('আমার ভুল')+(m.length?`<div class="card center"><p class="figure">${bn(m.length)}</p><p>টি প্রশ্নে ভুল হয়েছিল। পরপর দুইবার ঠিক হলে তালিকা থেকে চলে যাবে।</p></div><button class="btn go" id="r">ভুলগুলো অনুশীলন করুন</button>`:'<div class="card center"><h2>কোনো ভুল জমা নেই</h2></div>');
    if(m.length)$('#r').onclick=()=>practise(m.slice(0,20),'আমার ভুল','#mistakes');
  },
  words(){words()},
  help(){app.innerHTML=head('কীভাবে ব্যবহার করবেন')+`<div class="card"><ol><li>আগে একটি অধ্যায়ের <b>ভিডিও পাঠ</b> দেখুন।</li><li>তারপর সেই অধ্যায়ের <b>প্রশ্ন অনুশীলন</b> করুন।</li><li>প্রতিদিন <b>আমার ভুল</b> আর কিছু <b>শব্দ</b> দেখুন।</li><li>সব অধ্যায় শেষ হলে <b>পরীক্ষা দিন</b>।</li></ol></div><div class="card"><h2>ফোনের স্ক্রিনে অ্যাপ রাখুন</h2><p>অ্যান্ড্রয়েড: ওপরের ⋮ চিহ্ন চাপুন, তারপর "Add to Home screen"।</p><p>আইফোন: নিচের শেয়ার চিহ্ন চাপুন, তারপর "Add to Home Screen"।</p></div><p class="hint">প্রশ্ন ও উত্তর ইতালির মন্ত্রণালয়ের তালিকা থেকে (সেপ্টেম্বর ২০২৬)। বাংলা অনুবাদ আর পাঠ কৃত্রিম বুদ্ধিমত্তা (AI) দিয়ে তৈরি, কোনো ড্রাইভিং শিক্ষক যাচাই করেননি। সন্দেহ হলে ইতালিয়ান লেখাটাই ঠিক।</p>`}
};
function chapter(n){
  const all=byCh(n),fresh=all.filter(q=>!S.q[q[0]]),bad=all.filter(q=>S.q[q[0]]?.w&&S.q[q[0]].ok<2),v=vids(n);
  app.innerHTML=head(`${bn(n)}. ${CHBN[n-1]}`,'#practise')+`<p class="hint" lang="it">${esc(CH[n-1])}</p>
  <button class="btn go" id="next">${fresh.length?'নতুন প্রশ্ন':'আবার অনুশীলন'}</button>
  <button class="btn" id="bad" ${bad.length?'':'disabled'}>এই অধ্যায়ের ভুল (${bn(bad.length)})</button>
  <a class="btn" href="#v${n}">▶️ পাঠ দেখুন</a>
  ${v.length?`<details><summary>ইউটিউবে আরও বাংলা ভিডিও (${bn(v.length)})</summary>${v.map((x,i)=>`<a class="btn" href="${x[4]}" target="_blank" rel="noopener">ভিডিও ${bn(i+1)} · ${bn(x[2])} মিনিট${x[1]==='quiz'?' · প্রশ্নোত্তর':''}</a>`).join('')}</details>`:''}`;
  $('#next').onclick=()=>practise((fresh.length?fresh:shuffle(all)).slice(0,20),`অধ্যায় ${bn(n)}`,'#ch'+n);
  $('#bad').onclick=()=>practise(shuffle(bad).slice(0,20),`অধ্যায় ${bn(n)}`,'#ch'+n);
}
function route(){
  const h=location.hash.slice(1)||'home';speechSynthesis.cancel();stopLesson();
  if(sess?.tick)clearInterval(sess.tick);sess=null;
  if(/^v\d+$/.test(h))lesson(+h.slice(1));else if(/^ch\d+$/.test(h))chapter(+h.slice(2));else (PAGES[h]||PAGES.home)();
  scrollTo(0,0);
}
addEventListener('hashchange',route);
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
route();
