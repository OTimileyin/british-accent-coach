// Lists every clip the app needs: each word and sentence, in each voice.
require("../app/data.js");const fs=require("fs"),j=[];
for(const [name,v] of Object.entries(VOICES)){
  for(const g of Object.values(WORDS))for(const [w] of g.list)j.push([`audio/${name}/w-${w}.wav`,w[0].toUpperCase()+w.slice(1)+".",v,.95]);
  LESSONS.forEach((l,i)=>l[3].forEach((t,s)=>j.push([`audio/${name}/s-${i}-${s}.wav`,plain(t),v,.95])));
}
fs.writeFileSync("japp.json",JSON.stringify(j));console.log(j.length,"clips");
