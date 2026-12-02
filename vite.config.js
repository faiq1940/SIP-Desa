import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
 
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|scheduler)/ },
            { name: 'vendor-gsap', test: /node_modules[\\/]gsap/ },
            { name: 'vendor-motion', test: /node_modules[\\/](motion|framer-motion)/ },
            { name: 'vendor-lenis', test: /node_modules[\\/]lenis/ },
          ],
        },
      },
    },
  },
})
