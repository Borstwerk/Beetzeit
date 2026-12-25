import { InstancedMesh, Mesh, MeshBasicMaterial, type Object3D } from 'three';

/** Gibt den Grafikspeicher eines Objekts und aller Teile darin frei. */
export function disposeTree(root: Object3D): void {
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const mesh = object as Mesh;
    mesh.geometry.dispose();
    for (const material of [mesh.material].flat()) {
      if (material instanceof MeshBasicMaterial) material.map?.dispose();
      material.dispose();
    }
    if (object instanceof InstancedMesh) object.dispose();
  });
}
