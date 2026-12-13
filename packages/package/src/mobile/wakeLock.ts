/**
 * `navigator.wakeLock`, answered by the host.
 *
 * **The page asks the standard way and the host answers**, because a phone's web view has the API's name
 * and not dependably its effect: what keeps a screen on belongs to the application, the activity's
 * window on Android and the idle timer on iOS. So the same line, or `ScreenPresentation.keepAwake` over
 * it, works in a browser tab and in both.
 *
 * Every lock held is one reason, and the screen may sleep when the last is let go. Locks are released
 * when the page is hidden, as the standard has it, so one coming back asks again.
 */
export function installWakeLock(keepAwake: (on: boolean) => void): void {
  if (typeof navigator === 'undefined') return;
  const held = new Set<ScreenLock>();
  const settle = (): void => keepAwake(held.size > 0);

  class ScreenLock extends EventTarget {
    readonly type = 'screen';
    released = false;
    onrelease: ((event: Event) => void) | null = null;

    async release(): Promise<void> {
      if (this.released) return;
      this.released = true;
      held.delete(this);
      settle();
      const event = new Event('release');
      this.onrelease?.(event);
      this.dispatchEvent(event);
    }
  }

  const hidden = (): boolean =>
    typeof document !== 'undefined' && document.visibilityState === 'hidden';
  const request = async (type: string = 'screen'): Promise<ScreenLock> => {
    if (type !== 'screen') throw new TypeError(`'${type}' is not a wake lock this host has`);
    if (hidden()) throw new DOMException('the page is not visible', 'NotAllowedError');
    const lock = new ScreenLock();
    held.add(lock);
    settle();
    return lock;
  };
  Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true });
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (hidden()) for (const lock of [...held]) void lock.release();
    });
  }
}
