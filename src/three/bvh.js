// Pointing at a detailed model means testing it triangle by triangle. A tree of boxes round its triangles, made the first
// time it is pointed at, lets the ray skip nearly all of them (three-mesh-bvh).
import * as THREE from 'three'
import { MeshBVH, acceleratedRaycast } from 'three-mesh-bvh'

const MANY = 500 // below this many triangles, testing each one is quicker than keeping a tree

export function quicken(root) {
  root.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o.morphTargetInfluences) return
    const g = o.geometry, p = g.attributes.position
    if (!p || (g.index?.count ?? p.count) < MANY * 3) return
    if (g.boundsTree) { if (g.userData.treed !== p.version) { g.boundsTree = null; g.userData.live = true } return } // one that moves its own points is tested the plain way from then on: a new tree each time would cost more
    if (g.userData.live) return
    g.boundsTree = new MeshBVH(g, { indirect: true }); g.userData.treed = p.version // indirect: the triangles stay in their order
    if (o.raycast === THREE.Mesh.prototype.raycast) o.raycast = acceleratedRaycast // ones that opt out of pointing stay out
  })
}
