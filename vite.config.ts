import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// En enda skriptfil, så att appen också går att dela som en fristående HTML-fil.
export default defineConfig({
  plugins: [react()],
  build: { chunkSizeWarningLimit: 2000, rolldownOptions: { output: { codeSplitting: false } } },
})
