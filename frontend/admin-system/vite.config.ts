import react from '@vitejs/plugin-react'
import path from 'node:path'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react()],
  resolve:{
    alias:{
      '@':path.resolve(import.meta.dirname,'./src')
    },
  },
  server:{
    port:3000,
    proxy:{
      '/api':{
        target:'http://localhost:8000',
        changeOrigin : true,
        rewrite :(p) => p.replace(/^\/api/,""),
      }
    }
  }
})
