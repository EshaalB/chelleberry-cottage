// Run with node tools/qa-backup-audit.mjs. Isolated adapters never access player data.
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import * as cryptoTools from '../src/services/crypto.js'

const code = (await readFile(new URL('../src/services/backup.js', import.meta.url), 'utf8'))
  .replace(/^import .*$/gm, '').replace(/^export /gm, '')
const key = await cryptoTools.newKey()
const data = { diaries: new Map(), entries: new Map(), images: new Map(), kv: new Map() }
const local = new Map([['mhut.sky', '"clear"']])
let fail = false, commits = 0
const context = vm.createContext({
  ...cryptoTools, Blob, Object, Array, Date, Map, Promise, console,
  localStorage: { getItem: n => local.get(n) ?? null, setItem: (n,v) => local.set(n,v), removeItem: n => local.delete(n) },
  db: { get: async (s,id) => data[s].get(id), getAll: async s => [...data[s].values()] },
  flushSaves: async () => {}, upgradeDecor: d => d,
  settings: { get: n => local.has('mhut.' + n) ? JSON.parse(local.get('mhut.' + n)) : undefined },
  secureGet: async (k,n) => data.kv.has(n) ? cryptoTools.decryptJSON(k,data.kv.get(n).enc) : null,
  kvGet: async n => data.kv.get(n)?.value ?? null,
  listDiaries: async () => [], listEntries: async () => [],
  transaction: async (names,mode,write) => {
    const draft = structuredClone(data)
    write(Object.fromEntries(names.map(n => [n, { put: row => draft[n].set(row.id ?? row.key,row) }])))
    if (fail) throw Error('simulated abort')
    Object.assign(data,draft)
    commits++
  },
})
const { restoreBackup, readBackupFile, collectBackup } = vm.runInContext(code + '\n;({restoreBackup, readBackupFile, collectBackup})',context)
const read = d => readBackupFile(new Blob([JSON.stringify(d)]))
const diary = { id:'new', title:'Travel', createdAt:10, updatedAt:12, entries:[{ id:'entry', title:'Day', body:'A walk', createdAt:11, updatedAt:12 }] }
const v1 = { format:'m-hut-backup', version:1, kind:'diary', diaries:[diary] }
data.diaries.set('empty',{ id:'empty', createdAt:10, updatedAt:10 })
await restoreBackup(key,await read(v1))
assert(data.diaries.has('empty'))
assert.equal((await cryptoTools.decryptJSON(key,data.entries.get('entry').enc)).body,'A walk')
assert.equal((await restoreBackup(key,v1)).entries,0)
const bad = { ...v1, diaries:[diary,{...diary,id:'second',entries:{}}] }
await assert.rejects(read(bad))
await assert.rejects(restoreBackup(key,bad))
assert.equal(commits,2)
const full = await collectBackup(key)
full.preferences.sky = 'snow'
full.preferences['look-speed'] = 1.5
full.personal.goals = { active:['drink'], got:{}, done:{}, own:[{id:'g',text:'Test'}] }
full.personal['focus-tasks'] = [{id:'t',text:'Write',done:false}]
full.room.house = { plan:8, doors:{}, loose:{} }
full.diaries = [{...diary,id:'another',entries:[]}]
fail = true
await assert.rejects(restoreBackup(key,await read(full)),/simulated abort/)
assert(!data.diaries.has('another'))
assert.equal(local.get('mhut.sky'),'"clear"')
assert(!local.has('mhut.look-speed'))
fail = false
await restoreBackup(key,await read(full))
const saved = await collectBackup(key)
assert.equal(saved.personal.goals.own[0].text,'Test')
assert.equal(saved.personal['focus-tasks'][0].text,'Write')
assert.equal(saved.preferences.sky,'snow')
assert.equal(saved.room.house.plan,8)
for (const patch of [{room:{desk:{lamp:null}}},{diaries:[{...diary,createdAt:'invalid'}]},{images:[{id:'bad',type:'image/png',data:'???'}]},{preferences:{keys:{use:123}}}]) {
  await assert.rejects(restoreBackup(key,{...full,...patch}))
}
assert.equal(commits,3)
// furniture that was moved or bought, and the coins, go out and come back; damaged ones are refused and change nothing
const sofa = { id:'set-sofa', kind:'set', preset:'sofa', room:'living', x:2.1, y:0, z:3.5, rot:90, scale:1, v:13 }, chair = { ...sofa, id:'d-1', kind:'preset', preset:'armchair', x:4 }, purse = { n:30, day:'2026-12-29', got:['cook'] }
const home = { ...full, room:{ ...full.room, decor:[sofa,chair] }, preferences:{ ...full.preferences, purse } }
await restoreBackup(key,await read(home))
const again = await collectBackup(key), plain = v => JSON.parse(JSON.stringify(v))
assert.deepEqual(plain(again.room.decor),[sofa,chair]); assert.deepEqual(plain(again.preferences.purse),purse)
for (const patch of [{room:{decor:[{...sofa,x:'no'}]}},{room:{decor:[{...sofa,rot:null}]}},{room:{decor:[{...sofa,room:'attic'}]}},{room:{decor:[sofa,sofa]}},{preferences:{purse:{n:-5,got:[]}}},{preferences:{purse:{n:5}}}]) await assert.rejects(read({...home,...patch}))
assert.equal(commits,4)
console.log('Backup regressions passed')
