/**
 * playwright.config.js - E2E / smoke tests de Finko.
 *
 * Corre sobre Chromium headless. Inicia un servidor Python en el puerto
 * 8081 para no interferir con el servidor de desarrollo (8080).
 *
 * Uso:
 *   npm run test:e2e           → corre todos los tests E2E
 *   npm run test:e2e -- --ui   → modo interactivo con UI de Playwright
 */

import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30_000,
  // 1 retry para tests de E2E con timing sensible (SW entre workers paralelos).
  // Los tests de lógica pura no deberían necesitarlo nunca.
  retries: 1,

  use: {
    baseURL: 'http://localhost:8081',
    // Iniciar cada test con localStorage limpio.
    storageState: undefined,
    // ADR 392 D6: quien llega ve claro u oscuro según la hora. Con el celular en
    // oscuro abre siempre igual, corra a la hora que corra; lo de la hora lo
    // prueba `primer-uso.test.js` con su reloj.
    colorScheme: 'dark',
    // IND.1 e IND.2b (ADR 224 y 225): Finko pide el dólar del día y la usura
    // al abrir. Ningún test sale a Frankfurter ni a datos.gov.co de verdad: el
    // que lo necesita lo simula con page.route; el resto falla rápido y la app
    // sigue con lo guardado. Lo mismo con Supabase: el lector con IA pide su
    // sesión sola (ADR 241), y ningún test crea usuarios ni lee con IA de
    // verdad; los de la nube lo simulan con page.route. Sin proxy: detrás de
    // uno (el contenedor de Claude) la regla de abajo no aplica y salen a internet.
    launchOptions: {
      args: ['--host-resolver-rules=MAP api.frankfurter.dev 127.0.0.1, MAP www.datos.gov.co 127.0.0.1, MAP dqfpryvnerbluxmboick.supabase.co 127.0.0.1', '--no-proxy-server'],
    },
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  // Inicia el servidor antes de correr los tests.
  webServer: {
    command: 'python -m http.server 8081',
    url: 'http://localhost:8081',
    reuseExistingServer: true,
    timeout: 15_000,
  },

  reporter: [
    ['list'],
    ['html', { outputFolder: 'coverage/e2e-report', open: 'never' }],
  ],
});
