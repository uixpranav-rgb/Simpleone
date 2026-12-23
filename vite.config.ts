import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { defineConfig } from 'vite'
import cms from './cms/plugin.ts'

export default defineConfig({
  plugins: [react(), tailwindcss(), cms()], // tailwind and cms are only for the local editor at /__cms
  resolve: { alias: { '@': path.resolve(import.meta.dirname) } },
})
