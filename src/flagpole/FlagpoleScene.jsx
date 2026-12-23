import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import { stopPronunciation } from '../audio/player.js';
import SpeechButton from '../components/SpeechButton.jsx';
import { drawWavingFlag } from './drawWavingFlag.js';
import { playFanfare, readFanfareMuted, setFanfareMuted } from './fanfare.js';
import { rasterizeSvg } from './rasterizeSvg.js';
import './flagpole.css';

const RAISE_SECONDS = 3;
const POLE_WIDTH = 12;

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

const getLayout = (sceneWidth, sceneHeight, ratio) => {
  const groundHeight = Math.max(118, sceneHeight * 0.2);
  // Tall screens have room to keep the gold ball below the corner buttons.
  const poleTop = Math.max(sceneHeight >= 600 ? 118 : 78, sceneHeight * 0.1);
  const poleBottom = sceneHeight - groundHeight * 0.72;
  const flagHeight = Math.min(
    360,
    (poleBottom - poleTop) * 0.56,
    (sceneWidth - POLE_WIDTH - 44) / ratio
  );
  const flagWidth = flagHeight * ratio;

  return {
    groundHeight,
    poleTop,
    poleBottom,
    flagHeight,
    flagWidth,
    poleX: Math.max(18, (sceneWidth - flagWidth - POLE_WIDTH) / 2),
    margin: flagHeight * 0.2
  };
};

// Full-screen scene that raises a flag. children is the flag as one inline SVG.
// Call prepareFanfare() in the tap that opens it.
function FlagpoleScene({ title, onSpeak, onClose, children }) {
  const sceneRef = useRef(null);
  const sourceRef = useRef(null);
  const canvasRef = useRef(null);
  const mutedRef = useRef(false);
  const [isMuted, setIsMuted] = useState(readFanfareMuted);
  const [layout, setLayout] = useState(null);
  const [isRaised, setIsRaised] = useState(false);
  mutedRef.current = isMuted;

  useEffect(() => {
    const measure = () => {
      const [, , width, height] = sourceRef.current
        .querySelector('svg')
        .getAttribute('viewBox')
        .split(' ')
        .map(Number);
      setLayout(
        getLayout(sceneRef.current.clientWidth, sceneRef.current.clientHeight, width / height)
      );
    };

    measure();
    sceneRef.current.querySelector('button').focus();
    window.addEventListener('resize', measure);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('resize', measure);
      document.body.style.overflow = previousOverflow;
      stopPronunciation();
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // Survives a resize, so turning the tablet does not start the raise again.
  const progressRef = useRef({ elapsed: 0, hasPlayed: false });
  const stopFanfareRef = useRef(() => {});

  useEffect(() => () => stopFanfareRef.current(), []);

  useEffect(() => {
    if (!layout) return undefined;

    const progress = progressRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    const density = Math.min(window.devicePixelRatio || 1, 2);
    const { flagWidth, flagHeight, margin, poleTop, poleBottom } = layout;
    const startY = poleBottom - flagHeight - 10;
    const endY = poleTop + 12;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frameId = null;
    let lastTime = null;
    let isStopped = false;

    canvas.width = Math.ceil((flagWidth + 4) * density);
    canvas.height = Math.ceil((flagHeight + margin * 2) * density);

    rasterizeSvg(sourceRef.current.querySelector('svg'), Math.ceil(flagHeight * density))
      .then((picture) => {
        let isFlatDrawn = false;

        const drawFrame = (time) => {
          if (isStopped) return;
          // A paused tab should not make the flag jump when it comes back.
          progress.elapsed += lastTime === null ? 0 : Math.min(0.05, (time - lastTime) / 1000);
          lastTime = time;

          const { elapsed } = progress;
          const raised = easeInOut(Math.min(1, elapsed / RAISE_SECONDS));
          const y = startY + (endY - startY) * raised;
          canvas.style.transform = `translate3d(0, ${y - margin}px, 0)`;

          if (!reducedMotion.matches || !isFlatDrawn) {
            const settled = Math.min(1, Math.max(0, elapsed - RAISE_SECONDS) / 1.2);
            context.setTransform(density, 0, 0, density, 0, 0);
            context.clearRect(0, 0, flagWidth + 4, flagHeight + margin * 2);
            drawWavingFlag(context, picture, {
              width: flagWidth,
              height: flagHeight,
              top: margin,
              seconds: elapsed,
              strength: reducedMotion.matches ? 0 : 0.35 + 0.65 * settled
            });
            isFlatDrawn = reducedMotion.matches;
          }

          if (elapsed >= RAISE_SECONDS && !progress.hasPlayed) {
            progress.hasPlayed = true;
            stopFanfareRef.current = playFanfare(mutedRef.current);
            setIsRaised(true);
          }

          if (!reducedMotion.matches || elapsed < RAISE_SECONDS) {
            frameId = window.requestAnimationFrame(drawFrame);
          }
        };

        frameId = window.requestAnimationFrame(drawFrame);
      })
      .catch((error) => console.warn(error.message));

    return () => {
      isStopped = true;
      window.cancelAnimationFrame(frameId);
    };
  }, [layout]);

  const toggleMuted = () => {
    setFanfareMuted(!isMuted);
    setIsMuted(!isMuted);
  };

  return (
    <div className="flagpole-scene" ref={sceneRef} role="dialog" aria-modal="true" aria-label={`${title} on a flagpole`}>
      <div className="flagpole-source" ref={sourceRef} aria-hidden="true">{children}</div>
      <div className="flagpole-cloud first" />
      <div className="flagpole-cloud second" />

      {layout ? (
        <>
          <div className="flagpole-ground" style={{ height: layout.groundHeight }} />
          <svg
            className="flagpole-pole"
            style={{ left: layout.poleX - 20, top: layout.poleTop - 30 }}
            width="60"
            height={layout.poleBottom - layout.poleTop + 50}
            aria-hidden="true"
          >
            <rect x="20" y="24" width={POLE_WIDTH} height={layout.poleBottom - layout.poleTop + 10} rx="4" fill="#dfe5ec" stroke="#111111" strokeWidth="3" />
            <circle cx="26" cy="15" r="12" fill="#f5c542" stroke="#111111" strokeWidth="3" />
            <path d={`M36 32 V${layout.poleBottom - layout.poleTop + 6}`} stroke="#9c7a46" strokeWidth="2.5" />
            <rect x="6" y={layout.poleBottom - layout.poleTop + 26} width="40" height="20" rx="4" fill="#9aa5b1" stroke="#111111" strokeWidth="3" />
          </svg>
          <canvas
            className="flagpole-flag"
            ref={canvasRef}
            style={{
              left: layout.poleX + POLE_WIDTH,
              width: layout.flagWidth + 4,
              height: layout.flagHeight + layout.margin * 2
            }}
          />
        </>
      ) : null}

      <div className="flagpole-buttons">
        <button className="icon-button" type="button" onClick={onClose} aria-label="Go back">
          <ArrowLeft size={22} />
        </button>
        <button
          className="icon-button"
          type="button"
          onClick={toggleMuted}
          aria-pressed={isMuted}
          aria-label={isMuted ? 'Turn music on' : 'Turn music off'}
        >
          {isMuted ? <VolumeX size={22} /> : <Volume2 size={22} />}
        </button>
      </div>

      <div className="flagpole-name big-speech" role="status">
        <strong>{title}</strong>
        <SpeechButton label={`Hear ${title}`} onSpeak={onSpeak} />
        {isRaised ? <span className="visually-hidden">The flag is at the top!</span> : null}
      </div>
    </div>
  );
}

export default FlagpoleScene;
