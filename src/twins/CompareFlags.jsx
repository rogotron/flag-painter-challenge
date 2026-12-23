import { useState } from 'react';
import PaintedFlag from '../components/PaintedFlag.jsx';
import AreaRings from './AreaRings.jsx';
import { isTapInAreas } from './TappableFlag.jsx';

const getSize = (flag) => {
  const [, , width, height] = flag.viewBox.split(' ').map(Number);
  return { width, height };
};

// Two flags at the same height, one on top of the other. The slider uncovers
// the flag underneath, so shades and lengths can be compared directly.
function CompareFlags({ pair, bottom, top, isAnswered, onAnswer, renderName }) {
  const [slider, setSlider] = useState(pair.slider);
  const bottomSize = getSize(bottom);
  const topWidth = getSize(top).width / bottomSize.width;
  // How much of the top flag shows, as a share of its own width.
  const shown = Math.min(1, slider / topWidth);

  return (
    <div className="twin-compare">
      <div
        className="twin-tap"
        onClick={(event) => !isAnswered && onAnswer(isTapInAreas(event, pair.areas[bottom.id]))}
      >
        <PaintedFlag flag={bottom} colors={pair.look?.[bottom.id]} />
        <div className="twin-top" style={{ width: `${topWidth * 100}%`, clipPath: `inset(0 ${(1 - shown) * 100}% 0 0)` }}>
          <PaintedFlag flag={top} colors={pair.look?.[top.id]} />
        </div>
        <span className="twin-divider" style={{ left: `${slider * 100}%` }} />
        {isAnswered ? <AreaRings areas={pair.areas[bottom.id]} /> : null}
      </div>
      <input
        type="range"
        min="0"
        max="1"
        step="0.01"
        value={slider}
        aria-label={`Slide between ${top.name} and ${bottom.name}`}
        onChange={(event) => setSlider(Number(event.target.value))}
      />
      <div className="twin-compare-names">
        <div>◀ {renderName(top)}</div>
        <div>{renderName(bottom)} ▶</div>
      </div>
    </div>
  );
}

export default CompareFlags;
