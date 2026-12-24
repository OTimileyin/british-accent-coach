// How often each word check is right, on the test recordings. Fails if a check gets worse.
require("../app/coach.js");const fs=require("fs"),z=require("zlib"),f=process.argv[2]||"tracks.json",b=fs.readFileSync(f),T=JSON.parse(f.endsWith(".gz")?z.gunzipSync(b):b);
const M=(w,v)=>T[`ref/${w}__${v}`]?.M,R={},none=new Set();
for(const [k,t] of Object.entries(T)){const [type,r]=k.split("/"),[w,v]=r.split("__");if(!t||!Coach.CHECKED.includes(type))continue;
  const S=t.S.map(([db,hf,f0])=>({db,hf,f0})),cal=type=="ah"?Coach.calibrate(M("cat",v),M("hat",v),M("calm",v),M("palm",v)):null;if(type=="ah"&&!cal){none.add(v);continue}
  const j=Coach.judge(type,w,{S,M:t.M,snr:t.snr,dur:t.S.length*.005},cal),g=R[type+(v[0]=="b"?" British":" American")]??={yes:0,unsure:0,no:0,unmeasured:0};g[j.score==null?"unmeasured":j.verdict>0?"yes":j.verdict<0?"no":"unsure"]++}
for(const [k,g] of Object.entries(R))console.log(k,JSON.stringify(g));console.log("voices the setup refused:",[...none].join(" ")||"none");
const bad=(g,w)=>g[w]/(g.yes+g.no+g.unsure);for(const t of Coach.CHECKED){const x=bad(R[t+" British"],"no"),y=bad(R[t+" American"],"yes");console.log(t,"wrong verdicts: British",x.toFixed(2),"American",y.toFixed(2));if(x>.08||y>.08)throw Error(t+" check is not accurate enough")}
