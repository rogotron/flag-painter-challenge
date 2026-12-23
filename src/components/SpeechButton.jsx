import { Volume2 } from 'lucide-react';

function SpeechButton({ label, onSpeak }) {
  return (
    <button className="speech-button" type="button" onClick={onSpeak} aria-label={label} title={label}>
      <Volume2 size={17} />
    </button>
  );
}

export default SpeechButton;
