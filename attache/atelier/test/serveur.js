const http=require('http'),fs=require('fs'),p=require('path');const R=p.join(__dirname,'..','site');
const T={html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',webp:'image/webp',woff2:'font/woff2'};
http.createServer((q,s)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u==='/')u='/index.html';
  if(u.startsWith('/_blob/')){s.writeHead(200,{'content-type':'image/webp'});return s.end(fs.readFileSync(R+'/photos/bureau.webp'))}
  if(u==='/faux.html'){return s.writeHead(200,{'content-type':T.html}),s.end(fs.readFileSync(R+'/index.html','utf8').replace('<script src="js/donnees.js">','<script src="/faux-claude.js"></script><script src="js/donnees.js">'))}
  const f=u==='/faux-claude.js'?__dirname+'/faux-claude.js':R+u;if(!fs.existsSync(f)){s.writeHead(404);return s.end()}
  s.writeHead(200,{'content-type':T[f.split('.').pop()]||'text/plain','content-security-policy':"default-src 'self' blob: data:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'"});s.end(fs.readFileSync(f))}).listen(4173,()=>console.log('4173'));
