// Frame loop capped to a target rate. Animations in this game count frames, so on
// 90/120Hz phones an uncapped requestAnimationFrame loop would run them too fast
// and burn battery. Static-ish screens use 30fps.
export function rafLoop(frame: () => void, fps = 60): () => void {
  const interval = 1000 / fps;
  let raf = 0;
  let last = -Infinity;
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    if (now - last < interval - 2) return;
    last = now;
    frame();
  };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}
