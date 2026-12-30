// Tercera ronda: Recibi (entra), Preste (va y vuelve), Retire (sale del banco) y Transferi (cruza).
const W='fill="#fff"',K='fill="#000"',k=w=>`fill="none" stroke="#000" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`,w=n=>`fill="none" stroke="#fff" stroke-width="${n}" stroke-linecap="round" stroke-linejoin="round"`;
const hal=n=>`fill="#fff" stroke="#000" stroke-width="${n}" stroke-linejoin="round" paint-order="stroke"`;
const peso=(x,y,s=1,c='#000')=>`<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${c}" stroke-width="2.600" stroke-linecap="round"><path d="M3.900-3.300C3-4.900 1.600-5.300 0-5.300c-2.300 0-4 1-4 2.700C-4 .9 4-.9 4 2.600 4 4.300 2.300 5.300 0 5.300c-1.700 0-3.200-.5-4-2M0-7.800v15.600"/></g>`;
const mon=(x,y,r,s=.8,h=0)=>`<circle cx="${x}" cy="${y}" r="${r}" ${h?hal(h):W}/>${peso(x,y,s)}`;
const bil=(x,y,a,h,t='',n=0)=>`<g transform="${t}"><rect x="${x}" y="${y}" width="${a}" height="${h}" rx="3.500" ${n?hal(n):W}/><circle cx="${x+a/2}" cy="${y+h/2}" r="${Math.min(a,h)*.29}" ${K}/>${a>h?`<circle cx="${x+5}" cy="${y+h/2}" r="1.700" ${K}/><circle cx="${x+a-5}" cy="${y+h/2}" r="1.700" ${K}/>`:`<circle cx="${x+a/2}" cy="${y+5}" r="1.700" ${K}/><circle cx="${x+a/2}" cy="${y+h-5}" r="1.700" ${K}/>`}</g>`;
const cel=(x,y,a,h,t='')=>`<g transform="${t}"><rect x="${x}" y="${y}" width="${a}" height="${h}" rx="5" ${W}/><rect x="${x+4}" y="${y+5.500}" width="${a-8}" height="${h-15}" rx="1.500" ${K}/><path d="M${x+a/2-2.500} ${y+h-4.700}h5" ${k(2.4)}/></g>`;
const palma=t=>`<g transform="${t}"><path d="M1 5h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H1z" ${W}/><path d="M13 7c5-4 10-4 14-1l4 3h9c4 0 4.500 5.500.5 6l11-6c4-2 7 2.500 3.500 5.500L43 24c-2 1.500-4 2-6 2H22c-4 0-6-2-9-3z" ${W}/><path d="M29 15.500h11" ${k(2.4)}/></g>`;
export const R3={
recibi:[
['Sobre con billete',`${bil(13,1,38,34)}<path d="M2 26l30 19 30-19v31a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5z" ${hal(6)}/><path d="M4 60l19-17M60 60L41 43" ${k(2.8)}/>`],
['Billete en tu mano',`${bil(12,2,42,24)}${palma('translate(2 31) scale(1.06 1.12)')}`],
['Al bolsillo de la camisa',`${bil(18,1,28,38)}<path d="M8 25h48a3 3 0 0 1 3 3v17c0 3-1.500 5-4 6.500L34.500 62a5 5 0 0 1-5 0L9 51.500C6.500 50 5 48 5 45V28a3 3 0 0 1 3-3z" ${hal(6)}/><path d="M6 34h52" ${k(2.8)}/><path d="M11 40v4.500c0 1.500.8 2.600 2 3.200L32 56.500l19-8.800c1.200-.6 2-1.700 2-3.200V40" fill="none" stroke="#000" stroke-width="2.600" stroke-dasharray="5 4"/>`],
['Talego de dinero',`<path d="M22 3c3 2 5-1 10-1s7 3 10 1c2-1 4 1 3 3l-5 9H24l-5-9c-1-2 1-4 3-3z" ${W}/><path d="M23 20h18c9 7 17 17 17 27 0 10-7 15-17 15H23C13 62 6 57 6 47c0-10 8-20 17-27z" ${W}/>${peso(32,42,1.7)}`],
['Billete con más',`${bil(2,8,54,34)}<circle cx="47" cy="45" r="19" ${K}/><circle cx="47" cy="45" r="16" ${W}/><path d="M47 37v16M39 45h16" ${k(4.6)}/>`],
],
preste:[
['Yoyó',`<path d="M38 26C38 12 30 11 22 11" ${w(3.6)}/><circle cx="15" cy="9" r="6" ${w(4.6)}/>${mon(38,42,20,1.75)}<path d="M9 32c-4 9-2 19 5 26M3 41c-1 6 0 11 3 16" ${w(3.4)}/>`],
['Apretón de manos',`${mon(32,11,10,.85)}<path d="M0 27l10-3 14 2 6 4-9 8c-2 3 1 6 4 4l9-6 13 12c2 3-1 6-4 4 1 4-3 6-6 3-1 4-5 4-7 1-2 3-6 2-7-1L10 46l-10 1z" ${W}/><path d="M36 28l6-4 12 0 10 3v20l-9 0L37 32.500l-9 6c-3 1-4-1-3-2.500z" ${hal(4)}/>`],
['Billete con fecha',`${bil(1,3,52,32)}<path d="M29 27h31a4 4 0 0 1 4 4v27a4 4 0 0 1-4 4H29a4 4 0 0 1-4-4V31a4 4 0 0 1 4-4z" ${hal(6)}/><path d="M35 23v8M54 23v8" fill="none" stroke="#000" stroke-width="8" stroke-linecap="round"/><path d="M35 23.500v7M54 23.500v7" ${w(4)}/><path d="M29 37h31" ${k(2.8)}/><path d="M37 49l5.500 5.500L53 44" ${k(4.4)}/>`],
['Bumerán',`<path d="M7 9c0-5 5-8 10-6l28 11c4 1.500 6 3.500 7.500 7.500L62 49c2 5-1 10-6 10-3.500 0-6-2-7.500-5L38 32c-1-2-2-3-4-4L12 17c-3-1.500-5-4-5-8z" ${W}/>${peso(42.500,24,1.05)}<path d="M14 7l-3 6M58 52l-6 3" ${k(2.8)}/><path d="M24 58C13 55 7 46 7 33" ${w(4.600)}/><path d="M0 38l7-8 8 7" ${w(4.600)}/><path d="M29 48c-7-1-10-6-11-11" ${w(3.600)}/>`],
['Moneda que vuelve',`${mon(32,33,16,1.35)}<path d="M55 41A25 25 0 1 1 50 15" ${w(6)}/><path d="M54 2v18H36z" ${W} stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`],
],
retire:[
['Cajero de cuerpo entero',`<path d="M14 1h36a4 4 0 0 1 4 4v54a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V5a4 4 0 0 1 4-4z" ${W}/><rect x="16" y="7" width="32" height="15" rx="2" ${K}/>${peso(32,14.500,.72,'#fff')}<g ${K}>${[18,24.500,31].map(x=>`<circle cx="${x+1}" cy="28.500" r="2"/>`).join('')}<rect x="38" y="26.500" width="10" height="4" rx="1.500"/><rect x="14" y="36" width="36" height="5" rx="2.500"/></g>${bil(18.500,38.500,27,20,'',5)}`],
['Tomas el billete',`<path d="M6 1h52a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V5a4 4 0 0 1 4-4z" ${W}/><path d="M12 12h40" ${k(4.6)}/>${bil(18,12,28,34,'',4)}<path d="M11 64V50c0-4 2-7 5-10l8-8c4-4 9 1 6 5l-4 6h16c5 0 5 6.500 1 7 3 1 3 6-1 6.500 1 3-1 7.500-4 7.500z" ${hal(5)}/>`],
['Sale del banco',`<path d="M30 1.500a4 4 0 0 1 4 0l26 12c2.500 1.300 1.800 5-1 5H5c-2.800 0-3.500-3.700-1-5z" ${W}/><circle cx="32" cy="11.500" r="2.800" ${K}/><path d="M7 21.500h9V41H7zM20.500 21.500h7V41h-7zM36.500 21.500h7V41h-7zM48 21.500h9V41h-9z" ${W}/><path d="M3 43.500h58v7H3z" ${W}/>${bil(13,36,38,26,'',6)}`],
['Caja fuerte',`<path d="M7 2h38a5 5 0 0 1 5 5v42a5 5 0 0 1-5 5v5h-9v-5H18v5H9v-5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5z" ${W}/><rect x="8" y="8" width="36" height="40" rx="3" ${k(2.8)}/><circle cx="24" cy="25" r="10" ${K}/><path d="M24 17v16M16 25h16" ${w(3.600)}/><circle cx="24" cy="25" r="4" ${W}/>${bil(27,38,36,23,'',6)}`],
['Fajo de billetes',`<path d="M8 40h48a4 4 0 0 1 4 4v1a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-1a4 4 0 0 1 4-4zM8 52h48a4 4 0 0 1 4 4v1a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-1a4 4 0 0 1 4-4z" ${W}/><rect x="4" y="5" width="56" height="32" rx="5" ${W}/><path d="M23 3h18v60H23z" ${K}/><path d="M26 5h12v32H26zM26 40h12v9H26zM26 52h12v9H26z" ${W}/><circle cx="32" cy="21" r="12.500" ${K}/>${mon(32,21,10.500,.9)}<circle cx="12" cy="21" r="2.500" ${K}/><circle cx="52" cy="21" r="2.500" ${K}/>`],
],
transferi:[
['Celulares que se cruzan',`${cel(1,6,24,52)}${cel(39,6,24,52)}<path d="M13 19h26v-7l14 11-14 11v-7H13zM51 38H25v-7L11 42l14 11v-7h26z" ${hal(5)}/>`],
['La moneda salta',`${cel(2,25,22,38)}${cel(40,25,22,38)}<path d="M12 20C16 9 24 6 32 6s15 3 18.500 10" ${w(4.4)}/><path d="M43 13.500h16l-7 9z" ${W} stroke="#fff" stroke-width="2.500" stroke-linejoin="round"/>${mon(31,10,9.500,.8,5)}`],
['Tarjeta a tarjeta',`<path d="M5 3h31a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4H5a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM28 37h31a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4H28a4 4 0 0 1-4-4V41a4 4 0 0 1 4-4z" ${W}/><path d="M1 11.500h39M24 45.500h39" fill="none" stroke="#000" stroke-width="4.600"/><path d="M7 20.500h8M30 54.500h8" ${k(2.800)}/><path d="M46 9h3c5 0 7 3 7 7v8M18 55h-3c-5 0-7-3-7-7v-8" ${w(4.600)}/><path d="M48.500 23h15L56 32zM.5 41h15L8 32z" ${W} stroke="#fff" stroke-width="2" stroke-linejoin="round"/>`],
['Moneda entre celulares',`${cel(1,9,23,46,'rotate(-9 12 32)')}${cel(40,9,23,46,'rotate(9 52 32)')}${mon(32,32,13,1.05,6)}<path d="M27 3l7 6-7 6M27 49l7 6-7 6" ${w(4.2)}/>`],
['Celular que envía',`${cel(2,1,34,62)}<path d="M12 23h24v-9.500L61 32 36 50.500V41H12z" ${hal(6)}/>${peso(39,32,1.15)}`],
]};
export const REC3={recibi:0,preste:1,retire:1,transferi:1};
