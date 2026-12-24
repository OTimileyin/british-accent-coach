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
  return{S,peak,floor,dur:S.length*.005,snr:peak-floor}}
root.Coach={analyse,med,SR};
})(typeof window=='undefined'?globalThis:window);
