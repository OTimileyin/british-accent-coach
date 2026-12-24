// Assembles ../site from the app and the clips, and fills in the offline file list.
const fs=require("fs"),path=require("path"),crypto=require("crypto"),{execFileSync}=require("child_process");
const jobs=JSON.parse(fs.readFileSync("japp.json"));fs.rmSync("../site",{recursive:true,force:true});fs.cpSync("../app","../site",{recursive:true});
for(const [f] of jobs){const o="../site/"+f.replace(".wav",".mp3");fs.mkdirSync(path.dirname(o),{recursive:true});
  execFileSync("ffmpeg",["-v","error","-y","-i",f,"-af","loudnorm=I=-18:TP=-2","-ar","24000","-ac","1","-b:a","40k",o])}
const files=[],h=crypto.createHash("sha256");(function walk(d,p){for(const e of fs.readdirSync(d,{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:1)){const q=p+e.name;if(e.isDirectory())walk(d+"/"+e.name,q+"/");else if(q!="sw.js"){files.push(q);h.update(q).update(fs.readFileSync(d+"/"+e.name))}}})("../site","");
const sw=fs.readFileSync("../site/sw.js","utf8"),out=sw.replace('VERSION="dev",FILES=[]',`VERSION=${JSON.stringify("coach-"+h.digest("hex").slice(0,12))},FILES=${JSON.stringify(["./",...files])}`);
if(out==sw)throw Error("sw.js placeholder not found");fs.writeFileSync("../site/sw.js",out);
const mp3=files.filter(f=>f.endsWith(".mp3")).length;if(mp3!=jobs.length)throw Error(`${mp3} clips, expected ${jobs.length}`);
console.log(files.length,"files",(files.reduce((s,f)=>s+fs.statSync("../site/"+f).size,0)/1e6).toFixed(1),"MB");
