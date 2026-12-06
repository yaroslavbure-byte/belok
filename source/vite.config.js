import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
export default defineConfig({ plugins: [react(), viteSingleFile()], base: './', define: { __WEB_VERSION__: process.env.WEB_VERSION || '1' } })
