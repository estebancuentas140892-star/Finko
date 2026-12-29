// Arma la pagina para escoger iconos. Uso: node armar.mjs <salida.html>
// Para sumar categorias: agregarlas a LOTES y sus trazos a categorias-2.json (A, B y C son las opciones 1, 2 y 3).
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const AQUI = import.meta.dirname;
const { tonosDeMarca } = await import(process.env.FK_TONOS ?? resolve(AQUI, '../../../../modules/infra/tonos.js'));
const P = JSON.parse(readFileSync(resolve(AQUI, 'categorias-2.json')));
// id (no se cambia: guarda lo escogido), nombre, color, los tres objetos, recomendado y porque
const LOTES = [{ id: 'gastos-1', categorias: [
  ['Mercado', 'Mercado', '#ce6404', ['bolsa', 'carrito', 'canasta'], 2, 'La bolsa también podría ser ropa'],
  ['Restaurantes', 'Restaurantes', '#b8451f', ['pizza', 'cubiertos', 'hamburguesa'], 2, 'La pizza también podría ser un antojo'],
  ['Café', 'Café', '#603a23', ['taza', 'vaso', 'granos'], 1, 'Se reconoce de inmediato'],
  ['Antojos', 'Antojos', '#b07a18', ['torta', 'helado', 'dona'], 2, 'La torta parece un cumpleaños'],
  ['Bus', 'Bus, taxi y apps', '#1998cb', ['bus de frente', 'taxi', 'bus de lado'], 1, 'El bus es lo primero que dice el nombre'],
  ['Moto', 'Moto', '#16426b', ['casco', 'moto de lado', 'moto de frente'], 2, 'Se ve la moto completa'],
  ['Carro', 'Carro', '#1e59cd', ['carro de frente', 'carro de lado', 'timón'], 1, 'Hace pareja con el bus'],
  ['Salud', 'Salud', '#067974', ['botiquín', 'pastillas', 'corazón'], 1, 'Cubre citas, exámenes y remedios'],
] }];
const mz = (h, p) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - p / 100) + 255 * p / 100).toString(16).padStart(2, '0')).join('');
const datos = LOTES.flatMap((l) => l.categorias.map(([id, nombre, color, op, rec, por]) => {
  const t = tonosDeMarca(color);
  return { id, nombre, rec, por, op, tonos: [mz(t.base, 38), mz(t.base, 6), t.hondo, mz(t.base, 14), t.hondo], d: ['A', 'B', 'C'].map((v) => P[v][id]) };
}));
writeFileSync(process.argv[2], readFileSync(resolve(AQUI, 'escoger.html'), 'utf8').replace('/*DATOS*/[]', () => JSON.stringify(datos)));
