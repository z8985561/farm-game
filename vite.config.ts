import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// 对于 GitHub Pages，如果仓库名称是 farm-game，基础路径应该是 /farm-game/
// 但如果出现 404，可能是需要相对路径或 /
export default defineConfig({
  plugins: [vue()],
  base: process.env.NODE_ENV === 'production' ? '/farm-game/' : '/',
  build: {
    outDir: 'docs',
    emptyOutDir: true,
  },
})
