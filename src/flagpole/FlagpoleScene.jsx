import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Volume2, VolumeX, Wind } from 'lucide-react';
import { stopPronunciation } from '../audio/player.js';
import SpeechButton from '../components/SpeechButton.jsx';
import { listenForBlowing } from './breath.js';
import { drawWavingFlag } from './drawWavingFlag.js';
import { playFanfare, readFanfareMuted, setFanfareMuted } from './fanfare.js';
import { rasterizeSvg } from './rasterizeSvg.js';
import './flagpole.css';

const RAISE_SECONDS = 3;
const POLE_WIDTH = 12;
const LEAF_COLORS = ['#5fae3c', '#f28c28', '#d92727', '#f5c542', '#8a5a2b'];
const LEAVES = Array.from({ length: 12 }, (_, index) => ({
  color: LEAF_COLORS[index % LEAF_COLORS.length],
  offset: (index * 0.37) % 1,
  height: 0.12 + ((index * 0.29) % 0.62),
  speed: 0.75 + ((index * 0.23) % 0.5)
}));

const WIND_MESSAGES = {
  off: 'Or swipe the flag to make wind.',
  asking: 'Ask a grown-up to tap Allow.',
  listening: 'Blow at the screen! We only check how loud it is. Nothing is recorded.',
  unavailable: 'No microphone here. Swipe the flag to make wind!'
};

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

const getLayout = (sceneWidth, sceneHeight, ratio) => {
  // Tall screens have room for the name and the blowing button on the grass.
  const groundHeight = Math.max(sceneHeight >= 600 ? 190 : 118, sceneHeight * 0.2);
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
    margin: flagHeight * 0.32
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
  const [windMode, setWindMode] = useState('off'); // a key of WIND_MESSAGES
  const [hasReducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const meterRef = useRef(null);
  const leavesRef = useRef(null);
  // breath and swipe are how hard it blows right now (0-1); gust follows them smoothly.
  const windRef = useRef({ breath: 0, swipe: 0, gust: 0, seconds: 0, lastPoint: null, deafUntil: 0 });
  const stopListeningRef = useRef(null);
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

  // The microphone is on only while the button says so and the page is in view.
  const stopListening = () => {
    stopListeningRef.current?.();
    stopListeningRef.current = null;
    windRef.current.breath = 0;
  };

  useEffect(() => {
    const handleVisibility = () => {
      if (!document.hidden || !stopListeningRef.current) return;
      stopListening();
      setWindMode('off');
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      stopListening();
    };
  }, []);

  const toggleBlowing = () => {
    if (stopListeningRef.current) {
      stopListening();
      setWindMode('off');
      return;
    }

    // The fanfare would sound like wind to the microphone.
    stopFanfareRef.current();
    setWindMode('asking');
    stopListeningRef.current = listenForBlowing({
      onStart: () => setWindMode('listening'),
      onLevel: (level) => {
        const wind = windRef.current;
        wind.breath = performance.now() < wind.deafUntil ? 0 : level;
      },
      onUnavailable: () => {
        stopListening();
        setWindMode('unavailable');
      }
    });
  };

  const handleSwipe = (event) => {
    const wind = windRef.current;
    const { lastPoint } = wind;
    if (event.pointerType === 'mouse' && event.buttons === 0) {
      wind.lastPoint = null;
      return;
    }
    wind.lastPoint = { x: event.clientX, y: event.clientY, time: event.timeStamp };
    if (event.type === 'pointerdown' || !lastPoint) return;
    const pixels = Math.hypot(event.clientX - lastPoint.x, event.clientY - lastPoint.y);
    const speed = pixels / Math.max(1, event.timeStamp - lastPoint.time);
    wind.swipe = Math.max(wind.swipe, Math.min(1, speed / 1.6));
  };

  const speakTitle = () => {
    windRef.current.deafUntil = performance.now() + 2500; // do not hear our own voice
    onSpeak();
  };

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
          const delta = lastTime === null ? 0 : Math.min(0.05, (time - lastTime) / 1000);
          progress.elapsed += delta;
          lastTime = time;

          const { elapsed } = progress;
          const raised = easeInOut(Math.min(1, elapsed / RAISE_SECONDS));
          const y = startY + (endY - startY) * raised;
          canvas.style.transform = `translate3d(0, ${y - margin}px, 0)`;

          // Gusts build fast and die down slowly. Wind also makes the waves run faster.
          const wind = windRef.current;
          const target = Math.max(wind.breath, wind.swipe);
          wind.swipe *= Math.exp(-delta / 0.6);
          wind.gust += (target - wind.gust) * (1 - Math.exp(-delta / (target > wind.gust ? 0.12 : 0.9)));
          wind.seconds += delta * (1 + wind.gust * 1.5);

          if (meterRef.current) meterRef.current.style.transform = `scaleX(${wind.breath})`;

          if (!reducedMotion.matches && leavesRef.current) {
            const { clientWidth, clientHeight } = sceneRef.current;
            [...leavesRef.current.children].forEach((leaf, index) => {
              const { offset, height, speed } = LEAVES[index];
              const along = (offset + wind.seconds * 0.32 * speed) % 1;
              const x = along * (clientWidth + 80) - 40;
              const drift = Math.sin(wind.seconds * 3 + index) * 24;
              leaf.style.opacity = Math.max(0, wind.gust - 0.25) * 1.6;
              leaf.style.transform = `translate3d(${x}px, ${height * clientHeight + drift}px, 0) rotate(${wind.seconds * 260 + index * 40}deg)`;
            });
          }

          if (!reducedMotion.matches || !isFlatDrawn) {
            const settled = Math.min(1, Math.max(0, elapsed - RAISE_SECONDS) / 1.2);
            context.setTransform(density, 0, 0, density, 0, 0);
            context.clearRect(0, 0, flagWidth + 4, flagHeight + margin * 2);
            drawWavingFlag(context, picture, {
              width: flagWidth,
              height: flagHeight,
              top: margin,
              seconds: wind.seconds,
              gust: wind.gust,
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
            onPointerDown={handleSwipe}
            onPointerMove={handleSwipe}
            style={{
              left: layout.poleX + POLE_WIDTH,
              width: layout.flagWidth + 4,
              height: layout.flagHeight + layout.margin * 2
            }}
          />
        </>
      ) : null}

      {hasReducedMotion ? null : (
        <div className="flagpole-leaves" ref={leavesRef} aria-hidden="true">
          {LEAVES.map(({ color, offset }) => (
            <span key={offset} style={{ background: color }} />
          ))}
        </div>
      )}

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

      <div className="flagpole-footer">
        <div className="flagpole-name big-speech" role="status">
          <strong>{title}</strong>
          <SpeechButton label={`Hear ${title}`} onSpeak={speakTitle} />
          {isRaised ? <span className="visually-hidden">The flag is at the top!</span> : null}
        </div>
        {isRaised && !hasReducedMotion ? (
          <>
            {windMode === 'unavailable' ? null : (
              <button
                className="action-button flagpole-blow"
                type="button"
                onClick={toggleBlowing}
                aria-pressed={windMode === 'listening'}
              >
                <span className="flagpole-meter" ref={meterRef} />
                <Wind size={22} />
                <span>{windMode === 'listening' ? 'Stop listening' : 'Blow on it!'}</span>
              </button>
            )}
            <p className="flagpole-hint" role="status">{WIND_MESSAGES[windMode]}</p>
          </>
        ) : null}
      </div>
    </div>
  );
}

export default FlagpoleScene;
