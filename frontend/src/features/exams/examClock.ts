export function createExamClock(wall: () => number, monotonic: () => number) {
  let lastTime: number | undefined;
  let lastTick = 0;
  return () => {
    const tick = monotonic();
    const now = wall();
    lastTime =
      lastTime === undefined ? now : Math.max(now, lastTime + Math.max(0, tick - lastTick));
    lastTick = tick;
    return Math.floor(lastTime);
  };
}

/** The browser wall clock can advance time. A backward clock change cannot extend this tab's session. */
export const examNow = createExamClock(
  () => Date.now(),
  () => performance.now(),
);
