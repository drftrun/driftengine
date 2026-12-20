/**
 * Do something when the page goes away, where there is one. Answers how to forget about it.
 *
 * A browser may keep a page that somebody left, frozen and with its sockets open, in case they come back to it. Nobody at the
 * other end can tell: to them somebody is still there who will never answer. So whoever is in a room says goodbye here.
 */
export function whenPageGoes(act: () => void): () => void {
  const page = globalThis as Partial<Pick<EventTarget, 'addEventListener' | 'removeEventListener'>>;
  page.addEventListener?.('pagehide', act);
  return () => page.removeEventListener?.('pagehide', act);
}
