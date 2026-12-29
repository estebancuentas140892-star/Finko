// Arma la pagina para escoger iconos. Uso: node armar.mjs <salida.html>
// Para sumar categorias: agregarlas a LOTES y sus trazos a categorias-2.json (A a O son las opciones 1 a 15; las ultimas tres se ven primero).
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const AQUI = import.meta.dirname;
const { tonosDeMarca } = await import(process.env.FK_TONOS ?? resolve(AQUI, '../../../../modules/infra/tonos.js'));
const P = JSON.parse(readFileSync(resolve(AQUI, 'categorias-2.json')));
// id (no se cambia: guarda lo escogido), nombre, color, los objetos, recomendado y porque
const LOTES = [{ id: 'gastos-1', categorias: [
  ['Mercado', 'Mercado', '#ce6404', ['bolsa', 'carrito', 'canasta', 'canasto', 'piña', 'aguacate', 'puesto de plaza', 'canasto con asa', 'bananos', 'carreta con sombrilla', 'carreta con fruta', 'puesto de plaza'], 10, 'Fuera de lo común, muy nuestra y clara en pequeño'],
  ['Restaurantes', 'Restaurantes', '#b8451f', ['pizza', 'cubiertos', 'hamburguesa', 'olla caliente', 'mojarra', 'presa de pollo', 'sancocho en leña', 'bandeja', 'pollo asado'], 7, 'Muy de acá, y se entiende que hay comida lista'],
  ['Café', 'Café', '#603a23', ['taza', 'vaso', 'granos', 'pocillo', 'tinto', 'greca', 'greca', 'greca caliente', 'greca y pocillo'], 7, 'Sin adornos es la que mejor se ve en pequeño'],
  ['Antojos', 'Antojos', '#b07a18', ['torta', 'helado', 'dona', 'empanada', 'paleta', 'cholado', 'empanada', 'empanada mordida', 'empanada y ají', 'empanada', 'empanada mordida', 'empanada y ají', 'con ondas', 'con ondas y mordisco', 'con ondas, caliente'], 14, 'Las ondas dicen empanada, y el mordisco, antojo'],
  ['Bus', 'Bus, taxi y apps', '#1998cb', ['bus de frente', 'taxi', 'bus de lado', 'chiva', 'paradero', 'cable', 'chiva', 'chiva de frente', 'chiva corta', 'carga suelta', 'carga amarrada', 'bulto y plátano'], 10, 'Cada bulto se distingue, y la chiva quedó igual'],
  ['Moto', 'Moto', '#16426b', ['casco', 'moto de lado', 'moto de frente', 'casco y gafas', 'moto clásica', 'casco de frente', 'moto', 'moto con canasto', 'casco', 'scooter de lado', 'scooter de frente', 'scooter con maletero'], 10, 'Se reconoce la silueta: puesto en dos niveles, frente en punta y parabrisas'],
  ['Carro', 'Carro', '#1e59cd', ['carro de frente', 'carro de lado', 'timón', 'clásico', 'redondito', 'campero', 'yipao', 'campero', 'clásico'], 8, 'El yipao es más nuestro, pero en pequeño parece un camión'],
  ['Salud', 'Salud', '#067974', ['botiquín', 'pastillas', 'corazón', 'curita', 'corazón', 'fonendo', 'curita', 'sábila', 'frasco', 'carriel botiquín', 'droguería de barrio', 'pomada de la abuela'], 10, 'Es el carriel de Tino con su cruz: muy de acá y fuera de lo común'],
] }];
const mz = (h, p) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - p / 100) + 255 * p / 100).toString(16).padStart(2, '0')).join('');
const datos = LOTES.flatMap((l) => l.categorias.map(([id, nombre, color, op, rec, por]) => {
  const t = tonosDeMarca(color);
  return { id, nombre, rec, por, op, tonos: [mz(t.base, 38), mz(t.base, 6), t.hondo, mz(t.base, 14), t.hondo], d: [...'ABCDEFGHIJKLMNO'].map((v) => P[v][id]).filter(Boolean) };
}));
const FALTAN = ['Salud'];   // van primero
datos.sort((x, y) => FALTAN.includes(y.id) - FALTAN.includes(x.id) || y.op.length - x.op.length);
writeFileSync(process.argv[2], readFileSync(resolve(AQUI, 'escoger.html'), 'utf8').replace('/*DATOS*/[]', () => JSON.stringify(datos)));
