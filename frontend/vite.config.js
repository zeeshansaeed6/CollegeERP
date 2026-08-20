import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/static': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/download_id_card': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/bonafide': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/download_receipt': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/start_attendance': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/train_model': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/capture_face': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/generate_exam_pdf': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/view_document': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
    },
  },
})
