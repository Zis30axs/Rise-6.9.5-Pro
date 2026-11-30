/** Schedule on the visible stage document, not the Tavern-Helper script iframe. */
export function startStageFrames(doc: Document, draw: (seconds: number) => void): () => void {
  const win = doc.defaultView!;
  let pending: number | undefined, previous: number | undefined, stopped = false;

  function pause() {
    if (pending !== undefined) win.cancelAnimationFrame(pending);
    pending = previous = undefined;
  }
  function schedule() {
    if (!stopped && !doc.hidden && pending === undefined) pending = win.requestAnimationFrame(frame);
  }
  function frame(now: number) {
    pending = undefined;
    if (stopped || doc.hidden) { previous = undefined; return; }
    const dt = previous === undefined ? 0 : Math.min(.05, Math.max(0, (now - previous) / 1000));
    previous = now;
    draw(dt);
    schedule(); // draw may have disposed the stage.
  }
  function visibility() { if (doc.hidden) pause(); else schedule(); }
  doc.addEventListener('visibilitychange', visibility);
  schedule();
  return () => {
    stopped = true;
    doc.removeEventListener('visibilitychange', visibility);
    pause();
  };
}
