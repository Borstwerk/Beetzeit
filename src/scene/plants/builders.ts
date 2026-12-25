import { Vector3, type BufferGeometry } from 'three';
import type { GrowthForm } from '../../domain/types';
import type { BlueprintBuilder, PlantBlueprint, PlantDimensions } from './blueprint';
import { GOLDEN_ANGLE, around, ball, blossom, combine, leaf, stem } from './geometryKit';

const WOOD = '#b08a5c';
const BARK = '#7c6248';
const WHITE = '#ffffff';
const GROUND = new Vector3(0, 0, 0);

/** Wiederholt `build` mit Laufnummer und Anteil von 0 (erstes) bis 1 (letztes). */
function repeat<T>(count: number, build: (index: number, t: number) => T): T[] {
  return Array.from({ length: count }, (_, index) => build(index, count > 1 ? index / (count - 1) : 0));
}

/** Frucht, die grün beginnt und in ihrer Endfarbe reift. */
function ripening(
  accent: string | undefined,
  geometry: () => BufferGeometry,
  positions: readonly Vector3[],
): Pick<PlantBlueprint, 'produce'> {
  return accent ? { produce: { geometry: geometry(), positions, ripensTo: accent } } : {};
}

/** Blüte oder Wurzel: hat von Anfang an ihre eigene Farbe. */
function coloured(
  accent: string | undefined,
  geometry: (color: string) => BufferGeometry,
  positions: readonly Vector3[],
): Pick<PlantBlueprint, 'produce'> {
  return accent ? { produce: { geometry: geometry(accent), positions } } : {};
}

/** Offene Blüten. */
function blooming(
  accent: string | undefined,
  geometry: (color: string) => BufferGeometry,
  positions: readonly Vector3[],
): Pick<PlantBlueprint, 'produce'> {
  return accent ? { produce: { geometry: geometry(accent), positions, isBlossom: true } } : {};
}

/** Am Stab gezogen: Tomate, Gurke. */
const staked: BlueprintBuilder = ({ height, spread, foliage, accent }) => {
  const r = spread / 2;
  return {
    foliage: combine([
      stem(GROUND, new Vector3(0, height * 0.95, 0), 0.012, foliage),
      ...repeat(20, (i, t) =>
        leaf({ length: r * (1.15 - 0.55 * t), width: r * 0.62, droop: 0.45 }, foliage, {
          at: new Vector3(0, height * (0.12 + 0.82 * t), 0),
          turn: i * GOLDEN_ANGLE,
          lift: 0.35,
        }),
      ),
    ]),
    support: stem(new Vector3(0.03, 0, 0.03), new Vector3(0.03, height * 1.06, 0.03), 0.011, WOOD),
    ...ripening(
      accent,
      () => ball(0.036, WHITE, 0.92),
      repeat(15, (i, t) => around(i * 2.1 + 0.4, r * 0.42, height * (0.2 + 0.55 * t))),
    ),
  };
};

/** Rankt an der Stange: Stangenbohne, Erbse. */
const climber: BlueprintBuilder = ({ height, spread, foliage, accent }) => {
  const r = Math.max(spread, 0.12) / 2;
  const leafCount = Math.round(10 + height * 9);
  return {
    foliage: combine([
      ...repeat(leafCount, (i, t) =>
        leaf({ length: r * 1.1, width: r * 1.05, droop: 0.4, widestAt: 0.35 }, foliage, {
          at: around(i * 0.9, 0.015, height * (0.03 + 0.95 * t)),
          turn: i * GOLDEN_ANGLE,
          lift: 0.3,
        }),
      ),
    ]),
    support: stem(GROUND, new Vector3(0, height * 1.04, 0), 0.009, WOOD),
    ...ripening(
      accent,
      () => ball(0.011, WHITE, 5, 0),
      repeat(Math.round(leafCount / 3), (i, t) => around(i * 2.4, r * 0.75, height * (0.2 + 0.65 * t))),
    ),
  };
};

/** Buschig verzweigt: Paprika, Kartoffel, Buschbohne. */
const bush: BlueprintBuilder = ({ height, spread, foliage, accent }) => {
  const r = spread / 2;
  const leafCount = spread > 0.3 ? 30 : 13;
  const fruitCount = spread > 0.3 ? 8 : 4;
  return {
    foliage: combine([
      stem(GROUND, new Vector3(0, height * 0.7, 0), 0.008, foliage),
      ...repeat(leafCount, (i, t) =>
        leaf({ length: r * (0.95 - 0.35 * t), width: r * 0.55, droop: 0.3 }, foliage, {
          at: around(i * GOLDEN_ANGLE, r * 0.22 * (1 - t), height * (0.18 + 0.7 * t)),
          turn: i * GOLDEN_ANGLE,
          lift: 0.25 + 0.75 * t,
        }),
      ),
    ]),
    ...ripening(
      accent,
      () => ball(Math.min(0.03, r * 0.16), WHITE, 1.7),
      repeat(fruitCount, (i, t) => around(i * GOLDEN_ANGLE + 0.7, r * 0.62, height * (0.25 + 0.4 * t))),
    ),
  };
};

/** Niedrige Staude, die Früchte hängen am Rand herunter: Erdbeere. */
const berry: BlueprintBuilder = ({ height, spread, foliage, accent }) => {
  const r = spread / 2;
  const trefoils = repeat(9, (i, t) => {
    const angle = i * GOLDEN_ANGLE;
    const tip = around(angle, r * (0.75 - 0.4 * t), height * (0.6 + 0.4 * t));
    const leaflets = [-0.9, 0, 0.9].map((turn) =>
      leaf({ length: r * 0.62, width: r * 0.48, droop: 0.25, widestAt: 0.6 }, foliage, {
        at: tip,
        turn: angle + turn,
        lift: 0.2,
      }),
    );
    return combine([stem(GROUND, tip, 0.003, foliage), ...leaflets]);
  });
  return {
    foliage: combine(trefoils),
    ...ripening(
      accent,
      () => ball(0.017, WHITE, 1.2),
      repeat(6, (i) => around(i * 1.05 + 0.3, r * 1.02, height * (0.16 + 0.1 * (i % 2)))),
    ),
  };
};

/** Strauch mit holzigen Ästen. Die Äste bleiben, wenn das Laub fällt: Beerensträucher. */
const shrub: BlueprintBuilder = ({ height, spread, foliage, accent }) => {
  const r = spread / 2;
  const branches = repeat(7, (i) => {
    const angle = i * GOLDEN_ANGLE;
    const reach = i === 0 ? 0.12 : 0.72;
    return {
      root: around(angle, r * 0.08, 0),
      fork: around(angle, r * reach * 0.5, height * 0.55),
      tip: around(angle + 0.25, r * reach, height * (0.86 + 0.12 * Math.cos(i * 2))),
    };
  });
  const twigs = branches.flatMap(({ fork, tip }, i) =>
    [0.35, 0.75].map((t, side) => {
      const from = fork.clone().lerp(tip, t);
      const offset = around(i * GOLDEN_ANGLE + (side ? 1.3 : -1.3), r * 0.3, height * 0.1);
      return { from, to: from.clone().add(offset) };
    }),
  );
  const along = [
    ...branches.map(({ root, fork }) => [root.clone().lerp(fork, 0.45), fork] as const),
    ...branches.map(({ fork, tip }) => [fork, tip] as const),
    ...twigs.map(({ from, to }) => [from, to] as const),
  ];
  const leafLength = Math.min(0.11, r * 0.36);
  return {
    foliage: combine(
      // Erst die Blätter am Ansatz aller Zweige, zuletzt die Spitzen: So lichtet sich der Strauch gleichmäßig.
      repeat(6, (i, t) =>
        along.map(([from, to], branch) =>
          leaf({ length: leafLength, width: leafLength * 0.75, droop: 0.3, widestAt: 0.5 }, foliage, {
            at: from.clone().lerp(to, 0.08 + 0.92 * t),
            turn: (branch * 3 + i) * GOLDEN_ANGLE,
            lift: 0.35,
          }),
        ),
      ).flat(),
    ),
    branches: combine([
      ...branches.flatMap(({ root, fork, tip }) => [
        stem(root, fork, 0.011, BARK),
        stem(fork, tip, 0.008, BARK),
      ]),
      ...twigs.map(({ from, to }) => stem(from, to, 0.005, BARK)),
    ]),
    ...ripening(
      accent,
      () => ball(0.016, WHITE, 1.1),
      along.flatMap(([from, to]) =>
        [0.45, 0.9].map((t) =>
          from
            .clone()
            .lerp(to, t)
            .add(new Vector3(0.02, -0.035, 0.015)),
        ),
      ),
    ),
  };
};

/** Große Blätter auf langen Stielen, Früchte am Boden: Zucchini, Kürbis. */
const sprawling: BlueprintBuilder = ({ height, spread, foliage, accent }) => {
  const r = spread / 2;
  const leaves = repeat(15, (i, t) => {
    const angle = i * GOLDEN_ANGLE;
    const tip = around(angle, r * (0.3 + 0.42 * t), height * (0.95 - 0.35 * t));
    return combine([
      stem(GROUND, tip, 0.008, foliage),
      leaf({ length: r * 0.62, width: r * 0.66, droop: 0.35, widestAt: 0.4 }, foliage, {
        at: tip.clone().multiplyScalar(0.88),
        turn: angle,
        lift: 0.1,
      }),
    ]);
  });
  const fruitSize = Math.min(0.1, r * 0.2);
  return {
    foliage: combine(leaves),
    ...ripening(
      accent,
      () => ball(fruitSize, WHITE, 0.8),
      repeat(4, (i) => around(i * 1.75 + 0.9, r * 0.72, fruitSize * 0.8)),
    ),
  };
};

/** Fester Kopf in äußeren Blättern: Kohl, Kopfsalat. */
const head: BlueprintBuilder = ({ height, spread, foliage, accent }) => {
  const r = spread / 2;
  const headRadius = r * 0.52;
  return {
    foliage: combine(
      repeat(17, (i, t) =>
        leaf({ length: r * (1.05 - 0.4 * t), width: r * 0.85, droop: 0.12, widestAt: 0.65 }, foliage, {
          at: new Vector3(0, height * 0.08 * (1 + t), 0),
          turn: i * GOLDEN_ANGLE,
          lift: 0.3 + 0.85 * t,
        }),
      ),
    ),
    ...coloured(accent, (color) => ball(headRadius, color, Math.min(1.7, (height * 0.42) / headRadius), 2), [
      new Vector3(0, height * 0.42, 0),
    ]),
  };
};

/** Blätter direkt aus dem Boden: Salat, Spinat, Radieschen, Rote Bete. */
const rosette: BlueprintBuilder = ({ height, spread, foliage, accent }) => {
  const r = Math.max(spread, 0.1) / 2;
  const length = Math.hypot(height, r) * 0.95;
  const rootRadius = Math.min(0.045, r * 0.42);
  return {
    foliage: combine(
      repeat(10, (i, t) =>
        leaf(
          { length: length * (0.8 + 0.25 * t), width: length * 0.36, droop: 0.22, widestAt: 0.68 },
          foliage,
          {
            at: new Vector3(0, accent ? rootRadius : 0, 0),
            turn: i * GOLDEN_ANGLE,
            lift: Math.atan2(height, r) * (0.62 + 0.45 * t),
          },
        ),
      ),
    ),
    ...coloured(accent, (color) => ball(rootRadius, color), [new Vector3(0, rootRadius * 0.55, 0)]),
  };
};

/** Große Blätter auf kräftigen, farbigen Stielen: Rhabarber, Mangold. */
const leafStalks: BlueprintBuilder = ({ height, spread, foliage, accent = foliage }) => {
  const r = spread / 2;
  const length = Math.max(r * 0.95, height * 0.42);
  const blade = { length, width: length * 0.86, droop: 0.35, widestAt: 0.4 };
  return {
    foliage: combine(
      repeat(9, (i, t) => {
        const angle = i * GOLDEN_ANGLE;
        const tip = around(angle, r * (0.62 - 0.4 * t), height * (0.5 + 0.35 * t));
        return combine([
          stem(around(angle, r * 0.06, 0), tip, height * 0.018, accent),
          leaf(blade, foliage, { at: tip, turn: angle, lift: 0.3 + 0.5 * t }),
        ]);
      }),
    ),
  };
};

/** Feines, gefiedertes Laub: Möhre, Dill, Petersilie. */
const feathery: BlueprintBuilder = ({ height, spread, foliage, accent }) => {
  const r = Math.max(spread, 0.11) / 2;
  const fronds = repeat(7, (i) => {
    const angle = i * GOLDEN_ANGLE;
    const tip = around(angle, r * 0.85, height * (0.78 + 0.22 * Math.sin(i * 1.7)));
    const leaflets = repeat(7, (j, t) =>
      leaf({ length: height * 0.17 * (1.15 - 0.6 * t), width: height * 0.045, droop: 0.2 }, foliage, {
        at: tip.clone().multiplyScalar(0.4 + 0.58 * t),
        turn: angle + (j % 2 ? 0.95 : -0.95),
        lift: 0.55,
      }),
    );
    return combine([stem(GROUND, tip, 0.0035, foliage), ...leaflets]);
  });
  const rootRadius = Math.min(0.03, r * 0.35);
  return {
    foliage: combine(fronds),
    ...coloured(accent, (color) => ball(rootRadius, color, 0.8), [new Vector3(0, rootRadius * 0.3, 0)]),
  };
};

/** Schmale, aufrechte Blätter: Zwiebel, Lauch, Schnittlauch. */
const grassy: BlueprintBuilder = ({ height, spread, foliage, accent }) => {
  const r = Math.max(spread, 0.05) / 2;
  const bulbRadius = Math.min(0.032, r * 0.6);
  return {
    foliage: combine(
      repeat(8, (i, t) =>
        leaf({ length: height * (0.8 + 0.25 * t), width: 0.022, droop: 0.12, widestAt: 0.3 }, foliage, {
          turn: i * GOLDEN_ANGLE,
          lift: 1.12 + 0.36 * t,
        }),
      ),
    ),
    ...coloured(accent, (color) => ball(bulbRadius, color, 1.05), [new Vector3(0, bulbRadius * 0.4, 0)]),
  };
};

const corn: BlueprintBuilder = ({ height, spread, foliage, accent }) => ({
  foliage: combine([
    stem(GROUND, new Vector3(0, height, 0), 0.014, foliage),
    ...repeat(11, (i, t) =>
      leaf({ length: spread * 1.15, width: 0.075, droop: 0.65, widestAt: 0.35 }, foliage, {
        at: new Vector3(0, height * (0.12 + 0.75 * t), 0),
        turn: i * Math.PI + i * 0.25,
        lift: 0.85,
      }),
    ),
  ]),
  ...ripening(accent, () => ball(0.032, WHITE, 3), [
    around(0.6, 0.05, height * 0.48),
    around(3.6, 0.05, height * 0.56),
  ]),
});

/** Blattschopf auf einem Strunk: Brokkoli, Grünkohl, Rosenkohl. */
const stalk: BlueprintBuilder = ({ height, spread, foliage, accent }) => {
  const r = spread / 2;
  return {
    foliage: combine([
      stem(GROUND, new Vector3(0, height * 0.7, 0), 0.02, foliage),
      ...repeat(16, (i, t) =>
        leaf({ length: r * (1.1 - 0.35 * t), width: r * 0.5, droop: 0.3, widestAt: 0.6 }, foliage, {
          at: new Vector3(0, height * (0.2 + 0.45 * t), 0),
          turn: i * GOLDEN_ANGLE,
          lift: 0.45 + 0.6 * t,
        }),
      ),
    ]),
    ...coloured(accent, (color) => floretHead(r * 0.42, color), [new Vector3(0, height * 0.72, 0)]),
  };
};

function floretHead(radius: number, color: string): BufferGeometry {
  return combine(
    repeat(9, (i, t) => {
      const floret = ball(radius * 0.48, color, 0.85, 1);
      const { x, y, z } = around(i * GOLDEN_ANGLE, radius * 0.72 * Math.sqrt(t), radius * 0.35 * (1 - t));
      return floret.translate(x, y, z);
    }),
  );
}

/** Niedriger Halbstrauch: Basilikum, Thymian, Salbei. */
const herb: BlueprintBuilder = ({ height, spread, foliage, accent }) => {
  const r = Math.max(spread, 0.12) / 2;
  const leafCount = spread > 0.2 ? 60 : 26;
  const leafLength = Math.min(0.07, r * 0.62);
  return {
    foliage: combine([
      ...repeat(5, (i) => stem(GROUND, around(i * GOLDEN_ANGLE, r * 0.45, height * 0.85), 0.004, foliage)),
      ...repeat(leafCount, (i, t) =>
        leaf({ length: leafLength, width: leafLength * 0.6 }, foliage, {
          at: around(i * GOLDEN_ANGLE, r * 0.72 * Math.sqrt(1 - t * 0.85), height * (0.15 + 0.8 * t)),
          turn: i * GOLDEN_ANGLE,
          lift: 0.3 + 0.6 * t,
        }),
      ),
    ]),
    ...blooming(
      accent,
      (color) => ball(0.008, color, 2.2, 0),
      repeat(12, (i, t) => around(i * GOLDEN_ANGLE, r * 0.6 * Math.sqrt(t), height * (1.02 - 0.12 * t))),
    ),
  };
};

/** Blütenpflanze: Tagetes, Ringelblume, Borretsch. */
const flower: BlueprintBuilder = ({ height, spread, foliage, accent }) => {
  const r = Math.max(spread, 0.08) / 2;
  const isDense = spread < 0.1;
  const tips = repeat(isDense ? 2 : 6, (i) =>
    around(i * GOLDEN_ANGLE, r * 0.6, height * (0.8 + 0.18 * Math.cos(i * 2))),
  );
  return {
    foliage: combine([
      ...tips.map((tip) => stem(GROUND, tip, 0.004, foliage)),
      ...repeat(isDense ? 8 : 24, (i, t) =>
        leaf({ length: r * 0.9 + 0.02, width: r * 0.36 + 0.01 }, foliage, {
          at: around(i * GOLDEN_ANGLE, r * 0.25, height * (0.06 + 0.6 * t)),
          turn: i * GOLDEN_ANGLE,
          lift: 0.35,
        }),
      ),
    ]),
    ...blooming(accent, (color) => blossom(Math.min(0.042, r * 0.62), color, '#c97a18'), tips),
  };
};

const tallFlower: BlueprintBuilder = ({ height, spread, foliage, accent }) => ({
  foliage: combine([
    stem(GROUND, new Vector3(0, height, 0), 0.016, foliage),
    ...repeat(13, (i, t) =>
      leaf(
        { length: spread * 0.62 * (1.1 - 0.4 * t), width: spread * 0.45, droop: 0.4, widestAt: 0.35 },
        foliage,
        {
          at: new Vector3(0, height * (0.1 + 0.75 * t), 0),
          turn: i * GOLDEN_ANGLE,
          lift: 0.4,
        },
      ),
    ),
  ]),
  ...blooming(accent, (color) => blossom(0.15, color, '#5a3a1c', 16).rotateX(0.9), [
    new Vector3(0, height, 0.03),
  ]),
});

const BUILDERS: Readonly<Record<GrowthForm, BlueprintBuilder>> = {
  staked,
  climber,
  bush,
  berry,
  shrub,
  leafStalks,
  sprawling,
  head,
  rosette,
  feathery,
  grassy,
  corn,
  stalk,
  herb,
  flower,
  tallFlower,
};

export function buildPlant(form: GrowthForm, dimensions: PlantDimensions): PlantBlueprint {
  return BUILDERS[form](dimensions);
}
