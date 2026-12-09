import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  // Relative asset paths, so the same build works at the GitHub Pages project URL
  // (https://<user>.github.io/tb-simulator/), at a site root and under `vite preview`.
  // Set VITE_BASE (e.g. "/tb-simulator/") to use an absolute base instead.
  base: process.env.VITE_BASE ?? './',
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    // the agent-based runs are slow when every core is busy
    testTimeout: 60_000,
    coverage: {
      provider: 'v8',
      include: ['src/model/**/*.ts'],
      exclude: ['src/model/**/*.test.ts'],
      reporter: ['text', 'json-summary'],
    },
  },
})
