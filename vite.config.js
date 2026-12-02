import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { devApiProxy } from './vite.devProxy.js'

export default defineConfig({
  plugins: [react(), devApiProxy()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/setupTests.js',
  },
})
