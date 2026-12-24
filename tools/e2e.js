// Real Chrome, with a recorded word as the microphone: save, cut the network, reload, play, record.
const {chromium}=require("playwright"),http=require("http"),fs=require("fs"),path=require("path"),assert=require("assert");
const T={".html":"text/html",".js":"text/javascript",".mp3":"audio/mpeg",".png":"image/png",".webmanifest":"application/manifest+json"};
(async()=>{
  const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split("?")[0]).replace("/app/","/");if(p.endsWith("/"))p+="index.html";const f=path.join("../site",p);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{"content-type":T[path.extname(f)]||"application/octet-stream"});r.end(fs.readFileSync(f))}).listen(8099);
  const b=await chromium.launch({args:["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream","--use-file-for-fake-audio-capture="+path.resolve("mic.wav"),"--autoplay-policy=no-user-gesture-required"]});
  const c=await b.newContext({viewport:{width:390,height:800}}),pg=await c.newPage(),errs=[];pg.on("pageerror",e=>errs.push(String(e)));
  await pg.goto("http://localhost:8099/app/");await pg.waitForFunction(()=>document.getElementById("off").textContent.startsWith("Ready"),null,{timeout:90000});
  srv.close();srv.closeAllConnections();await c.setOffline(true);await pg.reload();
  assert.equal(await pg.textContent("#name"),"Drop the R");
  const broken=await pg.evaluate(async()=>{const bad=[];for(const v of Object.keys(VOICES)){for(const g of Object.values(WORDS))for(const [w] of g.list)if(!(await fetch(`audio/${v}/w-${w}.mp3`).catch(()=>({}))).ok)bad.push(w);for(let i=0;i<LESSONS.length;i++)for(let s=0;s<5;s++)if(!(await fetch(`audio/${v}/s-${i}-${s}.mp3`).catch(()=>({}))).ok)bad.push(i+"-"+s)}return bad});
  assert.deepEqual(broken,[]);console.log("offline: page and every clip load");
  await pg.click("#hear");await pg.waitForTimeout(1500);assert(!/could not play/.test(await pg.textContent("#msg")));console.log("offline: voice plays");
  await pg.click("#rec");await pg.waitForFunction(()=>!document.getElementById("both").disabled,null,{timeout:15000});console.log("offline: recording stops by itself:",await pg.textContent("#msg"));
  await pg.screenshot({path:"word.png",fullPage:false});
  for(let i=0;i<8;i++)await pg.click("#skip");await pg.click("#rec");await pg.waitForFunction(()=>!document.getElementById("tune").hidden,null,{timeout:20000});console.log("offline: tune:",await pg.textContent("#msg"));
  await pg.click('#list button[data-i="3"]');assert.equal(await pg.textContent("#name"),"Crisp T");await pg.click("#rec");await pg.waitForFunction(()=>!document.getElementById("gauge").hidden,null,{timeout:15000});
  const t=await pg.textContent("#msg");console.log("offline: T check on a British water:",t);assert.match(t,/was crisp/);await pg.screenshot({path:"word.png"});
  await pg.click('#list button[data-i="1"]');await pg.click("#calgo");for(let i=1;i<=4;i++){assert.match(await pg.textContent("#calmsg"),new RegExp("Word "+i));await pg.click("#calgo");await pg.waitForFunction(n=>!document.querySelector("#calgo.live")&&(n==4?/alike/:/Got it/).test(document.getElementById("msg").textContent),i,{timeout:15000});await pg.evaluate(()=>document.getElementById("msg").textContent="")}
  console.log("offline: voice setup refuses four identical words");
  assert.equal(await pg.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,"page is wider than the phone");
  await pg.click("#got");await pg.reload();assert.match(await pg.textContent("#today"),/1 practised/);console.log("offline: progress kept");
  assert.deepEqual(errs,[]);await b.close();console.log("ok");
})().catch(e=>{console.error(e);process.exit(1)});
