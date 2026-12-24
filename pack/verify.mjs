import fs from 'node:fs'
import path from 'node:path'
import {strict as assert} from 'node:assert'
import * as asar from '@electron/asar'
import {execFileSync} from 'node:child_process'
import {getCurrentFuseWire, FuseV1Options} from '@electron/fuses'
const exe = process.argv[2] || '../Ben10-HD-v4-Experimental.exe'
const source = process.argv[3] || '../game'
const unpacked = fs.mkdtempSync('vendor/check-')
let count=0
function checkTree(root,archive,prefix='') {
  for (const entry of fs.readdirSync(root,{withFileTypes:true})) {
    const disk = path.join(root,entry.name)
    const key = prefix+entry.name
    if (entry.isDirectory()) checkTree(disk,archive,key+'/')
    if (entry.isFile()){
      assert(fs.readFileSync(disk).equals(asar.extractFile(archive,key)),key+' does not match')
      count++
    }
  }
}
try {
  execFileSync('vendor/seven/usr/lib/7zip/7z',['x','-y','-o'+unpacked,exe])
  const folder = path.join(unpacked,'$PLUGINSDIR','Ben10')
  const inner = path.join(folder,'Ben10.exe')
  const archive = path.join(folder,'resources','app.asar')
  for(const file of [exe,inner]) {
    const header = execFileSync('objdump',['-f',file],{encoding:'utf8'})
    assert(header.includes('pei-x86-64'),file+' is not a Win64 EXE')
  }
  for(const fn of ['Ben10.exe','ffmpeg.dll','d3dcompiler_47.dll','dxcompiler.dll','icudtl.dat','locales/pt-BR.pak','locales/en-US.pak','resources.pak','resources/app.asar','LICENSE','LICENSES.chromium.html']) {
    execFileSync('cmp',['bundle/'+fn,path.join(folder,fn)])
  }
  const flags = await getCurrentFuseWire(inner)
  assert.equal(flags[FuseV1Options.RunAsNode],48)
  assert.equal(flags[FuseV1Options.OnlyLoadAppFromAsar],49)
  checkTree('app',archive)
  checkTree(source,archive,'game/')
  console.log('Verified the x64 launcher, x64 Electron runtime and '+count+' matching app files inside the EXE.')
} finally {
  fs.rmSync(unpacked,{recursive:true,force:true})
}
