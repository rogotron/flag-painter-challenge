import { useEffect, useRef, useState } from 'react';
import { Music, Square } from 'lucide-react';
import { stopPronunciation } from '../audio/player.js';
import { flags } from '../data/flags.js';
import { introSongCues } from '../data/introSong.js';
import PaintedFlag from './PaintedFlag.jsx';
import './intro-song.css';

const flagById = Object.fromEntries(flags.map((flag) => [flag.id, flag]));

const findFlag = (seconds) => {
  const cue = introSongCues.findLast(([start]) => start <= seconds);
  return cue ? flagById[cue[1]] || null : null;
};

// Plays the song that names every country, showing each flag as it is named.
// It waits for a tap, because browsers do not let a page play sound by itself.
function IntroSong() {
  const audioRef = useRef(null);
  const [status, setStatus] = useState('stopped'); // stopped, playing or failed
  const [flag, setFlag] = useState(null);
  const isPlaying = status === 'playing';

  useEffect(() => {
    const audio = audioRef.current;
    return () => audio.pause();
  }, []);

  useEffect(() => {
    if (!isPlaying) return undefined;
    const timerId = window.setInterval(() => setFlag(findFlag(audioRef.current.currentTime)), 50);
    return () => window.clearInterval(timerId);
  }, [isPlaying]);

  const play = () => {
    const audio = audioRef.current;
    stopPronunciation();
    setFlag(null);
    setStatus('playing');
    if (audio.error) audio.load();
    audio.currentTime = 0;
    audio.play().catch((error) => {
      // Stopping before the song has loaded is not a problem.
      if (error.name !== 'AbortError') setStatus('failed');
    });
  };

  const stop = () => {
    audioRef.current.pause();
    setStatus('stopped');
  };

  return (
    <div className="intro-song">
      <button className="action-button intro-song-button" type="button" onClick={isPlaying ? stop : play}>
        {isPlaying ? <Square size={20} /> : <Music size={20} />}
        {isPlaying ? 'Stop the song' : 'Play the country song'}
      </button>
      {isPlaying ? (
        <div className="intro-song-stage">
          {flag ? (
            <>
              <PaintedFlag className="intro-song-flag" flag={flag} />
              <strong>{flag.name}</strong>
            </>
          ) : (
            <Music size={44} aria-hidden="true" />
          )}
        </div>
      ) : null}
      {status === 'failed' ? <p role="status">The song could not play. Try again.</p> : null}
      <audio ref={audioRef} src="/intro-song.mp3" preload="none" onEnded={stop} />
    </div>
  );
}

export default IntroSong;
