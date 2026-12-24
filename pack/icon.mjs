import {readFileSync, writeFileSync} from 'node:fs'
import {Resvg} from '@resvg/resvg-js'
const svg=readFileSync('icon.svg')
const sizes=[16,24,32,48,64,128,256]
const header=Buffer.alloc(6+sizes.length*16)
header.writeUInt16LE(1,2)
header.writeUInt16LE(sizes.length,4)
let offset=header.length
const frames=sizes.map((s,i)=>{
  const pic=new Resvg(svg,{fitTo:{mode:'width',value:s}}).render()
  const rgba=pic.pixels
  const stride=Math.ceil(s/32)*4
  const frame=Buffer.alloc(40+4*s*s+stride*s)
  frame.writeUInt32LE(40)
  frame.writeUInt32LE(s,4)
  frame.writeUInt32LE(2*s,8)
  frame.writeUInt16LE(1,12)
  frame.writeUInt16LE(32,14)
  frame.writeUInt32LE(s*s*4,20)
  for(let y=0;y<s;y++) for(let x=0;x<s;x++){
    const src=((s-1-y)*s+x)*4
    const dst=40+(y*s+x)*4
    frame[dst]=rgba[src+2]
    frame[dst+1]=rgba[src+1]
    frame[dst+2]=rgba[src]
    frame[dst+3]=rgba[src+3]
    if(!rgba[src+3]) frame[40+4*s*s+stride*y+(x>>3)]|=128>>(x%8)
  }
  const n=i*16+6
  header[n]=header[n+1]=s%256
  header.writeUInt16LE(1,n+4)
  header.writeUInt16LE(32,n+6)
  header.writeUInt32LE(frame.length,n+8)
  header.writeUInt32LE(offset,n+12)
  offset+=frame.length
  return frame
})
writeFileSync('Ben10.ico',Buffer.concat([header,...frames]))
