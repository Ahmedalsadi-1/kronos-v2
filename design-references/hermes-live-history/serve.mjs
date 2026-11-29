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
 plugins:[{name:'historical-hermes-alias',enforce:'pre',async resolveId(source,importer){if(!source.startsWith('@hermes/'))return;const match=importer?.match(/\/versions\/([^/]+)\//);const dir=path.join(root,'versions',match?.[1]||'current','frontend');const part=source.slice(8);const dest=part==='shared'?path.join(dir,'hermes-shared/index.ts'):part.startsWith('shared/')?path.join(dir,'hermes-shared',part.slice(7)):part==='plugin-sdk'?path.join(dir,'hermes/sdk/index.ts'):path.join(dir,'hermes',part);return this.resolve(dest,importer,{skipSelf:true});}},react(),svgr({include:'**/*.svg',svgrOptions:{exportType:'default',ref:true,svgo:false}}),tailwind()],
 resolve:{dedupe:['react','react-dom'],alias:[{find:/^@\/(.*)/,replacement:path.join(repo,'frontend/$1')}]},
 server:{host:'127.0.0.1',port:9330,strictPort:true,fs:{allow:[repo]},proxy:{'/history-api':{target:'http://127.0.0.1:9331',headers:{'X-Hermes-Session-Token':fs.readFileSync('/tmp/kronos-history-backend-token','utf8')},rewrite:p=>p.replace(/^\/history-api/,'')}}},
 optimizeDeps:{include:['react','react-dom/client','react-router','@tanstack/react-query','@nanostores/react'],entries:['versions/*/entry.tsx']},
 define:{'process.env.NODE_ENV':JSON.stringify('development')}
});
await server.listen();server.printUrls();
