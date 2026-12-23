import SvgRegion from './SvgRegion.jsx';

// A finished flag, read-only. colors can replace single region colors.
function PaintedFlag({ flag, colors = {}, className, label }) {
  return (
    <svg className={className} viewBox={flag.viewBox} role="img" aria-label={label || `Flag of ${flag.name}`}>
      {flag.regions.map((region) => (
        <SvgRegion key={region.id} region={region} fill={colors[region.id] || region.correctColor} />
      ))}
    </svg>
  );
}

export default PaintedFlag;
