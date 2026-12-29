// Arma la pagina para escoger iconos. Uso: node armar.mjs <salida.html>
// Para sumar categorias: agregarlas a LOTES y sus trazos a categorias-2.json (A a I son las opciones 1 a 9; las ultimas tres se ven primero).
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const AQUI = import.meta.dirname;
const { tonosDeMarca } = await import(process.env.FK_TONOS ?? resolve(AQUI, '../../../../modules/infra/tonos.js'));
const P = JSON.parse(readFileSync(resolve(AQUI, 'categorias-2.json')));
// id (no se cambia: guarda lo escogido), nombre, color, los objetos, recomendado y porque
const LOTES = [{ id: 'gastos-1', categorias: [
  ['Mercado', 'Mercado', '#ce6404', ['bolsa', 'carrito', 'canasta', 'canasto', 'piña', 'aguacate', 'puesto de plaza', 'canasto con asa', 'bananos'], 8, 'Dice mercado de una y aguanta bien en pequeño'],
  ['Restaurantes', 'Restaurantes', '#b8451f', ['pizza', 'cubiertos', 'hamburguesa', 'olla caliente', 'mojarra', 'presa de pollo', 'sancocho en leña', 'bandeja', 'pollo asado'], 7, 'Muy de acá, y se entiende que hay comida lista'],
  ['Café', 'Café', '#603a23', ['taza', 'vaso', 'granos', 'pocillo', 'tinto', 'greca', 'greca', 'greca caliente', 'greca y pocillo'], 7, 'Sin adornos es la que mejor se ve en pequeño'],
  ['Antojos', 'Antojos', '#b07a18', ['torta', 'helado', 'dona', 'empanada', 'paleta', 'cholado', 'empanada', 'empanada mordida', 'empanada y ají'], 8, 'El borde repulgado y el mordisco ya no la dejan parecer un taco'],
  ['Bus', 'Bus, taxi y apps', '#1998cb', ['bus de frente', 'taxi', 'bus de lado', 'chiva', 'paradero', 'cable', 'chiva', 'chiva de frente', 'chiva corta'], 7, 'Las tres ventanas y la carga dicen chiva'],
  ['Moto', 'Moto', '#16426b', ['casco', 'moto de lado', 'moto de frente', 'casco y gafas', 'moto clásica', 'casco de frente', 'moto', 'moto con canasto', 'casco'], 7, 'Se ve la moto completa, con menos piezas'],
  ['Carro', 'Carro', '#1e59cd', ['carro de frente', 'carro de lado', 'timón', 'clásico', 'redondito', 'campero', 'yipao', 'campero', 'clásico'], 8, 'El yipao es más nuestro, pero en pequeño parece un camión'],
  ['Salud', 'Salud', '#067974', ['botiquín', 'pastillas', 'corazón', 'curita', 'corazón', 'fonendo', 'curita', 'sábila', 'frasco'], 7, 'La sábila es más nuestra, pero sola parece una mata'],
] }];
const mz = (h, p) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - p / 100) + 255 * p / 100).toString(16).padStart(2, '0')).join('');
const datos = LOTES.flatMap((l) => l.categorias.map(([id, nombre, color, op, rec, por]) => {
  const t = tonosDeMarca(color);
  return { id, nombre, rec, por, op, tonos: [mz(t.base, 38), mz(t.base, 6), t.hondo, mz(t.base, 14), t.hondo], d: [...'ABCDEFGHI'].map((v) => P[v][id]) };
}));
writeFileSync(process.argv[2], readFileSync(resolve(AQUI, 'escoger.html'), 'utf8').replace('/*DATOS*/[]', () => JSON.stringify(datos)));
