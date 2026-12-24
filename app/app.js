{
const $=i=>document.getElementById(i),KEY='accent-coach-v1',L=LESSONS;
const items=l=>[...(WORDS[l]?.list||[]).map(([w,r])=>({word:w,type:WORDS[l].type,raw:`{${w[0].toUpperCase()+w.slice(1)}|${r}}`,id:'w-'+w})),...L[l][3].map((raw,s)=>({raw,id:`s-${l}-${s}`}))];
items.total=L.reduce((n,_,i)=>n+items(i).length,0)+4;
let S={l:0,s:0,done:{},day:'',n:0,voice:'isabella'};
try{S={...S,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{}
if(!L[S.l]||!items(S.l)[S.s]){S.l=0;S.s=0}if(!VOICES[S.voice])S.voice='isabella';
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const it=()=>items(S.l)[S.s],say=t=>$('msg').textContent=t;
let player=null,mineUrl=null,mineA=null,rec=null,ctx=null,turn=0;
const cache=new Map();

function mouth({w,h,r=0,t=0}){
  const cx=160,cy=100,W=w*1.45,H=h*1.05,lip=r?24:17,ow=W+lip*1.35,oh=H*.62+lip,iy=H*.62;
  $('mouth').innerHTML=`<defs><clipPath id="in"><ellipse cx="${cx}" cy="${cy}" rx="${W}" ry="${iy}"/></clipPath></defs>
<path d="M${cx-ow} ${cy}Q${cx-ow*.5} ${cy-oh*1.25} ${cx-14} ${cy-oh}Q${cx} ${cy-oh+9} ${cx+14} ${cy-oh}Q${cx+ow*.5} ${cy-oh*1.25} ${cx+ow} ${cy}Q${cx+ow*.55} ${cy+oh*1.35} ${cx} ${cy+oh*1.12}Q${cx-ow*.55} ${cy+oh*1.35} ${cx-ow} ${cy}Z" fill="#d6203f"/>
<path d="M${cx-ow*.45} ${cy+oh*.98}Q${cx} ${cy+oh*1.12} ${cx+ow*.45} ${cy+oh*.98}" fill="none" stroke="#ff8fa1" stroke-width="5" stroke-linecap="round"/>
<ellipse cx="${cx}" cy="${cy}" rx="${W}" ry="${iy}" fill="#35091f"/>
<g clip-path="url(#in)"><rect x="${cx-W}" y="${cy-iy}" width="${W*2}" height="${Math.max(8,iy*(r?.28:.45))}" fill="#fff"/>
${t==2?`<rect x="${cx-W}" y="${cy+iy*.62}" width="${W*2}" height="${iy}" fill="#fff"/>`:''}
<ellipse cx="${cx}" cy="${cy+(t==0?iy*1.05:t==1?iy*.3:iy*.25)}" rx="${W*(t?.5:.72)}" ry="${iy*(t?.62:.6)}" fill="#ff8fa1"/></g>`;
}

function draw(){
  const [name,tip,m]=L[S.l],all=items(S.l),x=it();
  $('name').textContent=name;$('tip').textContent=tip;mouth(m);
  $('line').replaceChildren(...x.raw.match(/\{[^}]+\}\S*|\S+/g).map(k=>{
    const q=k.match(/^\{([^|}]+)\|([^}]*)\}(.*)$/),el=document.createElement('span'),sm=document.createElement('small'),b=document.createElement('span');
    b.textContent=q?q[1]+q[3]:k;sm.textContent=q?(q[2]=='up'?'\u2197 lift':q[2]=='down'?'\u2198 fall':q[2]):'';el.append(b,sm);return el}));
  $('pos').textContent=`${S.s+1} of ${all.length}`;
  $('today').textContent=S.day==today()&&S.n?`${S.n} practised today`:'Nothing practised yet today';
  $('list').innerHTML=L.map((q,i)=>{const n=items(i).length,d=(S.done[i]||[]).length;return `<button data-i="${i}" aria-current="${i==S.l}"><span>${q[0]}</span><span class="bar" role="img" aria-label="${d} of ${n} done"><i style="width:${100*d/n}%"></i></span></button>`}).join('');
  $('gauge').hidden=$('tune').hidden=true;calShow();
  say(x.word?'Listen first, then press Record me and say the word once.':'Listen first, then record the sentence. You will see your tune next to the voice.');
}
function go(l,s){turn++;calling=null;player?.pause();stop(true);if(mineUrl)URL.revokeObjectURL(mineUrl);mineUrl=mineA=null;$('both').disabled=true;S.l=(l+L.length)%L.length;S.s=s;save();draw()}
const step=d=>{const n=items(S.l).length;if(S.s+d>=n)go(S.l+1,0);else if(S.s+d<0){const l=(S.l-1+L.length)%L.length;go(l,items(l).length-1)}else go(S.l,S.s+d)};

async function clip(){const u=`audio/${S.voice}/${it().id}.mp3`;if(!cache.has(u)){const r=await fetch(u);if(!r.ok)throw Error('missing');cache.set(u,URL.createObjectURL(await r.blob()))}return cache.get(u)}
function play(url,rate=1){player?.pause();const a=player=new Audio(url);a.preservesPitch=true;a.playbackRate=rate;return new Promise((ok,no)=>{a.onended=()=>ok(true);a.onpause=()=>a.ended||ok(false);a.onerror=no;a.play().catch(no)})}
async function listen(rate){stop(true);try{return await play(await clip(),rate)}catch{say('The voice could not play. Connect to the internet once so the app can finish saving its voices.');return false}}

// Recording: raw samples, stops by itself after you finish speaking.
// Setting up the long ah check: four words, said once each, give the app this speaker's own short a and long ah.
const CAL=['cat','hat','calm','palm'];let calling=null;
function calShow(){const need=it().type=='ah';$('cal').hidden=!need;if(!need)return;
  $('calgo').textContent=calling?`Say \u201c${CAL[calling.length]}\u201d`:S.cal?'Set up my voice again':'Set up my voice';
  $('calmsg').textContent=calling?`Word ${calling.length+1} of 4. Press, then say it once.`:S.cal?'Your voice is set up. Record the word to get a score.':'Four short words, once. Then this lesson can score you.'}
$('calgo').onclick=()=>{if(rec)return stop();if(!calling){calling=[];say('Say each word clearly, the way you normally would.');return calShow()}record({cal:CAL[calling.length],word:CAL[calling.length]})};
function calTake(d,sr,w){const A=Coach.analyse(d,sr),M=A&&A.snr>=12&&Coach.vowel(A);if(!M)return say(`I could not measure \u201c${w}\u201d. Say it again, a little louder.`);
  calling.push(M);if(calling.length<4){say('Got it.');return calShow()}
  const c=Coach.calibrate(...calling);calling=null;if(c){S.cal=c;save();say('Done. Now press Record me and say the word above.')}else say('Your cat and calm sounded too alike to measure. Try again: short a in cat and hat, a long ah in calm and palm.');calShow()}
const audio=()=>ctx??=new (window.AudioContext||window.webkitAudioContext)();
function stop(drop){if(rec){rec.drop=drop;rec.end()}}
async function record(alt){
  if(rec)return stop();
  player?.pause();const me=rec={drop:false,end(){this.drop=true;rec=null}},x=alt||it(),c=audio(),btn=$(alt?'calgo':'rec');let st;
  try{c.resume();st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})}
  catch(e){rec=null;return say(e?.name=='NotFoundError'?'No microphone was found.':'The microphone is blocked. Allow it for this page in your browser settings, then try again.')}
  if(rec!==me)return st.getTracks().forEach(t=>t.stop());
  const src=c.createMediaStreamSource(st),n=c.createScriptProcessor(2048,1,1),parts=[];let len=0,noise=1,heard=0,quiet=0,over=false;
  const wait=x.word?.7:1.3,max=x.word?5:14;
  me.end=()=>{if(over)return;over=true;rec=null;n.disconnect();src.disconnect();st.getTracks().forEach(t=>t.stop());btn.classList.remove('live');if(alt)calShow();else btn.textContent='Record me';
    if(me.drop)return;const d=new Float32Array(len);let p=0;for(const q of parts){d.set(q,p);p+=q.length}
    if(!heard)return say('I did not hear you. Move closer to the microphone and try again.');alt?calTake(d,c.sampleRate,alt.cal):result(d,c.sampleRate,x)};
  n.onaudioprocess=e=>{if(over)return;const q=new Float32Array(e.inputBuffer.getChannelData(0));parts.push(q);len+=q.length;let r=0;for(const v of q)r+=v*v;r=Math.sqrt(r/q.length);const t=len/c.sampleRate,dt=q.length/c.sampleRate;
    if(t>.15&&t<.5||r<noise)noise=Math.min(noise,Math.max(r,.0008));
    if(r>Math.max(noise*4,.008)){heard+=dt;quiet=0}else quiet+=dt;
    if(heard>.12&&quiet>wait||t>max||!heard&&t>6)me.end()};
  src.connect(n);n.connect(c.destination);btn.textContent='Stop';btn.classList.add('live');say('Listening. Speak now; it stops by itself.');
}
function wav(d,sr){const b=new ArrayBuffer(44+d.length*2),v=new DataView(b),w=(p,s)=>[...s].forEach((c,i)=>v.setUint8(p+i,c.charCodeAt(0)));let m=1e-6;for(const q of d)m=Math.max(m,Math.abs(q));
  w(0,'RIFF');v.setUint32(4,36+d.length*2,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,d.length*2,true);
  d.forEach((q,i)=>v.setInt16(44+i*2,q/m*29000,true));return new Blob([b],{type:'audio/wav'})}
async function result(d,sr,x){
  const me=++turn;if(mineUrl)URL.revokeObjectURL(mineUrl);mineUrl=URL.createObjectURL(wav(d,sr));$('both').disabled=false;
  mineA=Coach.analyse(d,sr);
  if(x.word){const j=Coach.judge(x.type,x.word,mineA,S.cal);$('gauge').hidden=j.score==null;if(j.score!=null){$('gauge').querySelector('i').style.left=100*Math.min(.98,Math.max(.02,j.score))+'%';$('g0').textContent=j.other}say(j.text)}
  else{let ref=null;try{const b=await audio().decodeAudioData(await(await fetch(await clip())).arrayBuffer());ref=Coach.analyse(b.getChannelData(0),b.sampleRate)}catch{}
    if(me!=turn)return;tune(ref,mineA);say(Coach.tuneText(ref,mineA))}
}
function tune(a,b){const el=$('tune');el.hidden=false;const W=el.clientWidth||600,H=120,line=(A,c,w)=>{if(!A)return'';const p=Coach.tune(A);let o='',pen=false;p.forEach((v,i)=>{if(v==null)return pen=false;o+=(pen?'L':'M')+(14+(W-28)*i/(p.length-1)).toFixed(1)+' '+(H/2-Math.max(-9,Math.min(9,v))*5.2).toFixed(1);pen=true});return`<path d="${o}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`};
  el.setAttribute('viewBox',`0 0 ${W} ${H}`);el.innerHTML=line(a,'var(--red)',9)+line(b,'var(--ink)',4)+`<text x="14" y="18" fill="var(--red)" font-size="14" font-weight="600">The voice</text><text x="94" y="18" fill="var(--ink)" font-size="14" font-weight="600">You</text>`}

$('hear').onclick=()=>listen(1);$('slow').onclick=()=>listen(.7);$('rec').onclick=()=>record();
$('both').onclick=async()=>{const me=turn;if(await listen(1)&&me==turn&&mineUrl)play(mineUrl).catch(()=>{})};
$('prev').onclick=()=>step(-1);$('skip').onclick=()=>step(1);
$('got').onclick=()=>{const d=S.done[S.l]||=[],k=it().id;if(!d.includes(k))d.push(k);if(S.day!=today()){S.day=today();S.n=0}S.n++;step(1)};
$('list').onclick=e=>{const b=e.target.closest('button');if(b){go(+b.dataset.i,0);scrollTo({top:0})}};
$('voice').value=S.voice;$('voice').onchange=()=>{S.voice=$('voice').value;go(S.l,S.s)};
draw();
let ask=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;$('install').hidden=false});
$('install').onclick=()=>{ask?.prompt();$('install').hidden=true};
if('serviceWorker'in navigator){let done=false;const off=t=>$('off').textContent=t,finish=()=>{done=true;off('Ready. Everything, including both voices, now works without internet.')};
  const saved=async()=>{let n=0;for(const k of await caches.keys())n=Math.max(n,(await(await caches.open(k)).keys()).length);return n};
  (async()=>{for(let i=0;!done&&i<40;i++){try{const r=await navigator.serviceWorker.register('sw.js'),w=r.installing||r.waiting;
      if(r.active)return finish();
      if(w)await new Promise(ok=>w.addEventListener('statechange',()=>['activated','redundant'].includes(w.state)&&ok()));
      if((await navigator.serviceWorker.getRegistration())?.active)return finish()}catch{}
      if(!done){off('The connection dropped. Trying again…');await new Promise(r=>setTimeout(r,4000))}}
    if(!done)off('Saving for offline use did not finish. Reload this page while you have internet; it continues where it stopped.')})();
  (async()=>{while(!done){await new Promise(r=>setTimeout(r,1500));const n=await saved().catch(()=>0);if(!done&&n)off(`Saving for offline use: ${n} of about ${2*items.total} files. Keep this page open.`)}})()}
else $('off').textContent='This browser cannot save the app for offline use. Try Chrome, Edge or Safari.';
}
