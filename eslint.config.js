// ESLint 9 flat config - solo JS, sin TypeScript, sin build step
export default [
  {
    files: ['modules/**/*.js', 'tests/**/*.js', 'scripts/**/*.js'],
    rules: {
      // Errores reales
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'no-undef': 'error',
      'no-console': ['warn', { allow: ['warn', 'error'] }],

      // Estilo - complementa Prettier
      'prefer-const': 'error',
      'no-var': 'error',

      // Regla ADN del proyecto: sin window.X global
      'no-implicit-globals': 'error',
    },
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        // Globals del navegador usados en módulos UI
        document: 'readonly',
        window: 'readonly',
        localStorage: 'readonly',
        navigator: 'readonly',
        location: 'readonly',
        history: 'readonly',
        CustomEvent: 'readonly',
        MutationObserver: 'readonly',
        IntersectionObserver: 'readonly',
        ResizeObserver: 'readonly',
        DOMException: 'readonly',
        queueMicrotask: 'readonly',
        HTMLInputElement: 'readonly',
        HTMLSelectElement: 'readonly',
        KeyboardEvent: 'readonly',
        CSS: 'readonly',
        Event: 'readonly',
        caches: 'readonly',
        // Globals estándar disponibles también fuera del DOM (Node + browser)
        console: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        setInterval: 'readonly',
        clearInterval: 'readonly',
        // Node.js - disponible en tests (Vitest corre en Node)
        process: 'readonly',
        // Web Storage API - accedida vía Storage.prototype en tests
        Storage: 'readonly',
        // Animación y Web Crypto
        requestAnimationFrame: 'readonly',
        cancelAnimationFrame: 'readonly',
        performance: 'readonly',
        crypto: 'readonly',
        // APIs de formularios y fetch
        FormData:   'readonly',
        fetch:      'readonly',
        // Blob, URL y FileReader - usados en config (exportar/importar)
        Blob:         'readonly',
        URL:          'readonly',
        FileReader:   'readonly',
        // Web Notifications API - usada en infra/notificaciones.js
        Notification: 'readonly',
        // Sesión de la nube (NUBE.1): el hash del enlace y el token del correo
        URLSearchParams: 'readonly',
        atob:            'readonly',
        btoa:            'readonly',
        TextEncoder:     'readonly',
        // CSSOM - usada en tests/e2e para medir contraste tras el fundido
        getComputedStyle: 'readonly',
        // El lector de documentos (ADR 228): workers, imagen y cancelación
        Worker:            'readonly',
        createImageBitmap: 'readonly',
        Image:             'readonly',
        AbortController:   'readonly',
        // Los documentos guardados en el teléfono (ADR 228 D10): infra/adjuntos.js
        indexedDB:         'readonly',
        // Node.js - el recibo de prueba de tests/e2e/escaner.test.js
        Buffer:            'readonly',
      },
    },
  },
  {
    ignores: ['node_modules/', 'coverage/'],
  },
];
