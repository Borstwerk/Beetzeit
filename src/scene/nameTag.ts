import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import type { PlantFriend } from '../domain/plantFriend';
import type { Bed } from '../domain/types';
import { groundRect } from './layout';
import { YELLOW_SIGN, createSign } from './sign';

const STAKE_HEIGHT = 0.42;
const STAKE_WIDTH = 0.014;
/** Groß genug, um den Namen auch auf dem Handy zu lesen. */
const PLATE_HEIGHT = 0.19;
/** Längere Namen werden gestaucht. */
const WIDEST = 1.1;
/** Abstand vom vorderen Rand der Fläche. */
const FROM_EDGE = 0.02;

/** Ein Holzstab mit dem Namen der Pflanze, von vorn und von hinten zu lesen. */
export function createNameTag({ nickname, area }: PlantFriend, bed: Bed): Group {
  const { centerX, centerZ, depth } = groundRect(bed, area);
  const stake = new Mesh(
    new BoxGeometry(STAKE_WIDTH, STAKE_HEIGHT, STAKE_WIDTH),
    new MeshStandardMaterial({ color: '#a57c52', roughness: 0.9 }),
  );
  stake.position.y = STAKE_HEIGHT / 2;
  stake.castShadow = true;
  const plates = [1, -1].map((side) => {
    const plate = createSign(nickname, PLATE_HEIGHT, YELLOW_SIGN, WIDEST);
    plate.position.set(0, STAKE_HEIGHT, side * STAKE_WIDTH);
    if (side < 0) plate.rotation.y = Math.PI;
    // Zwischen hohen Nachbarn wäre der Name sonst den halben Sommer lang nicht zu sehen.
    plate.material.depthTest = false;
    plate.renderOrder = 1;
    return plate;
  });
  const tag = new Group();
  tag.add(stake, ...plates);
  tag.position.set(centerX, 0, centerZ + depth / 2 - FROM_EDGE);
  return tag;
}
