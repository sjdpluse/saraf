import {defineConfig} from 'vite';
import {copyFileSync} from 'node:fs';
import react from '@vitejs/plugin-react';
import {fileURLToPath} from 'node:url';
const path = value => fileURLToPath(new URL(value,import.meta.url));
export default defineConfig({
  root:path('./site'),envDir:path('./'),publicDir:path('../assets'),
  plugins:[react(),{name:'pages-routes',writeBundle(){copyFileSync(path('./site/_routes.json'),path('../website-dist/_routes.json'))}}],
  define:{__SARAF_NATIVE__:'true',__SARAF_WEBSITE__:'true'},
  build:{assetsInlineLimit:0,outDir:path('../website-dist'),emptyOutDir:true},
});
