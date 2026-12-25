import fs from 'node:fs'
import path from 'node:path'
import {strict as assert} from 'node:assert'
import * as asar from '@electron/asar'
import * as ResEdit from 'resedit'
import {execFileSync} from 'node:child_process'
import {getCurrentFuseWire, FuseV1Options} from '@electron/fuses'
const exe = process.argv[2] || '../Ben10-HD-v5.4-Experimental.exe'
const source = process.argv[3] || '../game'
const unpacked = fs.mkdtempSync('vendor/check-')
const product = JSON.parse(fs.readFileSync('app/package.json','utf8'))
const release = product.version.split('-')[0]
const [major,minor,patch] = release.split('.').map(Number)
function checkVersion(file) {
  const image = ResEdit.NtExecutable.from(fs.readFileSync(file), {ignoreCert:true})
  const resources = ResEdit.NtExecutableResource.from(image)
  const versions = ResEdit.Resource.VersionInfo.fromEntries(resources.entries)
  assert(versions.length, file+' has no Windows version information')
  for (const info of versions) {
    for (const kind of ['fileVersion','productVersion']) {
      assert.equal(info.fixedInfo[kind+'MS'],major*65536+minor,file+' version mismatch')
      assert.equal(info.fixedInfo[kind+'LS'],patch*65536,file+' patch mismatch')
    }
    const tables = info.getAllLanguagesForStringValues()
    assert(tables.length,file+' has no product labels')
    for (const table of tables) {
      assert.equal(table.lang,1033,file+' labels must be in English')
      const labels = info.getStringValues(table)
      assert.equal(labels.ProductName,product.productName)
      assert.equal(labels.FileDescription,product.productName)
    }
  }
}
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
    checkVersion(file)
  }
  for(const fn of ['Ben10.exe','ffmpeg.dll','d3dcompiler_47.dll','dxcompiler.dll','icudtl.dat','locales/en-US.pak','resources.pak','resources/app.asar','LICENSE','LICENSES.chromium.html']) {
    execFileSync('cmp',['bundle/'+fn,path.join(folder,fn)])
  }
  assert.deepEqual(fs.readdirSync(path.join(folder,'locales')),['en-US.pak'])
  const html = asar.extractFile(archive,'game/index.html').toString('utf8')
  assert(/<html\s+lang=["']en(?:-US)?["']/i.test(html),'Game language must be English')
  assert(html.includes('<title>'+product.productName+'</title>'),'Window title mismatch')
  const flags = await getCurrentFuseWire(inner)
  assert.equal(flags[FuseV1Options.RunAsNode],48)
  assert.equal(flags[FuseV1Options.OnlyLoadAppFromAsar],49)
  checkTree('app',archive)
  checkTree(source,archive,'game/')
  const archivedFiles = asar.listPackage(archive).filter(name => !asar.statFile(archive,name.slice(1)).files)
  assert.equal(archivedFiles.length,count,'Unexpected extra files in app.asar')
  console.log('Verified '+release+' English x64 launcher, x64 Electron runtime and '+count+' matching app files inside the EXE.')
} finally {
  fs.rmSync(unpacked,{recursive:true,force:true})
}
