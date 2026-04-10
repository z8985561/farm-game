import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  base: '/farm-game/', // GitHub Pages 部署路径
  build: {
    outDir: 'docs', // GitHub Pages 要求输出到 docs 目录
    emptyOutDir: true,
  },
})
