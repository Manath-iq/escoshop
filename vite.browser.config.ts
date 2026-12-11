import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
// Frontend-only local mode; this configuration is never used for deployment.
export default defineConfig({plugins:[react()],server:{host:'127.0.0.1',port:5173}});
