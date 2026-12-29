import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: '/kg-bus-redesign/',
  devtools: {
    apply: 'serve',
  },
  plugins: [react()],
})