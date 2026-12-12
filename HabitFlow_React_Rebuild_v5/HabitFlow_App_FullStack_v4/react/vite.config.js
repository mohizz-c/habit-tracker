import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
export default defineConfig({ plugins: [react()], build: { outDir: resolve(__dirname, '../frontend'), emptyOutDir: false, assetsDir: 'assets' }, server: { proxy: { '/api': 'http://localhost:5000' } } });
