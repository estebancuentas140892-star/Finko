// "¿Dónde tienes tu dinero?" con casillas claras. Sirve la app en el 8082. Antes: logos-parejos.py y otro-lugar.py.
// NUEVO=banco ICONO=tricolor|vueltiao|guaca BOT=a|b|c OSC=O (casillas oscuras de noche); sin NUEVO, la de hoy.
import { createRequire } from 'module';import {readFileSync} from 'fs';
const {chromium}=createRequire('/home/user/Finko/')('playwright');
const src=readFileSync('/home/user/Finko/docs/relevo/factura-al-final/iconos/logos-parejos.mjs','utf8');
export const NUEVO=process.env.NUEVO;const tag=NUEVO?(process.env.ICONO||NUEVO)+(process.env.OSC||'')+(process.env.BOT||''):'v';
const b=await chromium.launch();const J=[['light',393,787],['dark',393,787],...(NUEVO?[['light',320,568],['dark',360,640]]:[])];
let extra={css:'',f:()=>{},a:null};if(NUEVO)extra=(await import('./lugares-propuesta.mjs')).default(src);
await Promise.all(J.map(async([tema,W,H])=>{const x=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:2,isMobile:true,hasTouch:true});await x.route(u=>!/localhost/.test(u.host),r=>r.abort());const q=await x.newPage();q.setDefaultTimeout(15000);q.on('pageerror',e=>console.log('ERR',e.message));
await q.addInitScript(t=>localStorage.setItem('fk_theme',t),tema);await q.goto('http://localhost:8082/');
const foto=async n=>{await q.waitForTimeout(500);if(NUEVO){await q.addStyleTag({content:extra.css});await q.evaluate(extra.f,extra.a);await q.waitForTimeout(250)}await q.screenshot({path:`/tmp/t/L${tag}-${n}-${tema}-${W}.png`})};
try{await q.locator('#onboarding-nombre').fill('Laura');await q.locator('#form-onboarding [type="checkbox"]').check({force:true}).catch(()=>{});await q.locator('#form-onboarding [type="submit"]').click();await q.waitForTimeout(700);
await foto('1');
if(process.env.TODO){await q.click('#onboarding [data-action="lugar-otros"]');await foto('2');await q.click('#onboarding .pu-otros .pu-despues');await q.waitForTimeout(300);
await q.click('#onboarding [data-lugar="nequi"]');await foto('3');await q.fill('#lugar-monto','200000');await q.click('#onboarding .pu-pie [type="submit"], #onboarding .pu-abierto ~ * [type="submit"], #onboarding [type="submit"]');await foto('4');
}}catch(e){console.log(tema,W,e.message.slice(0,300))}await x.close()}));await b.close();
