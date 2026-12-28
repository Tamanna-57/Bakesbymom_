/**
 * "Fresh from Mom's oven", as a living picture: Mom, in her chef's whites, whisks at the counter while her daughter
 * shakes in the sprinkles and her son helps himself to a strawberry. It is a drawn picture
 * that moves (mom-kitchen-scene.ts), loaded only as the band comes near. Until then, and for visitors who ask for
 * reduced motion, the band shows a still of the same scene, framed the same way.
 */
import { useEffect, useRef, useState } from 'react';
import { motionAllowed } from '../fx/gsap';
import type { Kitchen } from './mom-kitchen-scene';
import './mom-kitchen.css';

export function MomKitchen() {
  const band = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [kitchen, setKitchen] = useState<Kitchen | null>(null);
  const [paused, setPaused] = useState(false);
  const [near, setNear] = useState(false);
  const [onScreen, setOnScreen] = useState(false);

  useEffect(() => {
    if (!band.current || !motionAllowed() || typeof IntersectionObserver === 'undefined') return;
    const coming = new IntersectionObserver(([e]) => e?.isIntersecting && setNear(true), { rootMargin: '800px' });
    const seen = new IntersectionObserver(([e]) => setOnScreen(!!e?.isIntersecting), { threshold: 0.05 });
    coming.observe(band.current);
    seen.observe(band.current);
    return () => {
      coming.disconnect();
      seen.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!near || !canvas.current) return;
    const el = canvas.current;
    let gone = false;
    let open: Kitchen | undefined;
    const resize = new ResizeObserver(() => open?.resize());
    import('./mom-kitchen-scene')
      .then(({ openKitchen }) => openKitchen(el))
      .then((k) => {
        if (gone) return k.dispose();
        open = k;
        resize.observe(el);
        setKitchen(k);
      })
      .catch(() => {
        // The pictures didn't arrive: the still stays up
      });
    return () => {
      gone = true;
      resize.disconnect();
      open?.dispose();
      setKitchen(null);
    };
  }, [near]);

  useEffect(() => kitchen?.play(onScreen && !paused), [kitchen, onScreen, paused]);

  return (
    <div ref={band} className="kitchen" data-live={!!kitchen}>
      <img
        className="kitchen__still"
        src="/kitchen/still.webp"
        alt="A drawing of Mom in her kitchen, in a chef's hat and white jacket, whisking a bowl of batter with one arm round her daughter, who shakes in the sprinkles. Her little son stands by the strawberries. A cake is rising in the pink oven behind them."
      />
      <canvas ref={canvas} className="kitchen__canvas" aria-hidden="true" />
      {kitchen && (
        <button
          type="button"
          className="kitchen__pause"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? 'Play the kitchen animation' : 'Pause the kitchen animation'}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={paused ? 'M8 5l11 7-11 7z' : 'M7 5h4v14H7zM13 5h4v14h-4z'} />
          </svg>
        </button>
      )}
    </div>
  );
}
