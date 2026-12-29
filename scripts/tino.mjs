#!/usr/bin/env node
/**
 * tino.mjs - De cada dibujo de `assets/tino/*.svg` saca la imagen que muestra
 * la app: el mismo dibujo con luz, volumen y pelo (ADR 325).
 *
 * Uso: node scripts/tino.mjs [pose...]   (sin poses, todas)
 *
 * El SVG es el original y no se toca. Acá se pinta grande y sin fondo;
 * `tino-luz.py` le pone la luz y lo guarda en WebP. Pide Python con numpy,
 * scipy y pillow. Después: `node scripts/huellas.js`.
 */

import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const CARPETA = resolve(import.meta.dirname, '../assets/tino');

/** Lado mayor al pintar. Las escenas donde Tino sale pequeño, más grandes: así el pelo mide lo mismo. */
const LADO = 1200;
const LADO_ESCENA = 1700;
const ESCENAS = new Set(['tino-ataja', 'tino-separa', 'tino-meta-cumplida', 'tino-compartir', 'tino-reserva', 'tino-tranquilo']);

/** Ancho de la imagen final: el doble o el triple de lo que mide en pantalla. */
const ANCHO = 420;
const ANCHO_GRANDE = 760;
const GRANDES = new Set(['tino-saluda', 'tino-anota', 'tino-asomado', 'tino-festeja', 'tino-catalejo', 'tino-grafica', 'tino-piensa', 'tino-carriel', 'tino-despertando', 'tino-foto', 'tino-enredado', 'tino-oreja', 'tino-cierra', 'tino-avion', 'tino-gaste']);
/** Los de las categorías (ADR 339): salen de unos 150 px y son muchos. */
const ANCHO_CATEGORIA = 500;
const CATEGORIAS = new Set(['tino-melena', 'tino-mercado', 'tino-restaurante', 'tino-cafe', 'tino-antojo', 'tino-bus']);

/** La hamaca no la pide ninguna pantalla (LIM.1). */
const pedidas = process.argv.slice(2).map(p => (p === 'tino' ? p : `tino-${p}`));
const dibujos = pedidas.length ? pedidas
  : readdirSync(CARPETA).filter(a => a.endsWith('.svg') && a !== 'tino-hamaca.svg').map(a => a.slice(0, -4));

const temporal = mkdtempSync(join(tmpdir(), 'tino-'));
const navegador = await chromium.launch({ executablePath: process.env.FK_CHROMIUM || undefined });
try {
  for (const dibujo of dibujos) {
    const svg = readFileSync(join(CARPETA, `${dibujo}.svg`), 'utf-8');
    const [, , w, h] = svg.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
    const escala = (ESCENAS.has(dibujo) ? LADO_ESCENA : LADO) / Math.max(w, h);
    const [width, height] = [Math.round(w * escala), Math.round(h * escala)];
    const pagina = await navegador.newPage({ viewport: { width, height } });
    await pagina.setContent(`<body style="margin:0"><img style="display:block;width:${width}px;height:${height}px" src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}">`);
    await pagina.locator('img').evaluate(img => img.decode());
    await pagina.screenshot({ path: join(temporal, `${dibujo}.png`), omitBackground: true });
    await pagina.close();
    execFileSync('python3', [
      resolve(import.meta.dirname, 'tino-luz.py'), join(temporal, `${dibujo}.png`), join(CARPETA, `${dibujo}.webp`),
      String(GRANDES.has(dibujo) ? ANCHO_GRANDE : CATEGORIAS.has(dibujo) ? ANCHO_CATEGORIA : ANCHO),
    ], { stdio: 'inherit' });
  }
} finally {
  await navegador.close();
  rmSync(temporal, { recursive: true, force: true });
}
