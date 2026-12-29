import { createRequire } from 'module';import {readFileSync} from 'fs';
const {chromium}=createRequire('/home/user/Finko/')('playwright');const im=n=>'data:image/png;base64,'+readFileSync('/tmp/t/cf-'+n+'.png').toString('base64');
const b=await chromium.launch();const q=await b.newPage({viewport:{width:1251,height:300},deviceScaleFactor:1.6});
const css='<style>body{margin:0;padding:20px;background:#fff;font:600 24px Arial;color:#12352b}.r{display:flex;gap:16px}.r>div{width:393px}.p{margin-top:12px;border-radius:20px;height:787px;background-size:393px 787px;box-shadow:0 0 0 1px #0001}.i{margin-top:12px;height:158px;border-radius:20px;background-size:393px 787px}</style>';
const d=(c,n,pos='0 0')=>`<div class="${c}" style="background-image:url(${im(n)});background-position:${pos}"></div>`;
const f=async(o,h)=>{await q.setContent(css+h);await q.screenshot({path:'/mnt/project-files/registrar/lienzo-7/'+o,type:'jpeg',quality:92,fullPage:true})};
const V=[['oR','1. El librito almanaque'],['oS','2. El gallo que canta'],['oT','3. Los días de antes']],H=(n,m,y,H,W,k,x)=>`<div class="i" style="width:${W}px;height:${H}px;background-size:${393*k}px auto;background-image:url(${im(n+'-'+m)});background-position:${x}px ${y}px"></div>`;
await f('7.7-otro-dia-ideas.jpg',`<div class=r>${V.map(([n,t])=>`<div>${t}${['light','dark'].map(m=>H(n,m,-383,398,393,1,0)).join('')}${H(n,'light',-1740,185,393,2.500,-265)}</div>`).join('')}</div>`);
await b.close();
