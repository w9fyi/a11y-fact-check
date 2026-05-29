/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// `base` targets GitHub Pages project hosting at /a11y-fact-check/.
export default defineConfig({
  base: '/a11y-fact-check/',
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    // A concrete origin so jsdom exposes localStorage (opaque origins don't).
    environmentOptions: { jsdom: { url: 'http://localhost/' } },
    setupFiles: './src/test/setup.ts',
    css: false,
  },
})
