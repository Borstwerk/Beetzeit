/** Meldet sich die Grafik so lange nicht, geht es trotzdem weiter, sonst bliebe das Bild für immer stehen. */
const PATIENCE_MS = 4000;

type Graphics = Pick<
  WebGL2RenderingContext,
  | 'fenceSync'
  | 'getSyncParameter'
  | 'deleteSync'
  | 'flush'
  | 'SYNC_GPU_COMMANDS_COMPLETE'
  | 'SYNC_STATUS'
  | 'UNSIGNALED'
>;

/**
 * Weiß, ob das vorige Bild schon fertig gezeichnet ist. Der Browser nimmt Aufträge nämlich auch dann an, wenn die Grafik
 * nicht nachkommt. Dann staut sich Bild um Bild, und Klicks kommen erst danach an die Reihe.
 */
export class DrawingQueue {
  private unfinished: { readonly fence: WebGLSync; readonly since: number } | undefined;

  constructor(private readonly graphics: Graphics) {}

  isBusy(now: number): boolean {
    if (!this.unfinished) return false;
    const { graphics } = this;
    const { fence, since } = this.unfinished;
    const isWaiting = graphics.getSyncParameter(fence, graphics.SYNC_STATUS) === graphics.UNSIGNALED;
    if (isWaiting && now - since < PATIENCE_MS) return true;
    graphics.deleteSync(fence);
    this.unfinished = undefined;
    return false;
  }

  /** Nach jedem gezeichneten Bild aufrufen. */
  markDrawn(now: number): void {
    const { graphics } = this;
    if (this.unfinished) graphics.deleteSync(this.unfinished.fence);
    const fence = graphics.fenceSync(graphics.SYNC_GPU_COMMANDS_COMPLETE, 0);
    this.unfinished = fence ? { fence, since: now } : undefined;
    graphics.flush();
  }
}
