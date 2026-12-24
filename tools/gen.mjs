// Speaks each job [file, text, voice, speed]. British voices are given southern British (RP) pronunciation:
// the package's own "English" setting says bath with a short a. See probe.mjs for the measurements.
import {KokoroTTS} from "kokoro-js";import {env} from "@huggingface/transformers";import {phonemize} from "phonemizer";import fs from "fs";import path from "path";
env.cacheDir="./model";
export async function rp(text){let o="";for(const c of text.split(/([,.!?;:]+)/)){if(!c.trim())continue;if(/^[,.!?;:]+$/.test(c)){o+=c;continue}
  o+=(o?" ":"")+(await phonemize(c.trim(),"en-gb-x-rp")).join(" ").trim().replace(/r/g,"ɹ").replace(/ɐ/g,"ə").replace(/ʲ/g,"j").replace(/x/g,"k").replace(/ɬ/g,"l")}return o}
for(const [w,s] of [["Bath.","ɑːθ."],["Car.","kˈɑː."],["Water.","tə."],["Hot.","ɒt."],["New.","njˈuː."]]){const p=await rp(w);if(!p.endsWith(s))throw Error(`${w} came out as ${p}`)}
let tts;for(let i=0;!tts;i++)try{tts=await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX",{dtype:"q8",device:"cpu"})}catch(e){if(i>4)throw e;console.log("retry",String(e).slice(0,160))}
const jobs=JSON.parse(fs.readFileSync(process.argv[2],"utf8"));let n=0;
for(const [file,text,voice,speed] of jobs){if(fs.existsSync(file))continue;fs.mkdirSync(path.dirname(file),{recursive:true});let a;
  if(voice[0]=="b"){const {input_ids}=tts.tokenizer(await rp(text),{truncation:true});a=await tts.generate_from_ids(input_ids,{voice,speed:speed||1})}
  else a=await tts.generate(text,{voice,speed:speed||1});
  await a.save(file);n++}
console.log("made",n,"of",jobs.length);console.log(await rp("Would you like some tea? Well, that's rather good, isn't it?"));
