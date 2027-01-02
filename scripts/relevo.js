#!/usr/bin/env node
/**
 * relevo.js - Qué está haciendo cada cuenta y qué quedó a medias.
 *
 * Una sesión se puede quedar sin uso en cualquier momento, sin alcanzar a
 * escribir en qué iba. Por eso esto no depende de que se haya despedido: lee lo
 * que ya está en GitHub (los PR abiertos, su última subida, el "Sigue:" de cada
 * avance y su bloque en `docs/RELEVO.md`, tal como está en su rama).
 *
 *   pnpm run relevo          al empezar: todos los frentes
 *   pnpm run relevo 150      para seguir uno: qué lleva y cómo traerlo
 *
 * Las reglas, en `docs/METODO.md`, sección 8.
 */

import { execFileSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Pasado este tiempo sin subir nada, otra cuenta lo sigue sin preguntar. */
export const HORAS_LIBRE = 24;

/** El bloque de `docs/RELEVO.md` que nombra una rama: `{ titulo, texto }`. */
export function bloqueDe(relevo, rama) {
  const trozo = relevo.split(/^(?=##+ )/m).find(t => t.startsWith('### ') && t.includes(`\`${rama}\``));
  if (!trozo) return null;
  const [titulo, ...resto] = trozo.trim().split('\n');
  return { titulo: titulo.slice(4).trim(), texto: resto.join('\n').replace(/\n-{3,}\s*$/, '').trim() };
}

/** Lo que sigue a un rótulo en negrita del bloque: "Siguiente paso", "Se espera". */
export function campo(texto, rotulo) {
  const m = texto?.match(new RegExp(`\\*\\*${rotulo}[^*]*\\*\\*:?\\s*([\\s\\S]*?)(?=\\n- |\\s\\*\\*[A-ZÁÉÍÓÚ]|$)`, 'i'));
  return m ? m[1].replace(/\s+/g, ' ').trim() || null : null;
}

/** El "Sigue:" más reciente. Los mensajes llegan del último al primero. */
export function sigueDe(mensajes) {
  for (const mensaje of mensajes) {
    const m = mensaje.match(/^Sigue:\s*([\s\S]*?)(?=\n\s*\n|\n[A-Z][\w-]+: |(?![\s\S]))/m);
    if (m?.[1].trim()) return m[1].replace(/\s+/g, ' ').trim();
  }
  return null;
}

/**
 * En qué iba. Si lo último que subió es un avance, su "Sigue:" es lo más nuevo;
 * si después cerró una parte, manda el bloque, que se escribió con ese cierre.
 */
export const siguientePaso = (mensajes, bloque) => sigueDe(mensajes.slice(0, 1))
  ?? campo(bloque?.texto, 'Siguiente paso') ?? sigueDe(mensajes);

/** Si otra cuenta lo puede seguir. */
export function situacion(horas, espera) {
  if (horas < HORAS_LIBRE) return 'EN CURSO: no se toca, salvo que el usuario lo pida';
  if (espera) return `ESPERA: ${espera}`;
  return 'LIBRE: se puede seguir';
}

/** Los números de ADR que pidieron dos PR a la vez: `[[numero, [pr, pr]]]`. */
export function adrRepetidos(prs) {
  const porNumero = new Map();
  for (const { number, title } of prs) {
    for (const [, lista] of title.matchAll(/ADR ((?:\d{3}(?:, | y | a )?)+)/g)) {
      for (const n of new Set(lista.match(/\d{3}/g))) porNumero.set(n, [...(porNumero.get(n) ?? []), number]);
    }
  }
  return [...porNumero].filter(([, quienes]) => quienes.length > 1);
}

/** La sección en la que trabajan las cuatro cuentas (`docs/METODO.md`, sección 3). */
export const vamosEn = relevo => relevo.match(/^\*\*Vamos en:\*\*\s*([^.\n]+)/m)?.[1].trim() ?? null;

/** Las viñetas de `docs/APROBADO.md`, con la ventana a la que pertenecen. */
export function aprobadas(texto) {
  let ventana = null;
  return texto.split('\n').flatMap(linea => {
    if (linea.startsWith('## ')) ventana = linea.slice(3).trim();
    return ventana && /^\s*- /.test(linea) ? [{ ventana, texto: linea.replace(/^\s*- /, '').trim() }] : [];
  });
}

/** Lo que una rama escribió ahí y main todavía no tiene. */
export function aprobadoSinUnir(rama, salida, main) {
  const vistas = new Set([salida, main].flatMap(aprobadas).map(v => `${v.ventana}|${v.texto}`));
  return aprobadas(rama).filter(v => !vistas.has(`${v.ventana}|${v.texto}`));
}

/** El bloque de una ventana, buscada por su nombre. */
export function ventanaDe(texto, nombre) {
  const bloque = texto.split(/^(?=## )/m).find(t => t.startsWith('## ') && nombre && t.split('\n')[0].includes(nombre));
  return bloque?.replace(/\n-{3,}\s*$/, '').trim() ?? null;
}

/** Los documentos con las reglas de las cuatro cuentas (`docs/METODO.md`, sección 6). */
export const DE_REGLAS = ['CLAUDE.md', 'docs/OBJETIVO.md', 'docs/METODO.md', 'docs/DISENO.md'];

/** Las líneas que una rama escribió en un documento de reglas y main no tiene. */
export function reglasSinUnir(rama, salida, main) {
  const vistas = new Set([salida, main].flatMap(t => t.split('\n').map(l => l.trim())));
  return rama.split('\n').map(l => l.trim()).filter(l => /^(- |\d+\. |\*\*|\|)/.test(l) && !vistas.has(l));
}

export function haceCuanto(horas) {
  if (horas < 1) return `hace ${Math.max(1, Math.round(horas * 60))} min`;
  if (horas < 48) return `hace ${Math.round(horas)} h`;
  return `hace ${Math.round(horas / 24)} días`;
}

const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const intentar = (fn, si = null) => { try { return fn(); } catch { return si; } };

/** Los PR abiertos: con `gh` y, si no está, sin cuenta (el repo es público). */
async function prsAbiertos() {
  const repo = git('remote', 'get-url', 'origin').match(/([^/:]+\/[^/]+?)(?:\.git)?$/)[1];
  const ruta = `repos/${repo}/pulls?state=open&per_page=100`;
  const conGh = intentar(() => JSON.parse(execFileSync('gh', ['api', ruta], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] })));
  if (conGh) return conGh;
  const r = await fetch(`https://api.github.com/${ruta}`);
  if (!r.ok) throw new Error(`GitHub respondió ${r.status}`);
  return r.json();
}

const verEn = (ref, ruta = 'docs/APROBADO.md') => intentar(() => git('show', `${ref}:${ruta}`), '');

/** Todo lo que se sabe de un PR sin preguntarle a nadie. */
function frente(pr) {
  const rama = pr.head.ref;
  const ref = `origin/${rama}`;
  const registro = git('log', '--no-merges', '--format=%B%x00', `origin/main..${ref}`).split('\0').map(m => m.trim()).filter(Boolean);
  const bloque = bloqueDe(git('show', `${ref}:docs/RELEVO.md`), rama);
  const horas = (Date.now() / 1000 - Number(git('log', '-1', '--format=%ct', ref))) / 3600;
  const base = git('merge-base', 'origin/main', ref);
  const enMain = campo(bloqueDe(git('show', 'origin/main:docs/RELEVO.md'), rama)?.texto, 'Siguiente paso');
  return {
    pr, rama, bloque, enMain, horas, registro,
    sigue: siguientePaso(registro, bloque),
    espera: campo(bloque?.texto, '(?:Se|Lo que se) espera'),
    archivos: git('diff', '--name-only', `origin/main...${ref}`).split('\n').filter(Boolean),
    aprobado: aprobadoSinUnir(verEn(ref), verEn(base), verEn('origin/main')),
    reglas: DE_REGLAS.map(ruta => [ruta, reglasSinUnir(verEn(ref, ruta), verEn(base, ruta), verEn('origin/main', ruta))]).filter(([, r]) => r.length),
    atras: Number(git('rev-list', '--count', `${ref}..origin/main`)),
  };
}

function resumen(f) {
  console.log(`\n#${f.pr.number}  ${f.bloque?.titulo ?? f.pr.title}`);
  console.log(`  ${situacion(f.horas, f.espera)}`);
  console.log(`  Última subida: ${haceCuanto(f.horas)}. Rama: ${f.rama}`);
  console.log(`  Sigue: ${f.sigue ?? 'NO LO DICE. Ver sus avances: pnpm run relevo ' + f.pr.number}`);
  if (f.enMain && f.enMain !== f.sigue) console.log(`  En main dice: ${f.enMain}`);
}

function detalle(f) {
  resumen(f);
  if (f.aprobado.length) console.log(`\nLo aprobado que todavía no está en main:\n${f.aprobado.map(v => `  - ${v.ventana}: ${v.texto}`).join('\n')}`);
  for (const [ruta, r] of f.reglas) console.log(`\nReglas de ${ruta} que main no tiene:\n${r.map(l => `  ${l}`).join('\n')}`);
  if (f.bloque) console.log(`\nSu bloque en el relevo:\n${f.bloque.texto}`);
  console.log(`\nSus avances, del último al primero:\n${f.registro.map(m => `  - ${m.split('\n')[0]}`).join('\n') || '  ninguno'}`);
  console.log(`\nArchivos que lleva cambiados (${f.archivos.length}):\n${f.archivos.map(a => `  ${a}`).join('\n')}`);
  console.log(`\nA main le han entrado ${f.atras} commits desde que salió.`);
  console.log(`\nPara seguirlo:\n  git fetch origin ${f.rama} && git merge --no-edit FETCH_HEAD\n  y un PR en borrador que diga "Continúa el #${f.pr.number}".`);
}

async function principal() {
  const pedido = process.argv.slice(2).find(a => /^#?\d+$/.test(a))?.replace('#', '');
  // Una copia recortada no sabe desde dónde salió cada rama.
  const completa = git('rev-parse', '--is-shallow-repository') === 'true' ? ['--unshallow'] : [];
  git('fetch', '--quiet', '--prune', ...completa, 'origin', '+refs/heads/*:refs/remotes/origin/*');
  const prs = await prsAbiertos();
  // Un PR de un fork no tiene su rama en origin.
  const propios = prs.filter(pr => intentar(() => git('rev-parse', '--verify', `origin/${pr.head.ref}`)));

  if (pedido) {
    const pr = propios.find(p => String(p.number) === pedido);
    if (!pr) throw new Error(`El PR ${pedido} no está abierto.`);
    return detalle(frente(pr));
  }

  const frentes = propios.map(frente).sort((a, b) => a.horas - b.horas);
  const seccion = vamosEn(git('show', 'origin/main:docs/RELEVO.md'));
  console.log(`VAMOS EN: ${seccion ?? 'no lo dice'}. ${frentes.length} frentes abiertos.`);
  frentes.forEach(resumen);

  const nuevas = frentes.flatMap(f => f.aprobado.map(v => ({ ...v, pr: f.pr.number })));
  if (nuevas.length) {
    console.log('\nAPROBADO EN OTRO CHAT Y TODAVÍA NO EN MAIN. Vale igual:');
    for (const v of nuevas) console.log(`  - ${v.ventana} (#${v.pr}): ${v.texto}`);
  }

  const conReglas = frentes.filter(f => f.reglas.length);
  if (conReglas.length) {
    console.log('\nREGLAS CAMBIADAS EN UNA RAMA Y TODAVÍA NO EN MAIN. Van solas y ese día (METODO, 6). Verlas: pnpm run relevo <número>');
    for (const f of conReglas) console.log(`  - #${f.pr.number}: ${f.reglas.map(([ruta, r]) => `${ruta} (${r.length})`).join(', ')}`);
  }

  const avisos = adrRepetidos(prs).map(([n, quienes]) => `El ADR ${n} lo tomaron dos PR: ${quienes.map(q => `#${q}`).join(' y ')}. El que se una de segundo toma otro número.`);
  for (const [i, a] of frentes.entries()) {
    for (const b of frentes.slice(i + 1)) {
      const comunes = a.archivos.filter(x => !x.startsWith('docs/') && !['service-worker.js', 'huellas.js'].includes(x) && b.archivos.includes(x));
      if (comunes.length) avisos.push(`#${a.pr.number} y #${b.pr.number} tocan lo mismo: ${comunes.slice(0, 4).join(', ')}${comunes.length > 4 ? ` y ${comunes.length - 4} más` : ''}.`);
    }
  }
  const conPr = new Set(propios.map(p => p.head.ref));
  const sueltas = git('for-each-ref', '--no-merged=origin/main', '--sort=-committerdate', '--format=%(refname:lstrip=3)|%(committerdate:unix)|%(contents:subject)', 'refs/remotes/origin')
    .split('\n').filter(Boolean).map(l => l.split('|'))
    .map(([rama, t, ...asunto]) => ({ rama, horas: (Date.now() / 1000 - Number(t)) / 3600, asunto: asunto.join('|') }))
    .filter(x => !conPr.has(x.rama) && x.horas < 7 * 24 && git('cherry', 'origin/main', `origin/${x.rama}`).includes('+ '));
  for (const { rama, horas, asunto } of sueltas) avisos.push(`Sin PR abierto y con algo que no está en main: ${rama}, ${haceCuanto(horas)}: "${asunto}".`);

  console.log(avisos.length ? `\nOJO:\n${avisos.map(a => `  - ${a}`).join('\n')}` : '\nNada se cruza.');

  // "Llegue el que llegue, siempre sabe qué tiene que hacer" (el usuario, 2026-12-28).
  const libres = frentes.filter(f => situacion(f.horas, f.espera).startsWith('LIBRE'));
  const ventana = ventanaDe(verEn('origin/main'), seccion);
  if (ventana) console.log(`\nLO APROBADO EN LA VENTANA EN LA QUE VAMOS (las demás, en docs/APROBADO.md):\n${ventana}`);
  console.log('\nQUÉ HACER AHORA, si el usuario no pidió otra cosa:');
  console.log(`  1. Seguir con ${seccion ?? 'la sección que diga docs/RELEVO.md'}, hasta que él diga que quedó satisfecho. No se abre otra.`);
  if (libres.length) console.log(`  2. Si algo quedó a medias, terminarlo: ${libres.map(f => `#${f.pr.number}`).join(', ')}. Primero lo de esa sección. Cómo: pnpm run relevo ${libres[0].pr.number}`);
}

const esPrincipal = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);

if (esPrincipal) {
  principal().catch(e => {
    console.error(`No se pudo leer GitHub: ${e.message}\nLeer a mano docs/RELEVO.md en main y los PR abiertos.`);
    process.exitCode = 1;
  });
}
