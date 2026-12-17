import rounds from './playthroughs.mjs'
import guide from './guide.cjs'
import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {deflateSync} from 'fflate'
const bundle=async entry=>(await build({entryPoints:[entry],write:false,bundle:true,format:'iife',minify:true,legalComments:'inline',target:'es2021'})).outputFiles[0].text
const txt=p=>read(p,'utf8'),b64=p=>read(p).toString('base64')
const imgs=['00','01','02','10','11','12'].map(x=>'data:image/jpeg;base64,'+b64('data/'+x+'.jpg'))
const city=Buffer.from(deflateSync(read('data/city.json'),{level:8})).toString('base64')
const addresses=Buffer.from(deflateSync(read('data/addresses.json'),{level:8})).toString('base64')
const packed=p=>Buffer.from(deflateSync(read(p),{level:8})).toString('base64')
const pin={imgs:['00','01','02','10','11','12'].map(x=>'data:image/jpeg;base64,'+b64('pin/'+x+'.jpg')),city:packed('pin/city.json'),addresses:packed('pin/addresses.json')}
const worker=await bundle('src/worker.js')
const js=await bundle('src/main.js')
const covers=['square','district','transit','marsh'].map(x=>'data:image/jpeg;base64,'+b64('data/'+x+'.jpg'))
const css=['styles','game','odds','journal','years','city','sandbox','neighborhoods','forecast','storms','chronicle','howto','lessonFilm','starter'].map(s=>txt('src/'+s+'.css')).join('\n').replace('MANROPE',b64('node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2')).replace('PLEX',b64('node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2'))
// The portable guide keeps its own anchors inside an isolated HTML document.
const inApp=guide.replace(/<a href="Tideway.html[^"]*"[^>]*>[^<]+<\/a>/g,'')
 .replace(/<a [^>]*href="Playthroughs.html"[^>]*>[^<]+<\/a>/g,'')
const handbook=Buffer.from(deflateSync(Buffer.from(inApp))).toString('base64')
// Keep transcripts and local-file captions available without embedding any movies.
const captions=Object.fromEntries(['sandbox','campaign','forecast','missions','walkthrough','teaser'].map(key=>[key,txt('docs/media/'+key+'.vtt')]))
const page=txt('src/index.html').replace('/*css*/',()=>css).replace('/*js*/',()=>`window.payload=${JSON.stringify({imgs,city,worker,addresses,pin,covers,handbook,captions})};\n${js}`.replace(/<\/script/ig,'<\\/script'))
const out=process.argv[2]||'dist'
mkdirSync(out,{recursive:true})
write(out+'/Field-guide.html',guide)
write(out+'/Playthroughs.html',rounds)
const notices=['three','earcut','lucide','fflate','manrope','ibm-plex-mono'].map(name=>name+'\n'+txt('licenses/'+name+'.txt')).join('\n\n')
write(out+'/Tideway.html',page+'\n<!-- Third-party notices\n'+notices.replaceAll('--','- -')+'\n-->')
console.log('Built',out+'/Tideway.html',(page.length/1e6).toFixed(2),'MB')
