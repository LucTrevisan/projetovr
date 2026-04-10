import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  server: {
    https: false,
    host: true,
    port: 5173
  },
  build: {
    target: 'es2022',
    outDir: 'dist',
    rollupOptions: {
      output: {
        manualChunks: {
          babylon: ['@babylonjs/core', '@babylonjs/loaders', '@babylonjs/materials', '@babylonjs/gui']
        }
      }
    }
  },
  optimizeDeps: {
    exclude: ['@babylonjs/havok']
  }
})
