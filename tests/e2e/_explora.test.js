import { test } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const CUENTA = { id: 'bc', nombre: 'Ahorros', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 1_000_000, activa: true, fechaCreacion: '2026-01-01' };
const casos = [
  ['gast', '.nav-item--registrar', 'pago netflix cada quincena 45 mil', '#form-gasto-fijo'],
  ['tesoreria', '[data-action="dictar-abrir"][data-contexto="ingreso"]', 'me pagan el sueldo cada quincena 1.500.000', '#form-ingreso'],
  ['gast', '.nav-item--registrar', 'le debo 300 mil a mi mama', '#form-compromiso'],
  ['gast', '.nav-item--registrar', 'saque un prestamo en Bancolombia de 5 millones a 24 cuotas', '#form-compromiso'],
];
casos.forEach(([sec, btn, frase, formSel], i) => {
  test(i + ' ' + frase, async ({ page }) => {
    test.setTimeout(90000);
    await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
    await page.goto('/#' + sec);
    await page.waitForTimeout(1200);
    await page.locator(btn).first().click();
    await page.waitForTimeout(600);
    const hoja = page.locator('#modal-escaner[data-open]');
    await hoja.locator('#escaner-dictado').fill(frase);
    await hoja.locator('[data-escaner-form-dictado] [type="submit"]').click();
    await page.waitForTimeout(1500);
    const form = page.locator(formSel);
    const ov = page.locator(".modal-overlay[data-open]"); const ids = await ov.locator('[data-preguntas-ir]:not(.add)').evaluateAll(els => els.map(e => e.dataset.preguntasIr));
    for (const id of ids) {
      const fila = ov.locator(`[data-preguntas-ir="${id}"]:not(.add)`).first(); if (!(await fila.isVisible())) { console.log(`### ${i} fila=${id} oculta`); continue; } await fila.click({ timeout: 3000 });
      await page.waitForTimeout(400);
      const en = await form.getAttribute('data-pregunta-actual');
      // pulsar seguir/listo sin cambiar
      const seguir = page.locator('.modal-overlay[data-open] [data-preguntas-seguir]:visible, .modal-overlay[data-open] .preguntas__seguir:visible').first();
      let txt = '';
      if (await seguir.isVisible().catch(() => false)) { txt = await seguir.textContent({ timeout: 2000 }).catch(() => '?'); await seguir.click({ timeout: 3000 }).catch(() => {}); }
      else {
        // elegir otra opción del bloque actual
        const opt = page.locator(`.modal-overlay[data-open] [data-pregunta-id="${en}"] input[type="radio"]:not(:checked)`).first();
        txt = 'elige:' + (await opt.getAttribute('value', { timeout: 2000 }).catch(() => 'nada'));
        await page.locator(`.modal-overlay[data-open] [data-pregunta-id="${en}"] label:has(input[type="radio"]:not(:checked)):visible`).first().tap({ timeout: 3000 }).catch(e => { txt += ' ERR ' + e.message.slice(0, 80); }); await page.waitForTimeout(1500);
      }
      await page.waitForTimeout(400);
      const tras = await form.getAttribute('data-pregunta-actual');
      console.log(`### ${i} fila=${id} -> ${en} [${(txt||'').trim()}] -> ${tras}`);
      if (tras !== 'resumen') { await page.screenshot({ path: `/tmp/p-${i}-${id}.png` }); 
        // volver
        await page.screenshot({ path: `/tmp/p-${i}-${id}.png` }); const pasos = []; for (let k = 0; k < 0 && (await form.getAttribute('data-pregunta-actual')) !== 'resumen'; k++) { pasos.push(await form.getAttribute('data-pregunta-actual')); if (await seguir.isVisible().catch(()=>false)) await seguir.click({ timeout: 3000 }).catch(()=>{}); else { const o = page.locator('.modal-overlay[data-open] [data-pregunta-id="' + pasos.at(-1) + '"] input[type=radio]:checked').first(); await o.evaluate(r => r.closest('label')?.click() ?? r.click()).catch(()=>{}); } await page.waitForTimeout(300); } console.log(`### ${i} cadena tras ${id}: ${pasos.join(' > ')}`);
      }
    }
  });
});
test('dump', async ({ page }) => {
  await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
  await page.goto('/#tesoreria'); await page.waitForTimeout(1200);
  await page.locator('[data-action="dictar-abrir"][data-contexto="ingreso"]').first().click();
  await page.waitForTimeout(600);
  const hoja = page.locator('#modal-escaner[data-open]');
  await hoja.locator('#escaner-dictado').fill('me pagan el sueldo cada quincena 1.500.000');
  await hoja.locator('[data-escaner-form-dictado] [type="submit"]').click();
  await page.waitForTimeout(1500);
  console.log('### DUMP', (await page.locator('#modal-ingreso').innerHTML()).match(/data-preguntas-ir="[^"]+"|class="[^"]*recibo[^"]*"/g)?.slice(0,30).join(' '));
});
