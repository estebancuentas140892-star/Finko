/** infra/nombre-escrito.js: el servicio que casi se escribió y las mayúsculas en orden (ADR 312). */
import { describe, it, expect } from 'vitest';
import { nombreArreglado, nombreOrdenado, servicioParecido } from '../../modules/infra/nombre-escrito.js';
import { nombreDelServicio } from '../../modules/infra/marcas.js';

describe('un servicio escrito de cualquier forma', () => {
  it.each([['DireCtV', 'DirecTV'], ['direct tv', 'DirecTV'], ['NETFLIX', 'Netflix'], ['movil exito', 'Móvil Éxito'], ['hbo max', 'HBO Max'], ['Crunchirol', 'Crunchyroll']])('%s es %s', (escrito, nombre) => {
    expect(nombreDelServicio(escrito, { fijo: true })).toBe(nombre);
    expect(servicioParecido(escrito)).toBeNull();
  });

  it.each([['Netflx', 'netflix'], ['Netlfix', 'netflix'], ['Direcv', 'directv'], ['Movistarr', 'movistar'], ['Cruncyroll', 'crunchyroll'], ['Kaley Movil', 'kalleymovil']])('%s se parece', (escrito, id) => {
    expect(servicioParecido(escrito)?.id).toBe(id);
  });

  it.each(['Clases de inglés', 'Colegio', 'Arriendo', 'Gimnasio', 'Tito', 'Perro', 'Agua', 'Clara', 'Internet', 'Prima', 'Nevera', 'Seguro del carro', ''])('"%s" no se parece a ninguno', (escrito) => {
    expect(servicioParecido(escrito)).toBeNull();
  });
});

describe('las mayúsculas, en orden', () => {
  it.each([
    ['gimnasio del barrio', 'Gimnasio del barrio'], ['GIMNASIO DEL BARRIO', 'Gimnasio del barrio'], ['gimNaSiO del barrio', 'Gimnasio del barrio'],
    ['  Clases   de inglés ', 'Clases de inglés'], ['SOAT', 'SOAT'], ['SOAT DE LA MOTO', 'SOAT de la moto'], ['Cuota del iPhone', 'Cuota del iPhone'],
    ['ICETEX', 'ICETEX'], ['Plan de TV', 'Plan de TV'], ['Curso de JavaScript', 'Curso de JavaScript'], ['🎂 torta', '🎂 torta'], ['', ''],
  ])('"%s" queda "%s"', (escrito, queda) => {
    expect(nombreOrdenado(escrito)).toBe(queda);
  });
});

describe('nombreArreglado()', () => {
  it.each([['DireCtV', 'DirecTV'], ['netflix', 'Netflix'], ['GIMNASIO DEL BARRIO', 'Gimnasio del barrio'], ['Netflix con mi hermana', 'Netflix con mi hermana'], ['', '']])('"%s" queda "%s"', (escrito, queda) => {
    expect(nombreArreglado(escrito)).toBe(queda);
  });

  it('"Max" es HBO Max solo en un gasto fijo', () => {
    expect(nombreArreglado('Max', { fijo: true })).toBe('HBO Max');
    expect(nombreArreglado('Max')).toBe('Max');
  });
});
