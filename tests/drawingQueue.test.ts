import { describe, expect, it } from 'vitest';
import { DrawingQueue } from '../src/scene/drawingQueue';

/** Werte aus dem WebGL-Standard. */
const UNSIGNALED = 0x9118;
const SIGNALED = 0x9119;

/** Eine Grafik, die erst fertig ist, wenn der Test es sagt. */
function slowGraphics(): { queue: DrawingQueue; finish: () => void; openFences: () => number } {
  let status: number = UNSIGNALED;
  let open = 0;
  const queue = new DrawingQueue({
    SYNC_GPU_COMMANDS_COMPLETE: 0x9117,
    SYNC_STATUS: 0x9114,
    UNSIGNALED,
    fenceSync: () => {
      open++;
      status = UNSIGNALED;
      return {};
    },
    getSyncParameter: () => status,
    deleteSync: () => {
      open--;
    },
    flush: () => undefined,
  });
  return { queue, finish: () => (status = SIGNALED), openFences: () => open };
}

describe('Ein Bild nach dem anderen', () => {
  it('wartet, bis das vorige Bild fertig ist', () => {
    const { queue, finish } = slowGraphics();
    expect(queue.isBusy(0)).toBe(false);
    queue.markDrawn(0);
    expect(queue.isBusy(900)).toBe(true);
    finish();
    expect(queue.isBusy(1000)).toBe(false);
  });

  it('wartet nicht ewig auf eine Grafik, die sich nie meldet', () => {
    const { queue } = slowGraphics();
    queue.markDrawn(0);
    expect(queue.isBusy(60_000)).toBe(false);
  });

  it('räumt hinter sich auf', () => {
    const { queue, finish, openFences } = slowGraphics();
    queue.markDrawn(0);
    queue.markDrawn(20);
    finish();
    queue.isBusy(40);
    expect(openFences()).toBe(0);
  });
});
