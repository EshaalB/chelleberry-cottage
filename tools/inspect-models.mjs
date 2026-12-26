import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import fs from 'fs'
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS), R='assets-src/polyhaven/'
for(const id of fs.readdirSync(R).filter(f=>!f.includes('.'))){const d=await io.read(R+id+'/'+id+'.gltf'),r=d.getRoot();console.log('*',id,'| mats',r.listMaterials().map(m=>m.getName()+(m.getAlphaMode()!=='OPAQUE'?'('+m.getAlphaMode()+')':'')).join(','),'| ext',r.listExtensionsUsed().map(e=>e.extensionName.slice(14)).join())
 for(const n of r.listNodes()){const me=n.getMesh();if(!me){console.log('   -',n.getName());continue}let t=0,mn=[9,9,9],mx=[-9,-9,-9];for(const p of me.listPrimitives()){t+=(p.getIndices()?.getCount()??0)/3;const a=p.getAttribute('POSITION').getMinNormalized([]),b=p.getAttribute('POSITION').getMaxNormalized([]);for(let i=0;i<3;i++){mn[i]=Math.min(mn[i],a[i]);mx[i]=Math.max(mx[i],b[i])}}
 console.log('   ',n.getName(),t|0,'min',mn.map(v=>v.toFixed(2)).join(),'max',mx.map(v=>v.toFixed(2)).join(),'t',n.getTranslation().map(v=>v.toFixed(2)).join())}}
