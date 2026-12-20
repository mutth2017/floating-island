import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const material = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true })
material.userData.shared = true

/**
 * Turns a model made of many coloured meshes into one mesh with colours per corner,
 * so a whole town needs only a few draw calls. The model is used up.
 */
export function bake(model: THREE.Object3D): THREE.Mesh {
  model.updateMatrixWorld(true)
  const parts: THREE.BufferGeometry[] = []
  const used = new Set<{ dispose(): void }>()
  model.traverse(obj => {
    if (!(obj instanceof THREE.Mesh)) return
    const source = obj.geometry as THREE.BufferGeometry
    const part = source.index ? source.toNonIndexed() : source.clone()
    part.applyMatrix4(obj.matrixWorld)
    // Flat shading needs no normals
    for (const name of Object.keys(part.attributes)) if (name !== 'position') part.deleteAttribute(name)
    const { color } = obj.material as THREE.MeshStandardMaterial
    const colors = new Float32Array(part.getAttribute('position').count * 3)
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i)
    part.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    parts.push(part)
    used.add(source).add(obj.material as THREE.Material)
  })
  const merged = mergeGeometries(parts)
  for (const item of [...parts, ...used]) item.dispose()
  return new THREE.Mesh(merged, material)
}
