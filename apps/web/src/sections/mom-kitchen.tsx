/**
 * "Fresh from Mom's oven", as a living picture: a storybook drawing of a mom baking with two children, moving gently
 * in a silent 10-second loop. The film loads only as the band comes near and plays only on screen. Visitors who ask
 * for reduced motion get the still drawing.
 */
import { useEffect, useRef, useState } from 'react';
import { motionAllowed } from '../fx/gsap';
import './mom-kitchen.css';

export function MomKitchen() {
  const film = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!film.current || !motionAllowed() || typeof IntersectionObserver === 'undefined') return;
    const coming = new IntersectionObserver(([e]) => e?.isIntersecting && setNear(true), { rootMargin: '800px' });
    const seen = new IntersectionObserver(([e]) => setOnScreen(!!e?.isIntersecting), { threshold: 0.05 });
    coming.observe(film.current);
    seen.observe(film.current);
    return () => {
      coming.disconnect();
      seen.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!near || !film.current) return;
    // A phone saving power may refuse to play: the still drawing stays up
    if (onScreen && !paused) film.current.play().catch(() => undefined);
    else film.current.pause();
  }, [near, onScreen, paused]);

  return (
    <div className="kitchen">
      <video
        ref={film}
        className="kitchen__film"
        src={near ? '/kitchen/mom-baking.mp4' : undefined}
        poster="/kitchen/mom-baking.webp"
        role="img"
        aria-label="A drawing of a mom laughing in her kitchen, a wooden spoon in one hand, as two girls roll out dough and cut star cookies beside her."
        muted
        loop
        playsInline
      />
      {near && (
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
