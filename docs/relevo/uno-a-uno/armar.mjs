/** Arma muestra.html: las tres formas de preguntar uno a uno, en un solo archivo que se toca. `node docs/relevo/uno-a-uno/armar.mjs` */
import { readFileSync, writeFileSync } from 'node:fs';

const raiz = new URL('../../../', import.meta.url);
const index = readFileSync(new URL('index.html', raiz), 'utf8');
const IDS = ['c-maletin', 'c-bolsa', 'c-computador', 'i-home', 'c-regalo', 'c-otros', 'i-agenda', 'i-recurring', 'i-check', 'i-edit', 'i-chevron-right', 'i-x', 'b-bancolombia', 'b-nequi', 'i-saldo', 'i-plus'];
const simbolos = IDS.map((id) => { const s = index.match(new RegExp(`<symbol[^>]*id="${id}"[\\s\\S]*?</symbol>`)); if (!s) throw new Error(id); return s[0]; }).join('');
const letra = readFileSync(new URL('assets/fonts/onest-variable.woff2', raiz)).toString('base64');
const plantilla = readFileSync(new URL('plantilla.html', import.meta.url), 'utf8');
writeFileSync(new URL('muestra.html', import.meta.url), plantilla.replace('<!--SIMBOLOS-->', () => `<svg style="display:none">${simbolos}</svg>`).replace('/*LETRA*/', () => `@font-face{font-family:Onest;font-weight:100 900;src:url(data:font/woff2;base64,${letra}) format("woff2")}`));
