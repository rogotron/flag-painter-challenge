import { getAudioContext } from './fanfare.js';

// Turns blowing on the microphone into a wind level from 0 to 1. Only loudness is
// measured, here on the device: nothing is recorded, stored or sent.

const QUIETEST_FLOOR = -70; // decibels
const LOUDEST_FLOOR = -38;
const ABOVE_FLOOR = 12; // how much louder than the room counts as blowing
const FULL_GUST = 22; // how much louder still gives the strongest wind
const FLOOR_RISE_PER_SECOND = 1.5;
const MEASURE_MILLISECONDS = 33;

// Phones clean up speech by removing wind noise, which is the very thing needed here.
const MICROPHONE = {
  audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
};

// Call from a tap. Returns a function that turns the microphone off.
export const listenForBlowing = ({ onStart, onLevel, onUnavailable }) => {
  const audioContext = getAudioContext();
  let isStopped = false;
  let stream = null;
  let source = null;
  let intervalId = null;

  const stop = () => {
    isStopped = true;
    window.clearInterval(intervalId);
    source?.disconnect();
    stream?.getTracks().forEach((track) => track.stop());
  };

  const start = async () => {
    if (!audioContext || !navigator.mediaDevices?.getUserMedia) throw new Error('No microphone');
    stream = await navigator.mediaDevices.getUserMedia(MICROPHONE);
    // The scene may have closed while the permission question was open.
    if (isStopped) {
      stop();
      return;
    }

    await audioContext.resume();
    source = audioContext.createMediaStreamSource(stream);
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 1024;
    source.connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    let floor = LOUDEST_FLOOR;

    intervalId = window.setInterval(() => {
      analyser.getFloatTimeDomainData(samples);
      const power = samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length;
      const loudness = 10 * Math.log10(power + 1e-10);

      // The floor follows the quiet of the room: down quickly, up slowly.
      floor = loudness < floor
        ? floor + (loudness - floor) * 0.2
        : floor + (FLOOR_RISE_PER_SECOND * MEASURE_MILLISECONDS) / 1000;
      floor = Math.min(LOUDEST_FLOOR, Math.max(QUIETEST_FLOOR, floor));
      onLevel(Math.min(1, Math.max(0, (loudness - floor - ABOVE_FLOOR) / FULL_GUST)));
    }, MEASURE_MILLISECONDS);

    stream.getTracks().forEach((track) => {
      track.onended = () => !isStopped && onUnavailable();
    });
    onStart();
  };

  start().catch(() => {
    if (!isStopped) onUnavailable();
  });
  return stop;
};
