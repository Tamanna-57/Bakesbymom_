/**
 * "Fresh from Mom's oven": Mom and two girls baking behind the shop counter, as paper puppets with the same cream
 * edge as the cakes (mom-kitchen-rig.ts), acting out a small story (mom-kitchen-story.ts). It plays only on screen;
 * for reduced motion it is a still picture.
 */
import { useEffect, useRef, useState } from 'react';
import { motionAllowed } from '../fx/gsap';
import './mom-kitchen.css';

/** Where the stars land on the plate. */
const stars = [
  { left: 520, top: 340 },
  { left: 558, top: 338 },
  { left: 540, top: 351 },
];

const place = (left: number, top: number, width: number) =>
  ({ '--x': left, '--y': top, '--w': width }) as React.CSSProperties;

function Heart({ left, top, width, pink }: { left: number; top: number; width: number; pink?: boolean }) {
  return (
    <svg
      className={pink ? 'kitchen__heart kitchen__heart--pink' : 'kitchen__heart'}
      style={place(left, top, width)}
      viewBox="0 0 32 30"
    >
      <path d="M16 27C4 18 2 12 3 8c2-6 10-6 13 0 3-6 11-6 13 0 1 4-1 10-13 19z" />
    </svg>
  );
}

export function MomKitchen() {
  const scene = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const player = useRef<{ play: () => void; pause: () => void } | null>(null);
  const [live, setLive] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!scene.current || !motionAllowed() || typeof IntersectionObserver === 'undefined') return;
    let gone = false;
    let tidy = () => {};
    const start = async () => {
      const [{ puppets }, { kitchenStory }] = await Promise.all([
        import('./mom-kitchen-rig'),
        import('./mom-kitchen-story'),
      ]);
      if (gone || !scene.current || !canvas.current) return;
      const family = await puppets(canvas.current);
      if (!family) return;
      if (gone || !scene.current) return family.destroy();
      const round = kitchenStory(scene.current, family.draw);
      round.progress(0.001);
      player.current = { play: () => round.play(), pause: () => round.pause() };
      tidy = () => {
        round.revert();
        family.destroy();
        player.current = null;
      };
      setLive(true);
    };
    const coming = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        coming.disconnect();
        // Without it the still picture stays up
        start().catch(() => undefined);
      },
      { rootMargin: '800px' },
    );
    const seen = new IntersectionObserver(([entry]) => setOnScreen(!!entry?.isIntersecting), { threshold: 0.05 });
    coming.observe(scene.current);
    seen.observe(scene.current);
    return () => {
      gone = true;
      coming.disconnect();
      seen.disconnect();
      tidy();
      setLive(false);
    };
  }, []);

  useEffect(() => {
    if (live && onScreen && !paused) player.current?.play();
    else player.current?.pause();
  }, [live, onScreen, paused]);

  return (
    <div className="kitchen" ref={scene} data-live={live}>
      <div
        className="kitchen__scene"
        role="img"
        aria-label="Behind the bakery counter one girl rolls out dough and another cuts star cookies, while Mom dabs batter on a nose and they all laugh."
      >
        <div className="kitchen__window" />
        <div className="kitchen__shelf kitchen__shelf--left">
          <img src="/kitchen/flour.webp" alt="" />
          <img src="/kitchen/sugar.webp" alt="" />
        </div>
        <div className="kitchen__shelf kitchen__shelf--right">
          <img src="/collage/sticker-donut.webp" alt="" />
          <img src="/collage/paint-cupcake.webp" alt="" />
        </div>
        <div className="kitchen__counter" />
        <img className="kitchen__thing" style={place(4, 140, 134)} src="/collage/sticker-cherry-cake.webp" alt="" />
        <img className="kitchen__thing" style={place(640, 150, 158)} src="/collage/sticker-drip-cake.webp" alt="" />
        <div className="kitchen__family" style={place(180, 6, 456)}>
          <img src="/kitchen/family.webp" alt="" />
          <canvas ref={canvas} />
        </div>
        <img className="kitchen__thing" style={place(98, 350, 122)} src="/kitchen/whisk.webp" alt="" />
        <svg className="kitchen__thing" style={place(506, 344, 106)} viewBox="0 0 106 48">
          <ellipse cx="53" cy="26" rx="52" ry="21" fill="#b8566a" opacity=".35" />
          <ellipse cx="53" cy="23" rx="52" ry="21" fill="#fffaf0" />
          <ellipse cx="53" cy="22.5" rx="47" ry="18" fill="none" stroke="#8f1737" strokeWidth="1.6" />
          <ellipse cx="53" cy="22" rx="36" ry="12.5" fill="#f7e3dc" />
        </svg>
        {stars.map((star) => (
          <img
            key={star.left}
            className="kitchen__thing kitchen__star"
            style={place(star.left, star.top, 40)}
            data-x={star.left + 20}
            data-y={star.top + 15}
            src="/kitchen/star.webp"
            alt=""
          />
        ))}
        <div className="kitchen__puff" style={place(447, 340, 10)}>
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>
        <Heart left={518} top={62} width={17} />
        <Heart left={538} top={84} width={12} pink />
        <Heart left={370} top={78} width={13} pink />
      </div>
      {live && (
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
