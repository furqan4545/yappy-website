import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import path from 'node:path'

export default defineConfig(({ command, mode }) => {
  // Without Google's number nobody can sign in or buy. So the live website is never built without it. On this Mac it is fine.
  if (command === 'build' && process.env.VERCEL && !/^\S+\.apps\.googleusercontent\.com$/.test(loadEnv(mode, import.meta.dirname, 'VITE_').VITE_GOOGLE ?? '')) throw new Error('VITE_GOOGLE is missing. Put the Google client ID (it ends in .apps.googleusercontent.com) into the environment variables of this project on Vercel, then deploy again.')
  return { plugins: [react(), tailwind()], resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } }, build: { assetsInlineLimit: 0, rollupOptions: { input: ['index.html', 'make.html'] } } }
})
