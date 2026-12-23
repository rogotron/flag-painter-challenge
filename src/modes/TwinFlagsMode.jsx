import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Award, Star } from 'lucide-react';
import { pronounce, speakText, stopPronunciation } from '../audio/player.js';
import PaintedFlag from '../components/PaintedFlag.jsx';
import SpeechButton from '../components/SpeechButton.jsx';
import { allFlags } from '../data/libraryFlags.js';
import { twinPairs } from '../data/twinFlags.js';
import CompareFlags from '../twins/CompareFlags.jsx';
import TappableFlag from '../twins/TappableFlag.jsx';
import { createTwinSession, getMasteredPairs, readTwinProgress, saveTwinProgress } from '../twins/twinGame.js';
import '../twins/twins.css';

const flagById = Object.fromEntries(allFlags.map((flag) => [flag.id, flag]));
const CHEERS = ['Great eye!', 'You got it!', 'Super spotting!'];
const ENCOURAGEMENTS = ['Good try! These two are tricky.', 'So close! Lots of people mix these up.', 'Nice try! Here is the secret.'];

const getRatio = (flag) => {
  const [, , width, height] = flag.viewBox.split(' ').map(Number);
  return width / height;
};

function TwinFlagsMode({ onExit }) {
  const [progress, setProgress] = useState(readTwinProgress);
  const [rounds, setRounds] = useState(() => createTwinSession(readTwinProgress()));
  const [roundIndex, setRoundIndex] = useState(0);
  const [answer, setAnswer] = useState(null); // { isCorrect, flagId }
  const [score, setScore] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const nextButtonRef = useRef(null);

  const { pair, type, targetId, flagIds } = rounds[roundIndex];
  const target = flagById[targetId];
  const masteredCount = getMasteredPairs(progress).length;

  useEffect(() => stopPronunciation, []);

  useEffect(() => {
    if (answer) nextButtonRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [answer]);

  const finishRound = (isCorrect, flagId) => {
    if (answer) return;
    stopPronunciation();
    setAnswer({ isCorrect, flagId });
    if (!isCorrect) return;

    setScore((current) => current + 1);
    const key = `${pair.id}:${type}`;

    if (!progress.includes(key)) {
      const nextProgress = [...progress, key];
      setProgress(nextProgress);
      saveTwinProgress(nextProgress);
    }
  };

  const goToNext = () => {
    stopPronunciation();
    if (roundIndex + 1 >= rounds.length) {
      setIsComplete(true);
      return;
    }
    setRoundIndex(roundIndex + 1);
    setAnswer(null);
  };

  const playAgain = () => {
    setRounds(createTwinSession(progress));
    setRoundIndex(0);
    setAnswer(null);
    setScore(0);
    setIsComplete(false);
  };

  if (isComplete) {
    return (
      <main className="app-shell">
        <section className="completion-panel">
          <p className="eyebrow">Twin Flags</p>
          <h1>{score >= rounds.length - 1 ? 'Amazing spotting!' : 'Well done!'}</h1>
          <div className="twin-stars" role="img" aria-label={`${score} of ${rounds.length} stars`}>
            {rounds.map((round, index) => (
              <Star key={round.pair.id} size={52} fill={index < score ? '#f5c542' : '#ffffff'} />
            ))}
          </div>
          <p className="completion-copy">
            You earned {score} of {rounds.length} stars. You have mastered {masteredCount} of{' '}
            {twinPairs.length} twin pairs.
          </p>
          {masteredCount === twinPairs.length ? (
            <p className="game-message twin-mastered">
              <Award size={26} /> You know every pair of twin flags!
            </p>
          ) : null}
          <div className="completion-actions">
            <button className="action-button check" type="button" onClick={playAgain}>
              Play Again
            </button>
            <button className="action-button" type="button" onClick={onExit}>
              <ArrowLeft size={20} /> Back
            </button>
          </div>
        </section>
      </main>
    );
  }

  const isCompareRound = type === 'spot' && pair.kind === 'compare';
  const pick = (items) => items[roundIndex % items.length];

  const nameTag = (flag) => (
    <span className="twin-name big-speech">
      <strong>{flag.name}</strong>
      <SpeechButton
        label={`Hear ${flag.name}`}
        onSpeak={() => pronounce({ countryId: flag.id, field: 'name' })}
      />
    </span>
  );

  return (
    <main className="app-shell">
      <section className="game-layout twins">
        <div className="twin-header">
          <button className="icon-button" type="button" onClick={onExit} aria-label="Back to home">
            <ArrowLeft size={22} />
          </button>
          <div>
            <p className="eyebrow">Twin Flags</p>
            <p className="twin-count">
              Round {roundIndex + 1} of {rounds.length} · Score {score}
            </p>
          </div>
        </div>

        <div className="twin-question big-speech">
          <h1>{type === 'which' ? `Which one is ${target.name}?` : pair.prompt}</h1>
          <SpeechButton
            label={type === 'which' ? `Hear ${target.name}` : 'Hear the question'}
            onSpeak={() =>
              type === 'which'
                ? pronounce({ countryId: targetId, field: 'name' })
                : speakText(pair.prompt)
            }
          />
        </div>

        {isCompareRound ? (
          <CompareFlags
            key={pair.id}
            pair={pair}
            bottom={flagById[pair.bottom]}
            top={flagById[pair.top]}
            isAnswered={Boolean(answer)}
            onAnswer={(isCorrect) => finishRound(isCorrect, null)}
            renderName={nameTag}
          />
        ) : (
          <div className="twin-flags">
            {flagIds.map((flagId) => {
              const flag = flagById[flagId];
              const colors = pair.look?.[flagId];
              const isTarget = flagId === targetId;

              return (
                <div className="twin-flag" key={flagId} style={{ flexGrow: getRatio(flag) }}>
                  {type === 'which' ? (
                    <button
                      className={`twin-choice ${answer && isTarget ? 'right' : ''}`}
                      type="button"
                      disabled={Boolean(answer)}
                      onClick={() => finishRound(isTarget, flagId)}
                      aria-label={flagId === flagIds[0] ? 'Left flag' : 'Right flag'}
                    >
                      <PaintedFlag flag={flag} colors={colors} label={answer ? flag.name : 'Mystery flag'} />
                    </button>
                  ) : (
                    <TappableFlag
                      flag={flag}
                      colors={colors}
                      areas={pair.areas[flagId]}
                      isAnswered={Boolean(answer)}
                      onAnswer={(isCorrect) => finishRound(isCorrect, flagId)}
                    />
                  )}
                  {type === 'spot' || answer ? nameTag(flag) : null}
                </div>
              );
            })}
          </div>
        )}

        {answer ? (
          <div className={`twin-note big-speech ${answer.isCorrect ? 'correct' : ''}`} role="status">
            <div>
              <h2>{answer.isCorrect ? pick(CHEERS) : pick(ENCOURAGEMENTS)}</h2>
              <p>{pair.note}</p>
            </div>
            <SpeechButton label="Hear what is different" onSpeak={() => speakText(pair.noteSpeech || pair.note)} />
            {pair.bonusFlagId ? (
              <figure className="twin-bonus">
                <PaintedFlag flag={flagById[pair.bonusFlagId]} />
                <figcaption>{flagById[pair.bonusFlagId].name}</figcaption>
              </figure>
            ) : null}
            <button className="action-button check" type="button" ref={nextButtonRef} onClick={goToNext}>
              {roundIndex + 1 >= rounds.length ? 'See my stars' : 'Next'}
            </button>
          </div>
        ) : null}
      </section>
    </main>
  );
}

export default TwinFlagsMode;
