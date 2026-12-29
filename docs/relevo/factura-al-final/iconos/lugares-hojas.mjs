import { createRequire } from 'module';import {readFileSync} from 'fs';
const {chromium}=createRequire('/home/user/Finko/')('playwright');const img=n=>'data:image/png;base64,'+readFileSync('/tmp/t/L'+n+'.png').toString('base64');
const b=await chromium.launch();const q=await b.newPage({viewport:{width:1247,height:300},deviceScaleFactor:1.6});
const css='<style>body{margin:0;padding:18px;background:#fff;font:600 24px Arial;color:#12352b}.r{display:flex;gap:16px}.v{width:393px;height:256px;margin-top:12px;border-radius:20px;background-size:393px auto;background-position:0 -426px}.d{display:flex;gap:9px}.z{width:192px;height:190px;background-size:640px auto;background-position:-436px -900px}.p{width:393px;height:787px;margin-top:12px;border-radius:20px;background-size:393px 787px}</style>';
const hoja=async(o,l,f)=>{await q.setContent(css+'<div class=r>'+l.map(f).join('')+'</div>');await q.screenshot({path:`/mnt/project-files/primera-impresion/${o}.jpg`,type:'jpeg',quality:92,fullPage:true})};
const T=['light','dark'],dv=(c,f,t)=>`<div class="${c}" style="background-image:url(${img(`${f}-1-${t}-393`)})"></div>`;
await hoja('otro-lugar-black-platino',[['mixtaOd','1. Black de día, platino de noche'],['blackOd','2. Black siempre'],['platinoOd','3. Platino siempre']],([f,n])=>`<div style="width:393px;white-space:nowrap;font-size:22px">${n}${T.map(t=>dv('v',f,t)).join('')}<div class=d>${T.map(t=>dv('v z',f,t)).join('')}</div></div>`);
await hoja('lo-hago-despues-ideas',[['mixtaOd','D. Hamaca'],['mixtaOe','E. Arriba, en la esquina'],['mixtaOf','F. Franja al pie']],([f,n])=>`<div>${n}${T.map(t=>dv('p',f,t)).join('')}</div>`);
await b.close();
