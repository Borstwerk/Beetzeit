import { BoxGeometry, Mesh, MeshBasicMaterial } from 'three';
import type { Area } from '../domain/types';
import type { BedStand } from './bedStand';
import { groundRect, soilLevel } from './layout';

/** Heller Untergrund für die gewählte Stelle. */
export class BedMarker {
  private readonly mesh = new Mesh(
    new BoxGeometry(1, 0.012, 1),
    new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 }),
  );

  constructor() {
    this.hide();
  }

  show(stand: BedStand, area: Area): void {
    const { bed } = stand;
    const { centerX, centerZ, width, depth } = groundRect(bed, area);
    this.mesh.position.set(centerX, soilLevel(bed) + 0.012, centerZ);
    this.mesh.scale.set(width, 1, depth);
    this.mesh.visible = true;
    stand.group.add(this.mesh);
  }

  hide(): void {
    this.mesh.visible = false;
    this.mesh.removeFromParent();
  }
}
