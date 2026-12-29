import { createRequire } from 'module';import {readFileSync} from 'fs';
const {chromium}=createRequire('/home/user/Finko/')('playwright');const img=n=>'data:image/png;base64,'+readFileSync('/tmp/t/L'+n+'.png').toString('base64');
const b=await chromium.launch();const q=await b.newPage({viewport:{width:1247,height:300},deviceScaleFactor:1.6});
const css='<style>body{margin:0;padding:18px;background:#fff;font:600 24px Arial;color:#12352b}.r{display:flex;gap:16px}.v{width:393px;height:256px;margin-top:12px;border-radius:20px;background-size:393px auto;background-position:0 -426px}.d{display:flex;gap:9px}.z{width:192px;height:190px;background-size:640px auto;background-position:-436px -900px}.p{width:393px;height:787px;margin-top:12px;border-radius:20px;background-size:393px 787px}.w{height:232px;background-position:0 -555px}.y{height:150px;background-size:900px auto;background-position:-180px -1566px}</style>';
const hoja=async(o,l,f)=>{await q.setContent(css+'<div class=r>'+l.map(f).join('')+'</div>');await q.screenshot({path:`/mnt/project-files/primera-impresion/${o}.jpg`,type:'jpeg',quality:92,fullPage:true})};
const T=['light','dark'],dv=(c,f,t)=>`<div class="${c}" style="background-image:url(${img(`${f}-1-${t}-393`)})"></div>`;
await hoja('lo-hago-despues-iconos',[['hamaca','1. Hamaca'],['tinto','2. Tinto'],['arena','3. Reloj de arena']],([f,n])=>`<div>${n}${T.map(t=>dv('v w','dosOg'+f,t)).join('')}${T.map(t=>dv('v y','dosOg'+f,t)).join('')}</div>`);
await b.close();
