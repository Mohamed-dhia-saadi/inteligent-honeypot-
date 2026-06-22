import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

export default defineConfig({
  plugins: [react(), tailwindcss()],

  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://192.168.1.166:8000',  // ← removed trailing space and slash
        changeOrigin: true,
        secure: false,
      },
      '/admin': {
        target: 'http://192.168.1.166:8000/',  // ← removed trailing space and /admin/
        changeOrigin: true,
      }
    }
  },

  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
})