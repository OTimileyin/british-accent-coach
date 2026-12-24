require("../app/coach.js");const assert=require("assert"),sr=24000;
let b=Array.from({length:sr*.6},(_,i)=>i%200==0?1:0);
for(const [f,w] of [[700,80],[1100,90],[2500,120],[3500,200]]){const r=Math.exp(-Math.PI*w/sr),c=2*r*Math.cos(2*Math.PI*f/sr);let p=0,q=0;b=b.map(v=>{const y=v*(1-r)+c*p-r*r*q;q=p;p=y;return y})}
const A=Coach.analyse(Float32Array.from(b),sr),m=A.S[A.S.length>>1];console.log("f0",m.f0.toFixed(0),m.F.map(z=>z.f.toFixed(0)).join(" "));
assert(Math.abs(m.f0-120)<4);[700,1100,2500].forEach((f,i)=>assert(Math.abs(m.F[i].f-f)<90,"F"+(i+1)));console.log("ok");
