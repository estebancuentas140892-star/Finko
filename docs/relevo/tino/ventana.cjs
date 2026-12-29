// La ventana de la muestra sin Tino, a su tamano real (393 x 787, al doble): el tercer adjunto de cada prompt.
// Uso, desde la raiz: node docs/relevo/tino/ventana.cjs <que|gasto|ingreso|prestamo|retiro|transf> <salida.png>
const{chromium}=require('playwright'),path=require('path');
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:393,height:787},deviceScaleFactor:2,hasTouch:true,reducedMotion:'reduce'});
await p.goto('file://'+path.resolve(__dirname,'../factura-al-final/muestra.html'));await p.evaluate(()=>document.fonts.ready);
await p.addStyleTag({content:'.leer .tino{visibility:hidden!important}'});if(process.argv[2]!=='que')await p.locator(`[data-es=${process.argv[2]}]:visible`).first().click();
await p.waitForTimeout(500);await p.screenshot({path:process.argv[3]});await b.close()})()
