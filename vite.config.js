import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Supports both Vercel (default '/') and GitHub Pages ('/<repo-name>/')
const base = process.env.VITE_BASE_PATH || '/';

export default defineConfig({
  base,
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
