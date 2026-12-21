import {build} from 'esbuild'
import {readFileSync as read, writeFileSync as write} from 'node:fs'
const res=await build({stdin:{contents:'import React from "react"; import {createRoot} from "react-dom/client"; import App from "./app/workspace.jsx"; createRoot(document.getElementById("root")).render(<App offline={true}/>);',resolveDir:process.cwd(),loader:'jsx'},bundle:true,minify:true,jsx:'automatic',target:'es2021',format:'iife',define:{'process.env.NODE_ENV':'"production"'},write:false})
const css=['globals','doc-tabs','note-editor','reader','studio','palette','diagram','explorer','desktop'].map(k=>read('app/'+k+'.css','utf8')).join('\n').replace('/dm-sans.woff2','data:font/woff2;base64,'+read('public/dm-sans.woff2').toString('base64'))
const script=res.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const html=`<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>Bestplorer Brain · Offline</title><meta name="viewport" content="width=device-width, initial-scale=1"><style>${css}</style></head><body><div id="root"></div><script>${script}</script><!-- ${read('public/OFL.txt','utf8').replaceAll('--','—')} --></body></html>`
write(process.argv[2]||'Bestplorer-Brain.html',html)
console.log('Standalone bytes',Buffer.byteLength(html))
