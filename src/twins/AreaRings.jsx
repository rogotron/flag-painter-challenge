// Dashed outlines that show where the difference is after an answer.
function AreaRings({ areas }) {
  return (areas || [])
    .filter(([left, top, right, bottom]) => right - left < 1 || bottom - top < 1)
    .map(([left, top, right, bottom]) => (
      <span
        className="twin-ring"
        key={`${left}-${top}`}
        style={{
          left: `${left * 100}%`,
          top: `${top * 100}%`,
          width: `${(right - left) * 100}%`,
          height: `${(bottom - top) * 100}%`
        }}
      />
    ));
}

export default AreaRings;
