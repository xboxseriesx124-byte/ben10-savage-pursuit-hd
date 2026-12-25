import * as fs from 'node:fs'
import * as path from 'node:path'
import * as asar from '@electron/asar'
import {flipFuses, FuseVersion, FuseV1Options} from '@electron/fuses'
import * as ResEdit from 'resedit'
import {execFileSync} from 'node:child_process'
import './icon.mjs'

const source = path.resolve(process.argv[2] || '../game')
if (!fs.existsSync(path.join(source, 'index.html'))) throw new Error('index.html not found')
const stage = fs.mkdtempSync('vendor/stage-')
fs.cpSync('app', stage, {recursive:true})
fs.cpSync(source, path.join(stage,'game'), {recursive:true})
fs.mkdirSync('bundle/resources', {recursive:true})
await asar.createPackage(stage, 'bundle/resources/app.asar')
fs.rmSync(stage,{force:true,recursive:true})
console.log('ASAR packaged', asar.listPackage('bundle/resources/app.asar').length, 'entries')
if (process.env.ASAR_ONLY) process.exit(0)

const electronArchive = 'vendor/electron-v45.8.2-win32-x64.zip'
const target = 'bundle/Ben10.exe'
if (!fs.existsSync(target) || fs.statSync('Ben10.ico').mtimeMs < fs.statSync('icon.svg').mtimeMs || fs.statSync(target).mtimeMs < Math.max(fs.statSync('hd-prepare.mjs').mtimeMs,fs.statSync('icon.svg').mtimeMs)) {
  execFileSync('unzip', ['-oq',electronArchive,'-x','resources/default_app.asar','-d','bundle'])
  const bin = ResEdit.NtExecutable.from(fs.readFileSync('bundle/electron.exe'),{ignoreCert:true})
  const res = ResEdit.NtExecutableResource.from(bin)
  const icons = ResEdit.Data.IconFile.from(fs.readFileSync('Ben10.ico')).icons.map(i=>i.data)
  for (const group of ResEdit.Resource.IconGroupEntry.fromEntries(res.entries)) {
    ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, group.id, group.lang, icons)
  }
  for (const ver of ResEdit.Resource.VersionInfo.fromEntries(res.entries)) {
    ver.setFileVersion(5,2,0,0,1033)
    ver.setProductVersion(5,2,0,0,1033)
    for(const lang of ver.getAllLanguagesForStringValues()) {
      ver.setStringValues(lang, { FileDescription:'Ben 10 — Savage Pursuit HD 5.2 Experimental', ProductName:'Ben 10 — Savage Pursuit HD 5.2 Experimental',
        InternalName:'Ben10', OriginalFilename:'Ben10.exe', CompanyName:'', LegalCopyright:'Unofficial fan project • Electron' })
    }
    ver.outputToResourceEntries(res.entries)
  }
  res.outputResource(bin)
  fs.writeFileSync(target,Buffer.from(bin.generate()))
  fs.unlinkSync('bundle/electron.exe')
  await flipFuses(target,{
    version:FuseVersion.V1,
    [FuseV1Options.RunAsNode]:false, [FuseV1Options.EnableNodeOptionsEnvironmentVariable]:false,
    [FuseV1Options.EnableNodeCliInspectArguments]:false, [FuseV1Options.OnlyLoadAppFromAsar]:true,
    [FuseV1Options.GrantFileProtocolExtraPrivileges]:false
  })
}
