import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
// single inlined file so the Android WebView can load it from file:///android_asset
export default defineConfig({ plugins: [react(), viteSingleFile()], base: './', define: { __WEB_VERSION__: process.env.WEB_VERSION || '1', __HER__: process.env.VARIANT === 'her' } })
