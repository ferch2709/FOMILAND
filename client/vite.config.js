import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  envDir: '..',
  // CRÍTICO: solo exponer VITE_*. NUNCA agregar 'SUPABASE_' aquí —
  // expondría SUPABASE_SERVICE_ROLE_KEY al bundle del cliente.
  envPrefix: ['VITE_'],
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          charts: ['recharts'],
          pdf: ['jspdf'],
          'pdf-import': ['pdfjs-dist'],
          'ui-vendor': ['@base-ui-components/react', 'motion', 'sonner', '@number-flow/react'],
          supabase: ['@supabase/supabase-js'],
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': { target: 'http://localhost:3000', changeOrigin: true },
    },
    watch: {
      ignored: ['**/node_modules.nosync/**'],
    },
  },
});
