const $=s=>document.querySelector(s);
const VOCAB=[['reindeer','reindeer'],['santa-claus','Santa Claus'],['elf','elf'],['present','present'],['candy-cane','candy cane'],['snowman','snowman'],['stocking','stocking'],['bell','bell'],['sleigh','sleigh'],['wreath','wreath'],['star','star']].map(([id,w])=>({id,w}));
const MODES={
  bulbs:{n:11,item:'bulb',excl:null,title:'Christmas tree',html:'<div class="tree"></div><div class="trunk"></div><div class="star"></div>'},
  stockings:{n:7,item:'stocking',excl:'stocking',title:'Fireplace',html:'<div class="mantel"></div>'},
  snowmen:{n:3,item:'snowman',excl:'snowman',title:'Snowy field',html:'<div class="hill2"></div><div class="hill"></div>'},
  presents:{n:5,item:'present',excl:'present',title:'Under the tree',html:'<div class="floor"></div><div class="boughs"></div><div class="trunk"></div><div class="skirt"></div>'}
};
const TEAMS=[['Red','--coral-500'],['Blue','--sky-500'],['Green','--leaf-500'],['Yellow','--sun-500'],['Purple','--grape-500'],['Pink','--bubblegum-500']];
const rng=n=>Array.from({length:n},(_,i)=>i+1);
/* Variant pools: how many art variants exist per item type (bulb-1.png, bulb-2.png ...).
   Starts at the number a board needs, then probes images/ and grows to however many consecutive files exist. */
const POOL={};Object.values(MODES).forEach(M=>POOL[M.item]=M.n);
function probe(item,i=1){
  if(i>40)return;
  const im=new Image();
  im.onload=()=>probe(item,i+1);
  im.onerror=()=>{if(i-1>POOL[item])POOL[item]=i-1};
  im.src=`images/${item}-${i}.png`;
}
Object.values(MODES).forEach(M=>probe(M.item));
const LABELS={'none':null,'a-z':[...'abcdefghijklmnopqrstuvwxyz'],'A-Z':[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'],'1-10':rng(10),'1-20':rng(20)};
const S={play:'teams',label:'none',teams:'4',bag:[],lastMode:null,rounds:[],cur:null,scores:null,turn:0};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const ph=n=>'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" rx="24" fill="#B1B5BE"/><text x="100" y="108" font-family="sans-serif" font-size="22" text-anchor="middle" fill="#535865">${n}</text></svg>`);
const img=(n,c='')=>`<img class="${c}" src="images/${n}.png" alt="" draggable="false" onerror="this.onerror=null;this.src=ph('${n}')">`;

function seg(el,opts,key){
  el.innerHTML=opts.map(o=>`<button class="toggle-pill" data-v="${o[0]}">${o[1]}</button>`).join('');
  const sync=()=>el.querySelectorAll('button').forEach(b=>b.classList.toggle('active',String(S[key])===b.dataset.v));
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;sfx('toggle');S[key]=b.dataset.v;sync();if(key==='play')applyPlay()};
  sync();
}
seg($('#segLabel'),[['none','None'],['a-z','a–z'],['A-Z','A–Z'],['1-10','1–10'],['1-20','1–20']],'label');
seg($('#segPlay'),[['class','Whole class'],['teams','Teams']],'play');
const applyPlay=()=>{$('#teamsBlock').style.display=S.play==='teams'?'':'none'};applyPlay();
seg($('#segTeams'),[['2','2'],['3','3'],['4','4'],['5','5'],['6','6']],'teams');

function show(id){
  $('#root').dataset.s=id;
  document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('on',s.id===id));
  if(id!=='game')$('#title').textContent=id==='score'?'Scores':'Christmas Search';
  if(id==='setup')$('#teams').innerHTML='';
}
function renderTeams(bump){
  if(!S.scores){$('#teams').innerHTML='';return}
  const live=$('#root').dataset.s==='game';
  $('#teams').className='topbar-mid teams n'+S.scores.length;
  $('#teams').innerHTML=S.scores.map((s,i)=>`<div class="team${live&&i===S.turn?' on':''}${i===bump?' bump':''}" style="--tc:var(${TEAMS[i][1]})"><span>${TEAMS[i][0]}</span><b>${s}</b></div>`).join('');
}

function newRound(quiet){
  const keys=Object.keys(MODES).filter(k=>k!==S.lastMode);
  const mode=keys[Math.random()*keys.length|0],M=MODES[mode];
  S.lastMode=mode;
  const ok=v=>v.id!==M.excl;
  let t=S.bag.find(ok);
  if(!t){S.bag=S.bag.concat(shuffle(VOCAB));t=S.bag.find(ok)}
  S.bag.splice(S.bag.indexOf(t),1);
  const fill=shuffle(VOCAB.filter(v=>ok(v)&&v!==t)).slice(0,M.n-1);
  const slots=shuffle([t,...fill]).map(v=>v.id);
  const vars=shuffle(rng(POOL[M.item])).slice(0,M.n); /* random art variant per position */
  const pool=LABELS[S.label],labels=pool?shuffle(pool).slice(0,M.n):null;
  S.cur={mode,target:t.id,slots,labels,guesses:[],found:false,pending:null,busy:false};
  $('#title').textContent=M.title;
  const b=$('#board');b.className='board '+mode;
  b.innerHTML=M.html+'<div class="grid">'+slots.map((id,i)=>
    `<button class="slot" data-i="${i}"><div class="flip">
      <div class="face front">${img(M.item+'-'+vars[i])}${labels?`<span class="tag">${labels[i]}</span>`:''}</div>
      <div class="face back">${img(id)}${S.scores?`<span class="mark">+${id===t.id?2:1}</span>`:`<span class="mark cls">${icon('x','no')}${icon('check','yes')}</span>`}</div>
    </div></button>`).join('')+'</div>';
  /* optional background art: images/bg-<mode>.png replaces the CSS scene when it exists */
  const bg=new Image();bg.onload=()=>{if(S.cur&&S.cur.mode===mode)b.classList.add('has-bg')};bg.src=`images/bg-${mode}.png`;
  $('#nextBtn').classList.remove('show');
  $('#mImg').src=`images/${t.id}.png`;
  $('#mImg').onerror=function(){this.onerror=null;this.src=ph(t.id)};
  $('#modal').classList.add('on');
  show('game');renderTeams();
  if(!quiet)setTimeout(()=>sfx('modal'),250);
}

/* Teams: flip an item, then tap its points badge to collect (you must collect before the next flip).
   Whole class: keep flipping until the target; red X for wrong, green check for the target. */
$('#board').addEventListener('click',e=>{
  const s=e.target.closest('.slot'),c=S.cur;
  if(!s||!c||c.busy)return;
  if(e.target.closest('.mark')){if(c.pending&&+s.dataset.i===c.pending.i)collect(s);return}
  if(c.found||s.classList.contains('open'))return;
  if(c.pending){nudge();return}
  const i=+s.dataset.i,id=c.slots[i],pts=id===c.target?2:1,T=!!S.scores;
  s.classList.add('open');sfx('flip');
  c.guesses.push({id,team:T?S.turn:null,pts:0});
  if(T){s.classList.add('pending');c.pending={i,pts,team:S.turn}}
  if(id===c.target){
    c.found=true;s.classList.add('hit');
    S.rounds.push({mode:c.mode,target:c.target,guesses:c.guesses});
    if(!T)$('#nextBtn').classList.add('show');
    setTimeout(()=>{sfx('celebrate');confetti()},300);
  }else if(!T)setTimeout(()=>sfx('wrong'),300);
  renderTeams();
});
function nudge(){
  const m=document.querySelector('.slot.pending .mark');
  if(m){m.classList.remove('nudge');void m.offsetWidth;m.classList.add('nudge')}
}
function collect(s){
  const c=S.cur,p=c.pending,g=c.guesses[c.guesses.length-1];
  c.busy=true;c.pending=null;
  S.scores[p.team]+=p.pts;g.pts=p.pts;sfx('correct');
  const chip=$('#teams').children[p.team];
  fly(s.querySelector('.mark'),chip&&chip.querySelector('b'),p.team,'+'+p.pts,()=>{
    S.turn=(S.turn+1)%S.scores.length;c.busy=false;renderTeams(p.team);
    if(c.found)$('#nextBtn').classList.add('show');
  });
  s.classList.replace('pending','gone');
}
/* the badge flies up to the team's score */
function fly(m,target,team,txt,done){
  const a=m.getBoundingClientRect(),t=(target||m).getBoundingClientRect();
  const f=document.createElement('div');f.className='fly';f.textContent=txt;
  f.style.cssText=`left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px;font-size:${a.width*.42}px;--tc:var(${TEAMS[team][1]})`;
  document.body.appendChild(f);
  const dx=t.left+t.width/2-(a.left+a.width/2),dy=t.top+t.height/2-(a.top+a.height/2);
  f.animate([{transform:'translate(0,0) scale(1)'},{transform:`translate(${dx}px,${dy}px) scale(.45)`}],{duration:550,easing:'cubic-bezier(.4,0,.7,.3)'}).onfinish=()=>{f.remove();done()};
}
$('#goBtn').onclick=()=>{sfx('close');$('#modal').classList.remove('on')};
$('#startBtn').onclick=()=>{sfx('launch');S.bag=shuffle(VOCAB);S.lastMode=null;S.rounds=[];S.scores=S.play==='teams'?Array(+S.teams).fill(0):null;S.turn=0;newRound(true)};
$('#nextBtn').onclick=()=>{const c=S.cur;if(c&&c.busy)return;if(c&&c.pending){nudge();return}sfx('next');newRound()};
$('#stopBtn').onclick=()=>{
  const c=S.cur;if(c&&c.busy)return;
  if(c&&c.pending){nudge();return}
  show('score');renderTeams();
  const T=!!S.scores;let banner='';
  if(T){
    const mx=Math.max(...S.scores),win=S.scores.map((s,i)=>s===mx?TEAMS[i][0]:null).filter(Boolean);
    if(mx>0)banner=`<li class="score-win">${win.length>1?win.join(' & ')+' tie':win[0]+' wins'} with ${mx} point${mx>1?'s':''}</li>`;
  }
  const rows=S.rounds.map((x,i)=>{
    const n=x.guesses.length,pts=x.guesses.reduce((a,g)=>a+g.pts,0);
    const th=x.guesses.map((g,k)=>T?`<span class="tn">${img(g.id,k===n-1?'t':'')}<b class="${g.pts?'':'z'}" style="--tc:var(${TEAMS[g.team][1]})">${g.pts?'+'+g.pts:'0'}</b></span>`:img(g.id,k===n-1?'t':'')).join('');
    const lab=T?`${pts} pts`:`${n} guess${n>1?'es':''}${n===1?' ★':''}`;
    return `<li class="score-row${n===1?' first':''}"><span class="rank">${i+1}</span><div class="th">${th}</div><span>${lab}</span></li>`;
  }).join('');
  $('#rows').innerHTML=banner+(rows||'<li class="score-empty">No rounds finished yet</li>');
  $('#modal').classList.remove('on');
  if(S.rounds.length)sfx('done');else sfx('tap');
};
$('#againBtn').onclick=()=>{sfx('launch');newRound(true)};
$('#setupBtn').onclick=()=>{sfx('tap');show('setup')};
const fsIcon=()=>{$('#fsBtn').innerHTML=icon(document.fullscreenElement||document.webkitFullscreenElement?'arrows-in':'arrows-out')};
fsIcon();document.addEventListener('fullscreenchange',fsIcon);document.addEventListener('webkitfullscreenchange',fsIcon);
$('#fsBtn').onclick=()=>{
  sfx('tap');
  const d=document,el=d.documentElement;
  try{(d.fullscreenElement||d.webkitFullscreenElement)?(d.exitFullscreen||d.webkitExitFullscreen).call(d):(el.requestFullscreen||el.webkitRequestFullscreen).call(el)}catch(e){}
};

/* confetti */
const cv=$('#cf'),cx=cv.getContext('2d');let parts=[],raf=0;
function confetti(){
  const D=devicePixelRatio;cv.width=innerWidth*D;cv.height=innerHeight*D;
  const cols=['#E2685D','#E4B62E','#7CBF57','#4FA3DE','#9B6BC7','#DD6B9C','#4DC2A0'];
  parts=Array.from({length:180},()=>({x:cv.width/2,y:cv.height*.45,vx:(Math.random()-.5)*22*D,vy:(-Math.random()*20-6)*D,s:(6+Math.random()*8)*D,r:Math.random()*6,vr:(Math.random()-.5)*.4,c:cols[Math.random()*cols.length|0],life:1}));
  cancelAnimationFrame(raf);
  (function tick(){
    cx.clearRect(0,0,cv.width,cv.height);
    parts.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.5*D;p.vx*=.99;p.r+=p.vr;p.life-=.007;
      cx.save();cx.globalAlpha=Math.max(p.life,0);cx.translate(p.x,p.y);cx.rotate(p.r);cx.fillStyle=p.c;cx.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);cx.restore()});
    parts=parts.filter(p=>p.life>0&&p.y<cv.height+40);
    if(parts.length)raf=requestAnimationFrame(tick);else cx.clearRect(0,0,cv.width,cv.height);
  })();
}
