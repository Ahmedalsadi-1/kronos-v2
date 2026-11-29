import {createServer} from 'vite';
import react from '@vitejs/plugin-react-swc';
import tailwind from '@tailwindcss/vite';
import svgr from 'vite-plugin-svgr';
import path from 'node:path';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
const repo=path.resolve(root,'../..');
const server=await createServer({configFile:false,root,publicDir:path.join(repo,'public'),cacheDir:path.join(root,'.vite'),
 plugins:[react(),svgr({include:'**/*.svg',svgrOptions:{exportType:'default',ref:true,svgo:false}}),tailwind()],
 resolve:{dedupe:['react','react-dom'],alias:[{find:/^@hermes\/shared$/,replacement:path.join(repo,'frontend/hermes-shared/index.ts')},{find:/^@hermes\/shared\/(.*)/,replacement:path.join(repo,'frontend/hermes-shared/$1')},{find:'@hermes/plugin-sdk',replacement:path.join(repo,'frontend/hermes/sdk/index.ts')},{find:'@hermes',replacement:path.join(repo,'frontend/hermes')},{find:/^@\/(.*)/,replacement:path.join(repo,'frontend/$1')}]},
 server:{host:'127.0.0.1',port:9332,strictPort:true,fs:{allow:[repo]},proxy:{'/history-api':{target:'http://127.0.0.1:9331',headers:{'X-Hermes-Session-Token':fs.existsSync('/tmp/kronos-history-backend-token') ? fs.readFileSync('/tmp/kronos-history-backend-token','utf8') : ''},rewrite:p=>p.replace(/^\/history-api/,'')}}},
 optimizeDeps:{include:['react','react-dom/client','react-router','@tanstack/react-query','@nanostores/react'],entries:['entry.tsx']},
 define:{'process.env.NODE_ENV':JSON.stringify('development')}
});
await server.listen();server.printUrls();
