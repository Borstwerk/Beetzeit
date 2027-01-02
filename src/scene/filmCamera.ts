import { MathUtils, Vector3 } from 'three';
import { frame, type Pose } from './framing';
import { bedShot, type Subject } from './shots';

/** So nah beginnt der Film am ersten Grün, in Metern und Grad. */
const CLOSE_UP = { distance: 0.85, elevation: 19, above: 0.04 } as const;
/** Der Länge nach ins Beet geschaut, schwebt die Kamera über der Erde. Von vorn stünde ein Brett im Bild. */
const CLOSE_UP_TURN = { alongWidth: 70, alongDepth: 14 } as const;
/** Zwischen diesen Anteilen der Laufzeit löst sich der Blick von der ersten Pflanze. */
const PULL_BACK = { from: 0.07, to: 0.36 } as const;
/** Danach wandert die Kamera einmal um das Beet, in Grad. Am Ende schaut sie fast auf Beethöhe. */
const ORBIT = { from: 30, to: -12 } as const;
const ELEVATION = { lowest: 11, highest: 20 } as const;
/** Anfangs ist noch alles klein. Der Ausschnitt wächst mit, statt viel leere Luft zu zeigen. */
const FIRST_HEIGHT = 0.35;

/** Wo die Kamera im Film steht. `progress` läuft von 0 bis 1, `opening` ist die Stelle der ersten Pflanze. */
export function filmPose(progress: number, subject: Subject, opening: Vector3, aspect: number): Pose {
  const closeUp = closeUpOf(opening, subject);
  const away = MathUtils.smootherstep(progress, PULL_BACK.from, PULL_BACK.to);
  const wide = frame(
    bedShot(
      { ...subject, plantHeight: subject.plantHeight * MathUtils.lerp(FIRST_HEIGHT, 1, away) },
      MathUtils.lerp(ORBIT.from, ORBIT.to, MathUtils.smoothstep(progress, 0, 1)),
      MathUtils.lerp(ELEVATION.lowest, ELEVATION.highest, Math.sin(Math.PI * progress)),
    ),
    aspect,
  );
  return {
    position: closeUp.position.lerp(wide.position, away),
    target: closeUp.target.lerp(wide.target, away),
  };
}

/** Nah an der ersten Pflanze, mit Blick von der Beetmitte nach außen. */
function closeUpOf(opening: Vector3, { beds }: Subject): Pose {
  const side = opening.x > 0 ? -1 : 1;
  const turn = beds.width >= beds.depth ? side * CLOSE_UP_TURN.alongWidth : CLOSE_UP_TURN.alongDepth;
  const towards = new Vector3().setFromSphericalCoords(
    CLOSE_UP.distance,
    MathUtils.degToRad(90 - CLOSE_UP.elevation),
    MathUtils.degToRad(turn),
  );
  return {
    position: opening.clone().add(towards),
    target: opening.clone().setY(opening.y + CLOSE_UP.above),
  };
}
