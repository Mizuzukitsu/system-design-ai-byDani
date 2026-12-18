import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  publicDir: 'src/generated/assets',
  build: { outDir: 'build' },
})
