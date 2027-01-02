import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Skollagen ligger i skriptfilen, så att appen fungerar utan nät och som en fristående fil.
export default defineConfig({ plugins: [react()], build: { chunkSizeWarningLimit: 2000 } })
