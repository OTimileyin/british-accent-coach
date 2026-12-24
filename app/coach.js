// Acoustic measurements for single words. Works in the browser and in node. No network, no model.
(function(root){
const SR=11025;
function resample(x,sr){ // windowed-sinc, cut at the lower Nyquist
  const r=sr/SR,n=Math.floor(x.length/r),o=new Float32Array(n),c=Math.min(1,1/r)*.95,h=Math.ceil(12/c);
  for(let i=0;i<n;i++){const p=i*r,a=Math.max(0,Math.ceil(p-h)),b=Math.min(x.length-1,Math.floor(p+h));let s=0;
    for(let j=a;j<=b;j++){const t=p-j,w=.5+.5*Math.cos(Math.PI*t/h);s+=x[j]*w*(t?Math.sin(Math.PI*c*t)/(Math.PI*t):c)}o[i]=s}
  return o}
function roots(a){ // Durand-Kerner on z^p + a1 z^(p-1) + ...
  const p=a.length-1;let re=[],im=[];for(let i=0;i<p;i++){re[i]=.9*Math.cos(.4+2*Math.PI*i/p);im[i]=.9*Math.sin(.4+2*Math.PI*i/p)}
  for(let k=0;k<60;k++){let d=0;for(let i=0;i<p;i++){let nr=1,ni=0;for(let j=1;j<=p;j++){const t=nr*re[i]-ni*im[i]+a[j];ni=nr*im[i]+ni*re[i];nr=t}
      let qr=1,qi=0;for(let j=0;j<p;j++)if(j!=i){const x=re[i]-re[j],y=im[i]-im[j],t=qr*x-qi*y;qi=qr*y+qi*x;qr=t}
      const m=qr*qr+qi*qi||1e-20,dr=(nr*qr+ni*qi)/m,di=(ni*qr-nr*qi)/m;re[i]-=dr;im[i]-=di;d=Math.max(d,Math.abs(dr)+Math.abs(di))}
    if(d<1e-6)break}
  return re.map((r,i)=>[r,im[i]])}
function formants(fr,order){
  const n=fr.length,w=new Float64Array(n);for(let i=0;i<n;i++)w[i]=(fr[i]-(i?.95*fr[i-1]:0))*(.54-.46*Math.cos(2*Math.PI*i/(n-1)));
  const R=[];for(let k=0;k<=order;k++){let s=0;for(let i=k;i<n;i++)s+=w[i]*w[i-k];R[k]=s}
  if(!R[0])return[];R[0]*=1.0001;let a=[1],e=R[0];
  for(let i=1;i<=order;i++){let k=R[i];for(let j=1;j<i;j++)k+=a[j]*R[i-j];k=-k/e;const b=a.slice();for(let j=1;j<i;j++)b[j]=a[j]+k*a[i-j];b[i]=k;a=b;e*=1-k*k}
  return roots(a).filter(z=>z[1]>0).map(([r,i])=>({f:Math.atan2(i,r)*SR/2/Math.PI,b:-Math.log(Math.hypot(r,i))*SR/Math.PI})).filter(z=>z.f>180&&z.f<4600&&z.b<700).sort((x,y)=>x.f-y.f)}
function pitch(x,c){const L=Math.round(SR*.02);let best=0,lag=0;if(c-2*L<0||c+3*L>x.length)return 0;let e0=0;for(let i=-L;i<L;i++)e0+=x[c+i]**2;
  for(let t=Math.floor(SR/420);t<=Math.floor(SR/70);t++){let s=0,e=0;for(let i=-L;i<L;i++){const y=x[c+i+t]||0;s+=x[c+i]*y;e+=y*y}const r=s/Math.sqrt(e0*e+1e-12);if(r>best+.02){best=r;lag=t}}
  return best>.6?SR/lag:0}
// 24 mel bands of a 46 ms window centred on sample c, in dB, with the average removed.
const BANDS=(()=>{const m=f=>1127*Math.log(1+f/700),h=x=>700*(Math.exp(x/1127)-1),a=m(150),b=m(5000);return Array.from({length:26},(_,i)=>h(a+(b-a)*i/25))})();
function mel(x,c){const n=512,re=new Float64Array(n),im=new Float64Array(n);for(let i=0;i<n;i++)re[i]=(x[c-256+i]||0)*(.5-.5*Math.cos(2*Math.PI*i/n));
  for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j)[re[i],re[j]]=[re[j],re[i]]}
  for(let l=2;l<=n;l<<=1){const g=-2*Math.PI/l;for(let i=0;i<n;i+=l)for(let k=0;k<l/2;k++){const u=Math.cos(g*k),w=Math.sin(g*k),p=i+k,q=p+l/2,a=re[q]*u-im[q]*w,b=re[q]*w+im[q]*u;re[q]=re[p]-a;im[q]=im[p]-b;re[p]+=a;im[p]+=b}}
  const o=[];for(let b=1;b<=24;b++){let s=0,t=0;for(let k=1;k<256;k++){const f=k*SR/n,w=Math.min((f-BANDS[b-1])/(BANDS[b]-BANDS[b-1]),(BANDS[b+1]-f)/(BANDS[b+1]-BANDS[b]));if(w>0){s+=w*(re[k]**2+im[k]**2);t+=w}}o.push(10*Math.log10(s/(t||1)+1e-9))}
  const m=o.reduce((a,b)=>a+b)/24;return o.map(v=>v-m)}
// The vowel: the voiced frames near full loudness. Returns the spectrum at n even points through it.
function vowel(A,n=6){const V=A.S.filter(s=>s.v&&s.db>A.peak-14);if(V.length<8)return null;return Array.from({length:n},(_,i)=>mel(A.x,V[Math.round((V.length-1)*(i+.5)/n)].c))}
const med=a=>{const b=a.filter(v=>v!=null&&!isNaN(v)).sort((x,y)=>x-y);return b.length?b[b.length>>1]:NaN};
function analyse(raw,sr){
  const x=resample(raw,sr);let mx=1e-9;for(const v of x)mx=Math.max(mx,Math.abs(v));for(let i=0;i<x.length;i++)x[i]*=.9/mx;
  const hop=Math.round(SR*.005),N=Math.round(SR*.03),F=[];
  for(let c=N;c<x.length-N;c+=hop){let e=0,z=0;for(let i=-55;i<55;i++){e+=x[c+i]**2;const d=x[c+i]-x[c+i-1];z+=d*d}
    F.push({c,db:10*Math.log10(e/110+1e-10),hf:z/(e+1e-9)})}
  if(!F.length)return null;
  const peak=Math.max(...F.map(f=>f.db)),floor=med(F.map(f=>f.db).slice().sort((a,b)=>a-b).slice(0,Math.max(3,F.length>>3)));
  const th=Math.max(peak-32,Math.min(floor+6,peak-12));let a=F.findIndex(f=>f.db>th),b=F.length-1;while(b>a&&F[b].db<=th)b--;
  const S=F.slice(a,b+1);S.forEach(f=>{f.f0=f.db>peak-30?pitch(x,f.c):0;f.v=f.f0>0});
  S.forEach(f=>{if(f.v&&f.db>peak-22){f.F=formants(x.subarray(f.c-(N>>1),f.c+(N>>1)),12)}});
  return{S,x,peak,floor,dur:S.length*.005,snr:peak-floor}}
// Pitch in semitones around the speaker's own middle, at n even points. null where there is no voice.
function tune(A,n=120){if(!A)return[];const v=A.S.map(s=>s.f0>0?s.f0:null),m=med(v);if(!m)return[];
  const a=v.findIndex(x=>x),b=v.length-1-[...v].reverse().findIndex(x=>x),st=v.map(x=>x?12*Math.log2(x/m):null);
  const near=i=>{const w=st.slice(Math.max(a,i-4),Math.min(b,i+4)+1).filter(x=>x!=null&&Math.abs(x)<11);return w.length>3?med(w):null};
  return Array.from({length:n},(_,i)=>near(Math.round(a+(b-a)*i/(n-1))))}
// How far the voice moves over the last stretch of the sentence, in semitones. Positive is up.
function ending(A){const t=tune(A).filter(x=>x!=null);if(t.length<40)return null;return med(t.slice(-6))-med(t.slice(-26,-14))}
const word=d=>d>1.5?'rises':d<-1.5?'falls':'stays level';
function tuneText(ref,me){const r=ending(ref),m=ending(me);if(m==null)return 'I could not follow your tune. Record again somewhere quieter.';
  if(r==null)return 'The thin line is your tune. Press Compare the two to hear both.';const a=word(r),b=word(m);
  return a==b?`Your voice ${b} at the end, like the British voice. Now match the rest of the line.`:`At the end the British voice ${a}, but yours ${b}. Listen once more and copy the ending.`}
// --- Word checks. Only those that proved accurate on voices they were not tuned on (see tools/accuracy.js). ---
// Crisp T: a real T goes quiet and then hisses inside the word; a soft, D-like T stays voiced and smooth.
function crisp(S){const top=Math.max(...S.map(s=>s.db));let a=S.findIndex(s=>s.db-top>-10),b=S.length-1;while(b>a&&S[b].db-top<=-14)b--;
  const q=S.slice(a+4,Math.max(a+5,b-4));if(!q.length)return .5;
  return 1/(1+Math.exp(-(5.152*Math.log1p(Math.max(...q.map(s=>s.hf)))-.635*Math.min(...q.map(s=>s.db-top))/10-6.226)))}
// Long ah: where the vowel sits between the speaker's own short a (cat, hat) and long ah (calm, palm).
const middle=M=>M[0].map((_,b)=>(M[1][b]+M[2][b]+M[3][b]+M[4][b])/4),avg=(p,q)=>p.map((v,i)=>(v+q[i])/2);
function calibrate(cat,hat,calm,palm){if(![cat,hat,calm,palm].every(Boolean))return null;const m=[cat,hat,calm,palm].map(middle),a=avg(m[0],m[1]),b=avg(m[2],m[3]);
  const far=(p,q)=>Math.hypot(...p.map((v,i)=>v-q[i])),gap=far(a,b),wobble=Math.max(far(m[0],m[1]),far(m[2],m[3]));
  return gap>12&&gap>wobble*.8?{a:a.map(v=>+v.toFixed(2)),b:b.map(v=>+v.toFixed(2))}:null}
function place(M,cal){let n=0,d=0;middle(M).forEach((v,i)=>{const g=cal.b[i]-cal.a[i];n+=(v-cal.a[i])*g;d+=g*g});return n/d}
const T_YES=.85,T_NO=.25,AH_YES=.7,AH_NO=.45,verdict=(x,lo,hi)=>x>hi?1:x<lo?-1:0;
function judge(type,w,A,cal){
  const W=w[0].toUpperCase()+w.slice(1),none=text=>({score:null,text});
  if(!A||A.snr<(type=='t'?18:12)||A.dur<.12)return none('That was too quiet or too noisy to measure. Move closer to the microphone and try again.');
  if(type=='t'){const p=crisp(A.S),v=verdict(p,T_NO,T_YES);return{score:p,verdict:v,other:'Soft, like a D',text:v>0?`Good. The T in ${w} was crisp.`:v<0?`The T in ${w} came out soft, like a D. Stop the air fully with your tongue, then let it go.`:`Nearly. I could not tell if the T in ${w} was crisp. Make the little puff of air clearer.`}}
  if(type=='ah'){if(!cal)return none('Set up your voice first, so the app can compare this with your own vowels.');const M=A.x?vowel(A):A.M;if(!M)return none('I could not find the vowel. Say the word a little longer.');
    const p=place(M,cal),v=verdict(p,AH_NO,AH_YES);return{score:p*.8+.05,verdict:v,other:'Short a, as in cat',text:v>0?'Good. That was a long ah, as in calm.':v<0?`${W} came out with the short a of cat. Drop your jaw and hold it: ah.`:'In between. Open wider and hold the ah longer.'}}
  return none('Press Compare the two, and listen for the sound in the tip above.')}
const CHECKED=['t','ah'];
root.Coach={analyse,mel,vowel,med,SR,tune,ending,tuneText,judge,calibrate,place,CHECKED};
})(typeof window=='undefined'?globalThis:window);
