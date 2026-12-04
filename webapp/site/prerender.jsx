import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import Directory from './Directory.jsx';
import {About,Plans} from './CommercePages.jsx';

const pages={about:About,directory:Directory,plans:Plans};
export function renderPublicPage(page){
  const Page=pages[page];
  if(!Page)return undefined;
  return renderToStaticMarkup(<div className="sw"><nav className="sw-wrap pk-static-nav" aria-label="راهنمای پاکت"><a href="/ads">پاکت</a><a href="/about">دربارهٔ پاکت</a><a href="/directory">فهرست خدمات</a><a href="/plans">پلن فروشنده</a></nav><Page/></div>);
}
