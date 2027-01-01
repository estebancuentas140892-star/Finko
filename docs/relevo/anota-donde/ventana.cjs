const {chromium}=require('playwright'),fs=require('fs');const u=f=>'file:///tmp/a/'+f;
const CUT=785;
// op: hoy | 1 | 2 | 3
function vent({w,h,t,op,n='Laura'}){
 const dia=t=='dia',ch=h<700,cs=`color:${dia?'#0f6b4c':'#f6cf62'}`,ct=`color:${dia?'#0f3d2b':'#fff'}`;
 const nuevo=op!='hoy',ex={320:20,360:24}[w]||0;
 const top=ch?(nuevo?{320:255.5,360:295}[w]-ex:{320:255.5,360:295}[w]):{393:486,430:520,360:417}[w];
 const img=ch?`p${w}${nuevo?'n':'v'}-${t}.png`:`p${w==360?'360m':w}-${t}.png`;
 const s=`<div style="${cs};font-weight:600;`,q=`<div style="${ct};font-weight:700;letter-spacing:-.015em;`;
 const g=`¡Mucho gusto, ${n}!`;let H='',fin=0,foot=0;
 const abs=(y,hh,x)=>`<div class="b" style="top:${y}px;height:${hh}px;${x||''}">`;
 if(ch){ if(!nuevo){const f=w==320?17.5:20;H=abs(0,58)+s+`font-size:${f}px;padding:0 ${w==320?0:36}px 0 ${w==320?0:60}px">${g}</div></div>`;foot=w==320?52:46}
   else{const f=w==320?17:18.5,F=w==320?22:25,y=top+(w==320?14:16);H=abs(y,w==320?52:58)+s+`font-size:${f}px;line-height:1.25">${g}</div>`+q+`font-size:${F}px;line-height:1.2;margin-top:3px">Anota dónde está tu dinero</div></div>`;foot=14}
 }else{const k=w/393;
   if(op=='hoy'){H=abs(0,58)+s+`font-size:${22*(w>400?1:1)}px">${g}</div></div>`+abs(58,36)+q+`font-size:${w>400?28.3:27.9}px;line-height:1.15">Anota dónde está tu dinero</div></div>`;foot=94+70}
   if(op=='1'){const y=66+ (w>400?8:0);H=abs(y,70)+s+`font-size:20px;line-height:1.25">${g}</div>`+q+`font-size:${26.5*k}px;line-height:1.2;margin-top:5px">Anota dónde está tu dinero</div></div>`;foot=y+70+26}
   if(op=='2'){const y=66+(w>400?4:0);H=abs(y,108)+s+`font-size:20px;line-height:1.25">${g}</div>`+q+`font-size:${33*k}px;line-height:1.14;margin-top:5px">Anota dónde<br>está tu dinero</div></div>`;foot=y+108+22}
   if(op=='3'){const y=66+(w>400?4:0);H=abs(y,106,`align-items:flex-start;text-align:left;padding-left:24px;`)+s+`font-size:20px;line-height:1.25">${g}</div>`+q+`font-size:${32*k}px;line-height:1.14;margin-top:5px">Anota dónde<br>está tu dinero</div></div>`;foot=y+106+18}}
 const k=Math.min(.775*w/760,(top-foot)/CUT),W=760*k,L=(w-W)/2,Y=top-CUT*k,Hh=top+34,bw=Math.max(w*1.15,Hh*.86);
 const ti=c=>`<img src="${u(`tino-${t}.png`)}" style="position:absolute;left:${L}px;top:${Y}px;width:${W}px;${c}">`;
 return `<div class="v" style="width:${w}px;height:${h}px"><div style="position:absolute;inset:0 0 auto;height:${Hh}px;background:url(${u(`sin-astro-${t}.webp`)}) 50% 100%/${bw}px auto"></div>${ti('')}
 <div style="position:absolute;top:${top}px;left:0;right:0;bottom:0;border-radius:28px 28px 0 0;background:url(${u(img)}) 0 0/100% 100%;box-shadow:${dia?'0 -7px 16px -2px rgb(38 62 20/.42),0 -2px 4px rgb(38 62 20/.28)':'0 -8px 20px -2px rgb(0 4 8/.85),0 -2px 5px rgb(0 4 8/.6)'}"></div>
 ${ti(`clip-path:polygon(530px 0,760px 0,760px 833px,530px 833px);`.replace(/(\d+)px/g,(m,a)=>a*k+'px'))}
 <img src="${u(`flecha-${t}.png`)}" style="position:absolute;left:0;top:0;width:66px;height:58px;border-radius:0 0 26px 0">${H}</div>`}
function acos({w,h,t}){const a=w==780,lw=a?304:219,dia=t=='dia',y=a?62:60,f=a?[17.5,25]:[14,18.5],hb=f[0]*1.25+f[1]*2.3+4,foot=y+hb+12,k=Math.min(.86*lw/760,(h-foot)/810),W=760*k;
 return `<div class="v" style="width:${w}px;height:${h}px;background:url(${u(`ac${a?'':'2'}-${t}.png`)}) 0 0/100% 100%"><div style="position:absolute;left:0;top:0;width:${lw}px;height:${h}px;overflow:hidden;border-radius:0 28px 28px 0;background:url(${u(`sin-astro-${t}.webp`)}) 50% 100%/${Math.max(lw,h*.86)}px auto"><img src="${u(`tino-${t}.png`)}" style="position:absolute;left:${(lw-W)/2}px;bottom:${-23*k}px;width:${W}px"><img src="${u(`flecha-${t}.png`)}" style="position:absolute;left:0;top:0;width:66px;height:58px;border-radius:0 0 26px 0"><div class="b" style="top:${y}px;height:${hb}px"><div style="color:${dia?'#0f6b4c':'#f6cf62'};font-weight:600;font-size:${f[0]}px;line-height:1.25">¡Mucho gusto, Laura!</div><div style="color:${dia?'#0f3d2b':'#fff'};font-weight:700;letter-spacing:-.015em;font-size:${f[1]}px;line-height:1.15;margin-top:4px">Anota dónde<br>está tu dinero</div></div></div></div>`}
module.exports={vent,acos,async hoja(out,cols,{dsf=2,bg='#f4f0e8',gap=26}={}){const b=await chromium.launch();const p=await b.newPage({deviceScaleFactor:dsf,viewport:{width:2400,height:1200}});
 fs.writeFileSync('/tmp/a/_.html',`<meta charset=utf8><style>@font-face{font-family:Onest;src:url(onest-variable.woff2);font-weight:100 900}body{margin:0;font-family:Onest}#h{display:inline-flex;gap:${gap}px;padding:24px;background:${bg};align-items:flex-start}.c>p{margin:0 0 12px;font-weight:700;font-size:20px;line-height:1.25;color:#1c1c1c;text-align:center}.v{position:relative;overflow:hidden;border-radius:22px;margin:0 auto}.b{position:absolute;left:0;right:0;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;white-space:nowrap}</style><div id=h>${cols.map(c=>`<div class=c><p>${c[0]}</p>${c[1]}</div>`).join('')}</div>`);
 await p.goto('file:///tmp/a/_.html');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(200);
 const r=await p.evaluate(()=>[...document.querySelectorAll('.v')].map(v=>{const V=v.getBoundingClientRect(),i=v.querySelectorAll('img')[0];return [i&&'tino '+Math.round(i.getBoundingClientRect().top-V.top)+' ancho '+Math.round(i.getBoundingClientRect().width),...[...v.querySelectorAll('.b>div')].map(d=>{const R=document.createRange();R.selectNodeContents(d);const a=R.getBoundingClientRect();return [a.left-V.left,V.right-a.right,a.top-V.top,a.bottom-V.top].map(Math.round).join('/')})].join('  ')}));console.log(r.join('\n'));
 await p.locator('#h').screenshot({path:out,type:'jpeg',quality:90});await b.close()}}
