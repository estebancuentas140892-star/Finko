import {createRequire} from 'module';import {readFileSync} from 'fs';const {chromium}=createRequire('/home/user/Finko/')('playwright');
const b=await chromium.launch();const im=f=>f.startsWith('/')?`data:image/png;base64,${readFileSync(f).toString('base64')}`:im(`/tmp/s/${f}.png`);
async function hoja(out,w,it){const p=await b.newPage({viewport:{width:it.length*(w+24)+24,height:600},deviceScaleFactor:w>500?1.3:1.5});
await p.setContent(`<style>body{margin:0;padding:22px 24px 24px;background:#f4efe6;font:600 21px/1.2 Arial,sans-serif;color:#1c2b25}main{display:grid;grid-template-columns:repeat(${it.length},${w}px);gap:24px}p{margin:0 0 12px;text-align:center}img{width:100%;border-radius:22px;display:block}.r{height:0;padding-bottom:216%;position:relative;overflow:hidden;border-radius:22px}.r img{position:absolute;width:250%;max-width:none;left:-19.5%;top:-7%;border-radius:0}</style><main>${it.map(([t,f])=>`<div><p>${t}</p>${f==='ref'?`<div class="r"><img src="${im('/mnt/user-data/uploads/fce637bb-image.png')}"></div>`:`<img src="${im(f)}">`}</div>`).join('')}</main>`);
await p.waitForTimeout(300);await p.screenshot({path:out,fullPage:true,type:'jpeg',quality:88});await p.close();}
const D='/mnt/project-files/cuanto-tienes/teclas-levantadas-';
await hoja(D+'dia.jpg',340,[['Tu foto','ref'],['La del lienzo','e-0'],['La nueva','e-1'],['Con el 5 oprimido','e-2'],['Al tocar “Calcular”','e-3']]);
await hoja(D+'noche.jpg',340,[['Tu foto','ref'],['La del lienzo','e-4'],['La nueva','e-5'],['Con el 5 oprimido','e-6'],['Al tocar “Calcular”','e-7']]);
await hoja(D+'pequeno.jpg',340,[['El más pequeño, letra grande','r-0'],['Al tocar “Calcular”','r-1'],['Celular bajito','r-2']]);
await hoja(D+'acostado.jpg',640,[['Acostado, de día','r-3'],['Acostado, de noche, con “Calcular”','r-4']]);
await b.close();
