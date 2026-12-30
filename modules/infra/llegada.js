// Quien abre Finko por primera vez ve el saludo de Tino, no Inicio (ADR 392 D15).
//
// Inicio está escrito en index.html y el navegador lo pinta antes de que
// arranque la app: en un celular se alcanzaba a ver y después saltaba al
// saludo. Este archivo va en el <head>, corre antes de pintar y deja la marca
// `data-llegada` en <html>. Mientras está, se ve el cielo (styles/saludo.css);
// la quita `initOnboarding()` con el saludo ya puesto.
//
// Es un <script> clásico, sin import: un módulo correría después de pintar. Por
// eso repite las dos claves y la regla del tema (`temaElegido`, ui/shell.js).
(function () {
  try {
    const datos = localStorage.getItem('fk_v1');
    // Quien ya usa Finko entra directo. No se lee todo: pesa en un celular económico.
    let nuevo = datos === null || datos.indexOf('"onboarded":false') !== -1;
    // ADR 399 D4: en la primera vez no hay dónde escoger el tema. Un "oscuro"
    // guardado ahí lo puso la hora (ADR 392 D6, hasta el 2026-12-31): se quita.
    let loPusoLaHora = nuevo;
    // Dijo su nombre y cerró antes de decir dónde está su dinero: también vuelve al saludo.
    if (!nuevo && datos.indexOf('"primerUso":{') !== -1) {
      const s = JSON.parse(datos);
      nuevo = !(s.cuentas || []).some(function (c) { return c.activa !== false; }) && Boolean(s.config && s.config.primerUso && !s.config.primerUso.despues);
      loPusoLaHora = nuevo && s.config.primerUsoISO <= '2026-12-31';
    }
    if (!nuevo) return;
    if (loPusoLaHora && localStorage.getItem('fk_theme') === 'dark') localStorage.removeItem('fk_theme');
    const tema = localStorage.getItem('fk_theme');
    const claro = tema === 'light' || (tema !== 'dark' && window.matchMedia('(prefers-color-scheme: light)').matches);
    document.documentElement.dataset.llegada = claro ? 'dia' : 'noche';
  } catch { /* sin permiso para guardar o con datos dañados: abre como siempre */ }
}());
