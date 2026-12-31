// usage: node render.mjs <width> still t1,t2,...  |  node render.mjs <width> video <out.mp4>
import {createRequire as cr} from 'module';
const {chromium}=cr(import.meta.url)(process.env.PLAYWRIGHT||'playwright');
import fs from 'fs'; import {spawn,execFileSync} from 'child_process'; import {createRequire} from 'module';
const require=createRequire(import.meta.url);
const [width,mode,arg]=process.argv.slice(2); const W=+width, FPS=30;
const tl=JSON.parse(fs.readFileSync('build/timeline.json'));
const atlas=JSON.parse(fs.readFileSync('node_modules/us-atlas/states-albers-10m.json'));
const b64=f=>fs.readFileSync(f).toString('base64');
const fonts=[['Anton','400',b64('node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2')]];
for(const [w,n] of [['600','SemiBold'],['700','Bold'],['800','ExtraBold'],['900','Black']]) fonts.push(['Inter',w,b64(`/usr/share/fonts/opentype/inter/Inter-${n}.otf`)]);
const libs=['node_modules/d3-array/dist/d3-array.min.js','node_modules/d3-geo/dist/d3-geo.min.js','node_modules/topojson-client/dist/topojson-client.min.js','scenes.js'];
const browser=await chromium.launch();
async function open(){ const p=await browser.newPage(); const errs=[]; p.on('pageerror',e=>{console.error(e.message);process.exit(1)});
  await p.setContent('<canvas id="c"></canvas>'); await p.evaluate(w=>window.VW=w,W);
  for(const f of libs) await p.addScriptTag({content:fs.readFileSync(f,'utf8')});
  await p.evaluate(([a,b,c])=>init(a,b,c),[tl,atlas,fonts]); return p; }
const grab=(p,t,q)=>p.evaluate(([t,q])=>{draw(t);return document.getElementById('c').toDataURL('image/jpeg',q).split(',')[1]},[t,q]);
if(mode==='still'){ const p=await open(); for(const t of arg.split(',')) fs.writeFileSync(`build/still_${t}.jpg`,Buffer.from(await grab(p,+t,.9),'base64')); }
else {
  const total=Math.ceil(tl.duration*FPS), N=4, per=Math.ceil(total/N);
  await Promise.all([...Array(N).keys()].map(async k=>{ const p=await open();
    const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(FPS),'-i','-','-c:v','libx264','-preset','medium','-crf','19','-pix_fmt','yuv420p',`build/part${W}_${k}.mp4`],{stdio:['pipe','inherit','inherit']});
    for(let i=k*per;i<Math.min(total,(k+1)*per);i++){ const buf=Buffer.from(await grab(p,i/FPS,.95),'base64'); if(!ff.stdin.write(buf)) await new Promise(r=>ff.stdin.once('drain',r)); }
    ff.stdin.end(); await new Promise((r,j)=>ff.on('close',c=>c?j(new Error('ffmpeg '+c)):r())); }));
  fs.writeFileSync(`build/list${W}.txt`,[0,1,2,3].map(k=>`file 'part${W}_${k}.mp4'`).join('\n'));
  execFileSync('ffmpeg',['-y','-loglevel','error','-f','concat','-i',`build/list${W}.txt`,'-i','build/mix.wav','-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest',arg]);
  const srt=t=>new Date(Math.round(t*1000)).toISOString().slice(11,23).replace('.',',');
  const p=await open(); const subs=await p.evaluate(()=>SUBS);
  fs.writeFileSync('out/nfl-explainer.srt',subs.map((s,i)=>`${i+1}\n${srt(s.start)} --> ${srt(s.end)}\n${s.text}\n`).join('\n'));
}
await browser.close();
