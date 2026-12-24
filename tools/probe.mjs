// Which way of asking for a word gives the southern British vowel? Writes probe.json and probe/ clips.
import {KokoroTTS} from "kokoro-js";import {env} from "@huggingface/transformers";import {phonemize} from "phonemizer";import fs from "fs";import {createRequire} from "module";
const need=createRequire(import.meta.url);need("../app/coach.js");env.cacheDir="./model";
const tts=await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX",{dtype:process.env.DTYPE||"q8",device:"cpu"});
const fix=s=>s.replace(/r/g,"ɹ").replace(/ʲ/g,"j").replace(/x/g,"k").replace(/ɬ/g,"l");
const V="bf_emma bf_isabella bf_alice bf_lily bm_george bm_fable bm_lewis bm_daniel".split(" "),W="bath glass ask last laugh class path dance".split(" "),out={ph:{},M:{}};
const ph=async(w,l)=>fix((await phonemize(w[0].toUpperCase()+w.slice(1)+".",l)).join(" "))+".";
const run=async(key,p,voice)=>{const {input_ids}=tts.tokenizer(p,{truncation:true}),a=await tts.generate_from_ids(input_ids,{voice,speed:.95}),A=Coach.analyse(a.audio,a.sampling_rate),m=Coach.vowel(A);out.M[key+"__"+voice]=m?.map(r=>r.map(v=>+v.toFixed(1)))};
for(const w of W){const a=await ph(w,"en"),b=await ph(w,"en-gb-x-rp").catch(()=>a),c=b.replace(/ɑː|æ|aː|a(?![ɪʊː])/,"ɑː");out.ph[w]=[a,b,c];for(const v of V){await run("def/"+w,a,v);await run("rp/"+w,b,v);await run("force/"+w,c,v)}}
for(const w of "cat hat bag back calm palm father spa".split(" "))for(const v of V){const p=await ph(w,"en-gb-x-rp").catch(()=>ph(w,"en"));out.ph[w]=[p];await run("ref/"+w,p,v)}
for(const w of "car bird park dark first farm learn start hot stop go boat no water better Tuesday new".split(" "))out.ph[w]=[await ph(w,"en"),await ph(w,"en-gb-x-rp").catch(e=>String(e))];
fs.writeFileSync("probe.json",JSON.stringify(out));console.log(JSON.stringify(out.ph));
