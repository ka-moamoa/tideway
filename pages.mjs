// Rebuild the three self-contained experiences inside the static Pages tree.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
const load=name=>readFileSync('dist/'+name+'.html','utf8')
for(const dir of ['play','guide','rounds'])mkdirSync('docs/'+dir,{recursive:true})
writeFileSync('docs/play/index.html',load('Tideway'))
const routes=s=>s.replaceAll('href="Field-guide.html','href="../guide/').replaceAll('href="Tideway.html','href="../play/').replaceAll('href="Playthroughs.html','href="../rounds/')
writeFileSync('docs/guide/index.html',routes(load('Field-guide')).replace('<nav><b>', '<nav><a href="../">Home</a><b>'))
writeFileSync('docs/rounds/index.html',routes(load('Playthroughs')))
console.log('Pages game, guide and workshop rounds updated.')

