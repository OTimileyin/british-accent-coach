require("../app/coach.js");const assert=require("assert"),sr=24000;
let b=Array.from({length:sr*.6},(_,i)=>i%200==0?1:0);
for(const [f,w] of [[700,80],[1100,90],[2500,120],[3500,200]]){const r=Math.exp(-Math.PI*w/sr),c=2*r*Math.cos(2*Math.PI*f/sr);let p=0,q=0;b=b.map(v=>{const y=v*(1-r)+c*p-r*r*q;q=p;p=y;return y})}
const A=Coach.analyse(Float32Array.from(b),sr),m=A.S[A.S.length>>1];console.log("f0",m.f0.toFixed(0),m.F.map(z=>z.f.toFixed(0)).join(" "));
assert(Math.abs(m.f0-120)<4);[700,1100,2500].forEach((f,i)=>assert(Math.abs(m.F[i].f-f)<90,"F"+(i+1)));// A pitch glide must be read as a rise, and its mirror as a fall.
for(const up of [1,-1]){let ph=0;const x=Float32Array.from({length:sr},(_,i)=>{const f=150*2**(up*(i/sr-.5)*.8);ph+=f/sr;let v=0;for(let h=1;h<12;h++)v+=Math.sin(2*Math.PI*ph*h)/h;return v*.3});
 const e=Coach.ending(Coach.analyse(x,sr));console.log("ending",e.toFixed(1));assert(up*e>1)}
// The spectrum must peak where a pure tone is.
{const x=Float32Array.from({length:4096},(_,i)=>Math.sin(2*Math.PI*1500*i/Coach.SR)),m=Coach.mel(x,2048),i=m.indexOf(Math.max(...m));console.log("mel band",i);assert(i>=11&&i<=13)}
assert.equal(Coach.judge("r","car",null).score,null);console.log("ok");
