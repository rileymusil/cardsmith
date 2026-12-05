import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Relative base so the build works from any GitHub Pages project path.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    // Keep React in its own long-cached chunk so game updates re-download less.
    rollupOptions: { output: { manualChunks: (id: string) => (/node_modules\/(react|react-dom|scheduler|zustand)\//.test(id) ? 'vendor' : undefined) } },
  },
})
