import vue from '@vitejs/plugin-vue'
import {defineConfig} from 'vite'

// base './': the built editor runs in any folder
export default defineConfig({base: './', plugins: [vue()]})
