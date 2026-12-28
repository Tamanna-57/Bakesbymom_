import { Mesh, MeshStandardMaterial, type BufferGeometry, type Group, type Object3D } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shape } from './people';

/**
 * Joins everything in `root` that never moves and is one plain colour into a single mesh per colour, so a rack of
 * cookies costs a phone one drawing step and not fifty. Whatever is inside `moving` is joined within itself.
 */
export function fuse(root: Group, moving: Object3D[]) {
  root.updateMatrixWorld(true);
  const stops = new Set(moving);
  for (const top of [root, ...moving]) {
    const home = top.matrixWorld.clone().invert();
    const piles = new Map<string, { material: MeshStandardMaterial; pieces: Mesh<BufferGeometry>[] }>();
    const walk = (o: Object3D) => {
      if (o !== top && stops.has(o)) return;
      if (o instanceof Mesh && o !== top && o.material instanceof MeshStandardMaterial) {
        const m = o.material;
        // Pictures, glass and glowing things stay themselves; so do the sculpted parts, whose points are packed
        const plain = !m.map && !m.transparent && !m.emissiveMap && m.emissive.getHex() === 0;
        if (plain && o.geometry.getAttribute('position').array instanceof Float32Array) {
          const key = [m.color.getHexString(), m.roughness, m.metalness, m.side, o.castShadow].join();
          const pile = piles.get(key) ?? { material: m, pieces: [] };
          pile.pieces.push(o);
          piles.set(key, pile);
        }
      }
      o.children.forEach(walk);
    };
    walk(top);
    for (const { material, pieces } of piles.values()) {
      if (pieces.length < 2) continue;
      const joined = mergeGeometries(
        pieces.map((piece) => {
          const g = piece.geometry.index ? piece.geometry.toNonIndexed() : piece.geometry.clone();
          for (const name of Object.keys(g.attributes))
            if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
          return g.applyMatrix4(home.clone().multiply(piece.matrixWorld));
        }),
      );
      const mesh = shape(joined, material);
      mesh.castShadow = pieces[0]!.castShadow;
      for (const piece of pieces) {
        // A piece can hold others (the cat's pupils sit in its eyes), so it is emptied rather than removed
        if (piece.children.length) piece.geometry = emptied(piece);
        else piece.removeFromParent();
      }
      top.add(mesh);
    }
  }
}

function emptied(piece: Mesh<BufferGeometry>) {
  const g = piece.geometry.clone();
  g.setDrawRange(0, 0);
  return g;
}
