import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Relative base: the site works at the root or in a subfolder.
export default defineConfig({
  base: './',
  plugins: [react()],
})
