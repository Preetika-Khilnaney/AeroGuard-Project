import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

import path from 'path';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      'child_process': path.resolve(__dirname, 'src/mocks/child_process.js'),
    },
  },
})
