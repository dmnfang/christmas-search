/* SFX: Cardbox v3 pack, played through Web Audio for low tap latency */
const SFX_FILES={toggle:'Toggle',launch:'Launch',modal:'Modal_open',close:'Close',tap:'Tap',flip:'Flip_-_Card_flip',wrong:'Wrong',correct:'Correct',celebrate:'Celebration',next:'Next_card',done:'All_done'};
let ac=null;const bufs={};
const actx=()=>ac||(ac=new (window.AudioContext||window.webkitAudioContext)());
async function loadSfx(k){
  const p=`sfx/${SFX_FILES[k]}.mp3`;let ab;
  if(window.SFX_DATA&&SFX_DATA[p]){const s=atob(SFX_DATA[p]),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);ab=u.buffer}
  else ab=await (await fetch(p)).arrayBuffer();
  bufs[k]=await new Promise((ok,no)=>actx().decodeAudioData(ab,ok,no));
}
function sfx(k){
  try{
    const a=actx();if(a.state==='suspended')a.resume();
    if(!bufs[k])return;
    const s=a.createBufferSource();s.buffer=bufs[k];s.connect(a.destination);s.start();
  }catch(e){}
}
try{Object.keys(SFX_FILES).forEach(k=>loadSfx(k).catch(()=>{}))}catch(e){}
addEventListener('pointerdown',()=>{try{actx().resume()}catch(e){}},{once:true});
