/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite'; // 👈 Agregamos el plugin de Tailwind v4
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  // Fusionamos los plugins principales de tu app: React + Tailwind v4
  plugins: [
    react(),
    tailwindcss()
  ],
  server: {
    port: 3000,
  },
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'html', 'lcov'],
      reportsDirectory: './coverage',
      include: ['src/**/*.{js,jsx}'],
      exclude: [
        'src/**/*.stories.{js,jsx}',
        'src/**/*.{test,spec}.{js,jsx}',
        'src/test/**',
        'src/main.jsx',
        'src/stories/**',
        'src/**/App copy.jsx',
      ],
    },
    projects: [
      {
        // Fast, headless component/unit tests (React Testing Library + jsdom).
        extends: true,
        test: {
          name: 'unit',
          environment: 'jsdom',
          globals: true,
          setupFiles: ['./vitest.setup.js'],
          include: ['src/**/*.{test,spec}.{js,jsx}'],
          css: true,
          // Los tests de paneles admin encadenan muchas interacciones; con la
          // suite en paralelo superan a veces los 5 s por defecto.
          testTimeout: 15000,
        },
      },
      {
        // Storybook stories run as tests in a real browser.
        extends: true,
        plugins: [
          storybookTest({
            configDir: path.join(dirname, '.storybook')
          })
        ],
        test: {
          name: 'storybook',
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({}),
            instances: [{
              browser: 'chromium'
            }]
          }
        }
      }
    ]
  }
});