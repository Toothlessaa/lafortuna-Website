import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Pre-bundle the libraries used by lazy office routes before the first navigation.
  optimizeDeps: { include: ['recharts', 'docxtemplater', 'pizzip', 'xlsx', 'html2pdf.js'] },
});
