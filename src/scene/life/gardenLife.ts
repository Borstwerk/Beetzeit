import { Group, Vector3 } from 'three';
import { noise } from '../layout';
import { Drift } from './drift';
import { Insects } from './insects';
import type { Liveliness } from './lifeAt';
import { BEE, BUTTERFLY, LEAVES, PETALS, SNOW } from './models';
import { scaleOn, type Ground, type VisiblePlants } from './surroundings';
import { Sweat } from './sweat';

const LAWN_SPOTS = 6;
/** Höher landet kein Insekt auf dem Boden. Dort steht eine Hecke oder ein Haus. */
const HIGHEST_LAWN_SPOT = 0.9;
/** Nach einer Pause geht es weiter, statt alles auf einmal nachzuholen. */
const LONGEST_STEP = 0.1;

/** Alles, was sich im Garten von selbst bewegt: Insekten, Blütenblätter, Laub, Schnee und Hitzetropfen. */
export class GardenLife {
  readonly group = new Group();
  private readonly bees = new Insects(BEE);
  private readonly butterflies = new Insects(BUTTERFLY);
  private readonly petals = new Drift(PETALS);
  private readonly leaves = new Drift(LEAVES);
  private readonly snow = new Drift(SNOW);
  private readonly sweat = new Sweat();
  private lawnSpots: readonly Vector3[] = [];
  private isNewPlace = true;
  private time = 0;
  private lastUpdate: number | undefined;

  constructor() {
    this.group.add(this.bees.group, this.butterflies.group, this.sweat.mesh);
    this.group.add(this.petals.mesh, this.leaves.mesh, this.snow.mesh);
  }

  setGround(ground: Ground): void {
    this.isNewPlace = true;
    const { canopies } = ground;
    this.petals.setGround(
      ground,
      canopies.filter(({ shedsPetals }) => shedsPetals),
    );
    this.leaves.setGround(
      ground,
      canopies.filter(({ shedsLeaves }) => shedsLeaves),
    );
    this.snow.setGround(ground);
    for (const swarm of [this.bees, this.butterflies, this.sweat]) swarm.scale = scaleOn(ground);
    this.lawnSpots = Array.from({ length: LAWN_SPOTS }, (_, i) => {
      const x = (noise(i + 0.15) - 0.5) * ground.width * 0.9;
      const z = (noise(i + 0.65) - 0.5) * ground.depth * 0.9;
      return new Vector3(x, ground.heightAt(x, z) + 0.05, z);
    }).filter(({ y }) => y < HIGHEST_LAWN_SPOT);
  }

  setPlants({ tops, blossoms }: VisiblePlants): void {
    // Offene Blüten ziehen an. Blüht nichts, wird überall geschaut.
    const spots = blossoms.length > 0 ? blossoms : tops.map(({ position }) => position);
    for (const insects of [this.bees, this.butterflies]) {
      insects.setSpots([...spots, ...this.lawnSpots]);
      if (this.isNewPlace) insects.scatter();
    }
    this.isNewPlace = false;
    this.sweat.setPlants(tops);
  }

  setLiveliness({ bees, butterflies, petals, leaves, snow, heat }: Liveliness): void {
    this.bees.amount = bees;
    this.butterflies.amount = butterflies;
    this.petals.amount = petals;
    this.leaves.amount = leaves;
    this.snow.amount = snow;
    this.sweat.amount = heat;
  }

  /** `now` in Millisekunden, wie von `requestAnimationFrame`. */
  update(now: number): void {
    const seconds = Math.min(LONGEST_STEP, Math.max(0, now - (this.lastUpdate ?? now)) / 1000);
    this.lastUpdate = now;
    this.time += seconds;
    this.bees.update(seconds, this.time);
    this.butterflies.update(seconds, this.time);
    this.sweat.update(this.time);
    for (const drift of [this.petals, this.leaves, this.snow]) drift.update(this.time);
  }
}
