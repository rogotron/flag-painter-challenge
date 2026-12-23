import PaintedFlag from '../components/PaintedFlag.jsx';
import AreaRings from './AreaRings.jsx';
import { isInsideAreas } from './twinGame.js';

const EXTRA_REACH_PIXELS = 18;

export const isTapInAreas = (event, areas) => {
  const box = event.currentTarget.getBoundingClientRect();
  return isInsideAreas(
    areas,
    (event.clientX - box.left) / box.width,
    (event.clientY - box.top) / box.height,
    EXTRA_REACH_PIXELS / box.width,
    EXTRA_REACH_PIXELS / box.height
  );
};

function TappableFlag({ flag, colors, areas, isAnswered, onAnswer }) {
  return (
    <div className="twin-tap" onClick={(event) => !isAnswered && onAnswer(isTapInAreas(event, areas))}>
      <PaintedFlag flag={flag} colors={colors} />
      {isAnswered ? <AreaRings areas={areas} /> : null}
    </div>
  );
}

export default TappableFlag;
