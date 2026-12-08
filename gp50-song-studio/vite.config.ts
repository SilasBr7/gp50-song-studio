import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {buildInfo} from './scripts/build-info.ts';
export default defineConfig({plugins:[react()],define:{__BUILD_INFO__:JSON.stringify(buildInfo(process.env))},server:{allowedHosts:['terminal.local'],port:5180,strictPort:true,proxy:{'/api':'http://127.0.0.1:5181'}},build:{target:'es2022'}});

