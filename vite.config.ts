import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// base './' để build chạy được ở mọi nơi: Vercel, Netlify, Cloudflare Pages,
// GitHub Pages (subpath) hay Firebase Hosting mà không cần cấu hình lại.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
});
