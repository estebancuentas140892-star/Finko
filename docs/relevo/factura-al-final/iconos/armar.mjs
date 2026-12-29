// Arma la pagina para escoger iconos. Uso: node armar.mjs <salida.html>
// Para sumar categorias: agregarlas a LOTES y sus trazos a categorias-2.json (A a F son las opciones 1 a 6; las ultimas tres se ven primero).
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const AQUI = import.meta.dirname;
const { tonosDeMarca } = await import(process.env.FK_TONOS ?? resolve(AQUI, '../../../../modules/infra/tonos.js'));
const P = JSON.parse(readFileSync(resolve(AQUI, 'categorias-2.json')));
// id (no se cambia: guarda lo escogido), nombre, color, los objetos, recomendado y porque
const LOTES = [{ id: 'gastos-1', categorias: [
  ['Mercado', 'Mercado', '#ce6404', ['bolsa', 'carrito', 'canasta', 'canasto', 'piña', 'aguacate'], 4, 'Dice mercado de una. La piña sola podría ser cualquier fruta'],
  ['Restaurantes', 'Restaurantes', '#b8451f', ['pizza', 'cubiertos', 'hamburguesa', 'olla caliente', 'mojarra', 'presa de pollo'], 4, 'Dice comida servida y caliente'],
  ['Café', 'Café', '#603a23', ['taza', 'vaso', 'granos', 'pocillo', 'tinto', 'greca'], 6, 'Casi nadie la usa, y en la casa todos la conocen'],
  ['Antojos', 'Antojos', '#b07a18', ['torta', 'helado', 'dona', 'empanada', 'paleta', 'cholado'], 5, 'El mordisco lo dice todo. La empanada puede parecer un taco'],
  ['Bus', 'Bus, taxi y apps', '#1998cb', ['bus de frente', 'taxi', 'bus de lado', 'chiva', 'paradero', 'cable'], 4, 'Es muy nuestra y se ve de una que lleva gente'],
  ['Moto', 'Moto', '#16426b', ['casco', 'moto de lado', 'moto de frente', 'casco y gafas', 'moto clásica', 'casco de frente'], 5, 'Se ve la moto completa'],
  ['Carro', 'Carro', '#1e59cd', ['carro de frente', 'carro de lado', 'timón', 'clásico', 'redondito', 'campero'], 6, 'De frente no se confunde con la chiva'],
  ['Salud', 'Salud', '#067974', ['botiquín', 'pastillas', 'corazón', 'curita', 'corazón', 'fonendo'], 4, 'Es la figura más simple y se entiende sin pensar'],
] }];
const mz = (h, p) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - p / 100) + 255 * p / 100).toString(16).padStart(2, '0')).join('');
const datos = LOTES.flatMap((l) => l.categorias.map(([id, nombre, color, op, rec, por]) => {
  const t = tonosDeMarca(color);
  return { id, nombre, rec, por, op, tonos: [mz(t.base, 38), mz(t.base, 6), t.hondo, mz(t.base, 14), t.hondo], d: ['A', 'B', 'C', 'D', 'E', 'F'].map((v) => P[v][id]) };
}));
writeFileSync(process.argv[2], readFileSync(resolve(AQUI, 'escoger.html'), 'utf8').replace('/*DATOS*/[]', () => JSON.stringify(datos)));
