// Vite/PostCSS plugin for the website only. Prevent lazily loaded Mini App
// stylesheets from replacing the website's central font families.
export function legacyTypography(){
  return {
    postcssPlugin:'pakat-legacy-typography',
    Once(root){
      const filename=(root.source?.input?.file||'').replaceAll('\\','/');
      if(!filename.includes('/webapp/src/'))return;
      root.walkAtRules('font-face',rule=>rule.remove());
      root.walkAtRules('import',rule=>{if(rule.params.includes('fonts.googleapis.com')||rule.params.includes('peyda-font.css'))rule.remove()});
      root.walkDecls(decl=>{
        if(decl.prop==='--font-fa'||decl.prop==='--font-num'){decl.remove();return}
        if(decl.prop==='font-family'&&decl.value!=='inherit')decl.value='var(--pk-font-family)';
      });
    }
  }
}
