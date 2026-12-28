/**
 * avance.test.js - guardar en GitHub un trabajo a medias sin perder la
 * compuerta 5 (docs/METODO.md, sección 8). Corre los hooks de verdad en un
 * repositorio temporal, con la forma en que se usan: commit a commit.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const RAIZ = process.cwd();
let repo;

/** Sin las variables GIT_* de quien corre la suite: apuntarían a su repositorio. */
const ENTORNO = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(GIT_|FK_)/.test(k)));

const git = (args, env = {}) =>
  execFileSync('git', args, { cwd: repo, stdio: 'pipe', encoding: 'utf-8', env: { ...ENTORNO, ...env } });

function commit(archivo, mensaje, env) {
  const ruta = join(repo, archivo);
  mkdirSync(join(ruta, '..'), { recursive: true });
  writeFileSync(ruta, `// ${mensaje} ${Math.random()}\n`);
  git(['add', archivo]);
  try {
    git(['commit', '-m', mensaje], env);
    return true;
  } catch {
    git(['reset', '-q', '--', archivo]);
    return false;
  }
}

const avance = (archivo, mensaje) => commit(archivo, `${mensaje}\n\nSigue: lo que falta`, { FK_AVANCE: '1' });

/** Lo que deja `pnpm run test:e2e` al salir en verde. */
const sellar = () => execFileSync(process.execPath, ['scripts/e2e-sello.js'], { cwd: repo, stdio: 'pipe', env: ENTORNO });

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), 'finko-avance-'));
  cpSync(join(RAIZ, '.githooks'), join(repo, '.githooks'), { recursive: true });
  for (const f of ['necesita-e2e.js', 'e2e-sello.js']) cpSync(join(RAIZ, 'scripts', f), join(repo, 'scripts', f));
  writeFileSync(join(repo, 'package.json'), '{ "type": "module" }');
  git(['init', '-q', '-b', 'main']);
  git(['config', 'user.name', 'Prueba']);
  git(['config', 'user.email', 'prueba@example.com']);
  git(['config', 'commit.gpgsign', 'false']);
  git(['add', '-A']);
  git(['commit', '-qm', 'chore: base']);
  git(['update-ref', 'refs/remotes/origin/main', 'HEAD']);
  git(['config', 'core.hooksPath', '.githooks']);
  git(['checkout', '-qb', 'claude/trabajo']);
});
afterEach(() => rmSync(repo, { recursive: true, force: true }));

describe('avance a medias', () => {
  it('sin decir que es un avance, tocar la app sigue pidiendo E2E', () => {
    expect(commit('modules/a.js', 'feat(gastos): algo')).toBe(false);
  });

  it('el avance entra en la rama sin E2E', () => {
    expect(avance('modules/a.js', 'wip(gastos): la lista ya se ve')).toBe(true);
  });

  it('en main no entra', () => {
    git(['checkout', '-q', 'main']);
    expect(avance('modules/a.js', 'wip(gastos): algo')).toBe(false);
  });

  it('tiene que llamarse wip', () => {
    expect(avance('modules/a.js', 'feat(gastos): algo')).toBe(false);
  });

  it('el guion largo se bloquea igual', () => {
    writeFileSync(join(repo, 'nota.md'), 'uno \u2014 dos\n');
    git(['add', 'nota.md']);
    expect(() => git(['commit', '-m', 'wip(docs): nota\n\nSigue: nada'], { FK_AVANCE: '1' })).toThrow();
  });
});

describe('cerrar un avance', () => {
  it('un commit de solo documentos pide E2E mientras el avance no se pruebe', () => {
    avance('modules/a.js', 'wip(gastos): la lista ya se ve');
    expect(commit('docs/nota.md', 'docs: cierre')).toBe(false);
    sellar();
    expect(commit('docs/nota.md', 'docs: cierre')).toBe(true);
  });

  it('una vez cerrado, los documentos siguientes no piden nada', () => {
    avance('modules/a.js', 'wip(gastos): la lista ya se ve');
    sellar();
    commit('docs/nota.md', 'docs: cierre');
    rmSync(join(repo, '.e2e-sello.json'));
    expect(commit('docs/otra.md', 'docs: otra')).toBe(true);
  });

  it('un avance de solo documentos no pide E2E', () => {
    avance('docs/nota.md', 'wip(docs): a medias');
    expect(commit('docs/otra.md', 'docs: cierre')).toBe(true);
  });

  it('se reconoce también cuando el avance viene de la rama de la otra cuenta', () => {
    avance('modules/a.js', 'wip(gastos): la lista ya se ve');
    git(['checkout', '-q', '-b', 'claude/otra', 'main']);
    commit('docs/relevo.md', 'docs(relevo): continua el frente');
    git(['merge', '-q', '--no-edit', 'claude/trabajo']);
    expect(commit('docs/nota.md', 'docs: cierre')).toBe(false);
  });
});
