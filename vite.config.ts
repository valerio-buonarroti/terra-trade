import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Su GitHub Actions il "base" viene calcolato dal nome del repository:
//   https://UTENTE.github.io/NOME-REPO/  ->  base = /NOME-REPO/
// In locale (o per i siti utente "UTENTE.github.io") il base e' "/".
const repo = process.env.GITHUB_REPOSITORY ? process.env.GITHUB_REPOSITORY.split('/')[1] : ''
const isUserSite = repo.toLowerCase().endsWith('.github.io')
const base = process.env.GITHUB_ACTIONS && repo && !isUserSite ? `/${repo}/` : '/'

export default defineConfig({
  base,
  plugins: [react()],
  build: { chunkSizeWarningLimit: 2000 },
})
