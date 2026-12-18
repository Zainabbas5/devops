import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  // Loads frontend/.env (git-ignored) so a local override — e.g. when port
  // 5000 is already taken by something else on this machine — doesn't
  // require editing this file. Defaults to 5000, matching backend/.env.
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: `http://localhost:${env.BACKEND_PORT || 5000}`,
          changeOrigin: true,
        },
      },
    },
  }
})
