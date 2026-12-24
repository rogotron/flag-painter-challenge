import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  SPEECH_NOT_SUPPORTED_MESSAGE,
  canUseSpeechSynthesis,
  getVoices,
  pronounce,
  stopPronunciation,
  subscribeToVoices
} from '../audio/player.js';
import { SPEECH_FIELDS, getDisplayText, getRecording, planSpeech } from '../audio/speechPlan.js';
import { flags } from '../data/flags.js';
import './voice-test.css';

const MATCH_NOTES = {
  exact: '',
  language: 'Same language, different accent',
  related: 'Close relative of the language',
  phonetic: 'No matching voice: English voice reads a respelling',
  none: 'No usable voice',
  unknown: 'Voices not listed yet'
};
const FLAGGED_MATCHES = ['related', 'phonetic', 'none', 'unknown'];

const isFlagged = (plan) => plan.some((part) => FLAGGED_MATCHES.includes(part.match));

function FieldRow({ countryId, field, voices, status, onPlay }) {
  const plan = planSpeech(countryId, field, voices);
  const recording = getRecording(countryId, field);

  return (
    <tr className={isFlagged(plan) ? 'flagged' : ''}>
      <th scope="row">{field}</th>
      <td>{getDisplayText(countryId, field)}</td>
      <td>
        {plan.map((part, index) => (
          <div className="voice-part" key={index}>
            <strong>{part.text}</strong> · wants {part.requestedLang} · uses{' '}
            {part.voice ? `${part.voice.name} (${part.voice.lang})` : 'no chosen voice'}
            {MATCH_NOTES[part.match] ? <em> {MATCH_NOTES[part.match]}</em> : null}
          </div>
        ))}
      </td>
      <td className="voice-actions">
        {recording ? (
          <button type="button" onClick={() => onPlay(countryId, field, false)}>
            ▶ {recording.isGameVoice ? 'Puck (game voice)' : 'Recording'}
          </button>
        ) : null}
        <button type="button" onClick={() => onPlay(countryId, field, true)}>
          ▶ Voice
        </button>
        {status ? <small role="status">{status}</small> : null}
      </td>
    </tr>
  );
}

function VoiceTest() {
  const voices = useSyncExternalStore(subscribeToVoices, getVoices);
  const [onlyFlagged, setOnlyFlagged] = useState(false);
  const [playing, setPlaying] = useState({ key: '', status: '' });

  useEffect(() => stopPronunciation, []);

  const play = (countryId, field, voiceOnly) => {
    const key = `${countryId}/${field}`;
    pronounce({
      countryId,
      field,
      voiceOnly,
      onStatus: (status) => setPlaying({ key, status })
    });
  };

  const rows = flags.map((flag) => ({
    flag,
    fields: SPEECH_FIELDS.filter(
      (field) => !onlyFlagged || isFlagged(planSpeech(flag.id, field, voices))
    )
  }));
  const flaggedCount = flags.reduce(
    (total, flag) =>
      total + SPEECH_FIELDS.filter((field) => isFlagged(planSpeech(flag.id, field, voices))).length,
    0
  );

  return (
    <main className="voice-test">
      <h1>Voice test</h1>
      <p>
        For parents. "Puck" and "Recording" play what the game plays first. "Voice" plays the device's own
        voice, used when there is no clip or it fails. Highlighted rows have no matching voice on this
        device.
      </p>
      {canUseSpeechSynthesis() ? null : <p role="alert">{SPEECH_NOT_SUPPORTED_MESSAGE}</p>}

      <details>
        <summary>{voices.length} voices on this device</summary>
        <ul>
          {voices.map((voice) => (
            <li key={`${voice.voiceURI}-${voice.lang}`}>
              {voice.lang} · {voice.name}
              {voice.localService ? '' : ' (needs internet)'}
              {voice.default ? ' (default)' : ''}
            </li>
          ))}
        </ul>
      </details>

      <label className="voice-filter">
        <input
          type="checkbox"
          checked={onlyFlagged}
          onChange={(event) => setOnlyFlagged(event.target.checked)}
        />
        Show only the {flaggedCount} highlighted fields
      </label>

      {rows
        .filter(({ fields }) => fields.length > 0)
        .map(({ flag, fields }) => (
          <section key={flag.id} aria-label={flag.name}>
            <h2>{flag.name}</h2>
            <table>
              <tbody>
                {fields.map((field) => (
                  <FieldRow
                    key={field}
                    countryId={flag.id}
                    field={field}
                    voices={voices}
                    status={playing.key === `${flag.id}/${field}` ? playing.status : ''}
                    onPlay={play}
                  />
                ))}
              </tbody>
            </table>
          </section>
        ))}
    </main>
  );
}

export default VoiceTest;
