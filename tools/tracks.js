// Turns the test recordings into small measurement tracks, so the checks can be tuned without the audio.
require("../app/coach.js");const fs=require("fs"),path=require("path"),out={};
function wav(b){let p=12,sr,bits,fmt,ch;while(p<b.length){const id=b.toString("ascii",p,p+4),n=b.readUInt32LE(p+4);if(id=="fmt "){fmt=b.readUInt16LE(p+8);ch=b.readUInt16LE(p+10);sr=b.readUInt32LE(p+12);bits=b.readUInt16LE(p+22)}
 if(id=="data"){const N=Math.floor(Math.min(n,b.length-p-8)/(bits/8)/ch),x=new Float32Array(N);for(let i=0;i<N;i++){const o=p+8+i*ch*bits/8;x[i]=bits==32?(fmt==3?b.readFloatLE(o):b.readInt32LE(o)/2**31):b.readInt16LE(o)/32768}return[x,sr]}p+=8+n+(n&1)}}
for(const k of fs.readdirSync("val2"))for(const f of fs.readdirSync(path.join("val2",k))){const [x,sr]=wav(fs.readFileSync(path.join("val2",k,f))),A=Coach.analyse(x,sr);
 out[k+"/"+f.replace(".wav","")]=A&&{snr:+A.snr.toFixed(1),M:Coach.vowel(A)?.map(r=>r.map(v=>+v.toFixed(1))),S:A.S.map(s=>[+(s.db-A.peak).toFixed(1),+s.hf.toFixed(3),Math.round(s.f0),...(s.F||[]).slice(0,5).flatMap(z=>[Math.round(z.f),Math.round(z.b)])])}}
fs.writeFileSync("tracks.json",JSON.stringify(out));console.log(Object.keys(out).length,"tracks");
