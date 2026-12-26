import assert from 'node:assert/strict'
import {readFileSync as read,readdirSync} from 'node:fs'
import sharp from 'sharp'
const files=readdirSync('.')
for(const f of files.filter(x=>x.endsWith('.svg'))){
 const s=read(f,'utf8')
 assert(!/<(?:text|image|script|foreignObject)|href=|font-family|undefined|NaN/.test(s),f)
 const ids=[...s.matchAll(/ id="([^"]+)"/g)].map(m=>m[1])
 assert.equal(new Set(ids).size,ids.length)
 for(const [,id] of s.matchAll(/url\(#([^)]+)\)/g)) assert(ids.includes(id),f)
 const {data,info}=await sharp(f).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 if(f.startsWith('mark_mono')){
  const rgb=f.includes('white')?[255,255,255]:[143,28,46]
  for(let j=0;j<data.length;j+=4)if(data[j+3]===255)assert(data[j]===rgb[0]&&data[j+1]===rgb[1]&&data[j+2]===rgb[2])
  assert.equal(data[3],0)
 }
 if(f.startsWith('lockup')){
  const m=await sharp(f.replace('.svg','.png')).metadata()
  assert(m.hasAlpha&&m.width===info.width&&m.height===info.height)
  assert.equal(data[3],0)
 }
}
for(const kind of ['flat','3d']){
 const file=n=>'icon_'+kind+'_'+n+'.png'
 for(const n of [16,32,48,180,192,512,1024]){
  const m=await sharp(file(n)).metadata()
  assert(m.width===n&&m.height===n&&m.channels===3)
  if([180,192,512].includes(n))assert(read(file(n)).equals(read((n===180?'apple-touch-icon':'pwa-'+n)+'_'+kind+'.png')))
 }
 const buf=read('favicon_'+kind+'.ico')
 assert.equal(buf.readUInt16LE(4),3)
 for(const [i,n] of [16,32,48].entries()){
  const entry=6+i*16,offset=buf.readUInt32LE(entry+12)
  assert.equal(buf[entry],n)
  assert.equal(buf[entry+1],n)
  assert.equal(buf.readUInt32LE(offset+4),n)
  assert.equal(buf.readUInt32LE(offset+8),2*n)
  const rgb=await sharp(file(n)).raw().toBuffer()
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const a=offset+40+((n-1-y)*n+x)*4,b=(y*n+x)*3
   assert(buf[a]===rgb[b+2]&&buf[a+1]===rgb[b+1]&&buf[a+2]===rgb[b]&&buf[a+3]===255)
  }
 }
}
assert(read('favicon.ico').equals(read('favicon_3d.ico')))
const sheet=await sharp('final_sheet.png').metadata()
assert(sheet.width===2320&&sheet.height===2776)
console.log('Passed SVG references, monochrome inks, lockup transparency, icon sizes, platform copies and six pixel-by-pixel ICO checks.')
