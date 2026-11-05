import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // If another Vite process owns 5173, start on the next free port and print
  // the correct URL instead of leaving the user on an older server instance.
  server: { strictPort: false, port: 5173 },
})
