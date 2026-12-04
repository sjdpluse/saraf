import {createServer,defineConfig} from 'vite';
import {copyFileSync,readFileSync,writeFileSync} from 'node:fs';
import {publicTitles,privatePages,pageHref,canonicalOrigin,retiredRedirects} from './site/routes.mjs';
import {staticHtml,sitemapXml} from './site/seo.mjs';
import react from '@vitejs/plugin-react';
import {legacyTypography} from './site/legacyTypography.mjs';
import {fileURLToPath} from 'node:url';
const path = value => fileURLToPath(new URL(value,import.meta.url));
export default defineConfig({
  root:path('./site'),envDir:path('./'),publicDir:path('../assets'),
  css:{postcss:{plugins:[legacyTypography()]}},
  plugins:[react(),{name:'pages-routes',async writeBundle(){const out=path('../website-dist/');const html=readFileSync(out+'index.html','utf8');
    copyFileSync(path('./site/_routes.json'),out+'_routes.json');
    const renderer=await createServer({configFile:false,root:path('./'),plugins:[react()],appType:'custom',server:{middlewareMode:true,hmr:false,watch:null}});
    try{
      const {renderPublicPage}=await renderer.ssrLoadModule('/site/prerender.jsx');
      for(const page of [...Object.keys(publicTitles),...privatePages]){
        writeFileSync(out+pageHref(page)+'.html',staticHtml(html,page,renderPublicPage(page)));
      }
    }finally{await renderer.close()}
    writeFileSync(out+'_redirects',retiredRedirects());
    writeFileSync(out+'sitemap.xml',sitemapXml());writeFileSync(out+'robots.txt','User-agent: *\nAllow: /\nSitemap: '+canonicalOrigin+'/sitemap.xml\n')}}],
  define:{__SARAF_NATIVE__:'true',__SARAF_WEBSITE__:'true'},
  build:{assetsInlineLimit:0,outDir:path('../website-dist'),emptyOutDir:true},
});
