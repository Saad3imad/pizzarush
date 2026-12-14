import {buildSync} from 'esbuild'
import {gzipSync} from 'node:zlib'
import {writeFileSync,readFileSync,readdirSync} from 'node:fs'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const compiled=buildSync({stdin:{contents:`
 import * as T from 'three'
 import {station,street,wall,room,pizza} from './src/models'
 import {person,biscuit} from './src/actors'
 import {fresh,stops} from './src/kitchen'
 const root=new T.Group()
 export const figures={
 Street:street(root),Wall:wall(root),Floor:room(root),Chef:person(root,fresh()).actor,Guest:person(root,fresh(),true).actor,Biscuit:biscuit(root).cat,
 ...Object.fromEntries(Object.keys(stops).map(s=>[s,station(root,s)])),
 ...Object.fromEntries([2,4,6,8,10].map(s=>['Pizza state '+s,pizza(root,s)]))}
 `,resolveDir:process.cwd(),loader:'ts'},platform:'node',format:'cjs',bundle:true,external:['three'],write:false})
const result={exports:{}}
new Function('module','exports','require',compiled.outputFiles[0].text)(result,result.exports,require)
const lines=['# Asset register','','## Modeled scene','','Original project work. Sources are editable TypeScript. Use and modify these assets with this game. No separate public asset license is granted. External packs are excluded. Counts are triangles in a generated model, including translucent contact shadows. Instances and hidden layers affect frame totals. The build ships generators, so there is no separate mesh download.','','|Model|Source|Triangles|','|---|---|---:|']
for(const [name,obj] of Object.entries(result.exports.figures)){
 let total=0;obj.traverse(m=>{if(m.isMesh)total+=(m.geometry.index?.count||m.geometry.attributes.position.count)/3})
 lines.push('|'+name+'|src/'+(['Chef','Guest','Biscuit'].includes(name)?'actors':'models')+'.ts|'+total+'|')
}
lines.push('','## Files','','Icons, effects and music are original project assets under the same terms. Sizes are measured bytes, including a separate gzip estimate per file. Audio uses mono 16-bit PCM at 22,050 Hz. The score is a 16-second loop. The maskable export uses an inset emblem. Controls and the emblem are editable vectors in src/marks.tsx. System fonts use the device license and no font files are redistributed.','','|Path|Source|Dimensions or duration|Raw bytes|Gzip bytes|','|---|---|---:|---:|---:|')
for(const file of ['assets/biscuit.svg','assets/icon.png',...readdirSync('web/public').filter(f=>f.endsWith('.png')).map(f=>'web/public/'+f),...readdirSync('assets/sounds').map(f=>'assets/sounds/'+f),'src/marks.tsx','src/models.ts','src/actors.ts']){
 const b=readFileSync(file),audio=file.endsWith('.wav'),code=file.startsWith('src/')
 const size=audio?((b.length-44)/44100).toFixed(2)+' s':file.endsWith('.png')?b.readUInt32BE(16)+' × '+b.readUInt32BE(20):code?'source':'128 × 128 viewBox'
 lines.push('|'+file+'|'+(code?'Editable source':audio?'scripts/sound.mjs':'scripts/icons.mjs')+'|'+size+'|'+b.length+'|'+gzipSync(b).length+'|')
}
lines.push('','## Runtime notices','','Three.js, React, React Native, React Native Web and Expo are MIT licensed. Preserve their copyright and license notices with redistribution. The web build appends notices to the generated HTML. See THIRD_PARTY.txt for core runtime notices. The Expo template license covers its supplied code. Review dependency notices with each release.','')
writeFileSync('ASSETS.md',lines.join('\n'))
const libs=['three','react','react-native','react-native-web','react-dom','expo','expo-gl','expo-audio','expo-router','react-native-svg','react-native-safe-area-context','@react-native-async-storage/async-storage','expo-haptics']
const notices=[]
for(const name of libs){
 const dir='node_modules/'+name
 const file=readdirSync(dir).find(f=>/^licen[sc]e(\.md|\.txt)?$/i.test(f))
 if(file)notices.push(name+'\n'+readFileSync(dir+'/'+file,'utf8'))
}
writeFileSync('THIRD_PARTY.txt',notices.join('\n\n'))
