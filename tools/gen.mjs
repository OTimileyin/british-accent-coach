import {KokoroTTS} from "kokoro-js"; import {env} from "@huggingface/transformers"; import fs from "fs";
env.cacheDir="./model";
let tts; for(let i=0;i<6;i++){try{tts=await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX",{dtype:"q8",device:"cpu"});break}catch(e){console.log("retry",i,String(e).slice(0,160))}}
if(!tts)process.exit(1);
const jobs=JSON.parse(fs.readFileSync(process.argv[2],"utf8"));
for(const [file,text,voice,speed] of jobs){if(fs.existsSync(file))continue;fs.mkdirSync(file.replace(/[^/]*$/,""),{recursive:true});const a=await tts.generate(text,{voice,speed:speed||1});await a.save(file)}
console.log("done",jobs.length);
