import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// 对于 GitHub Pages，使用相对路径确保正确加载
export default defineConfig({
  plugins: [vue()],
  base: './', // 使用相对路径，确保在 GitHub Pages 上正常工作
  build: {
    outDir: 'docs',
    emptyOutDir: true,
  },
})
