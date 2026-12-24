import SvgRegion from '../components/SvgRegion.jsx';
import { sortShapes } from './designModel.js';
import { symbols } from './symbols.js';
import { FLAG_HEIGHT, getFlagWidth, getTemplateRegions } from './templates.js';

const EMPTY_COLOR = '#ffffff';

export const getRegionColor = ({ regionColors }, region) =>
  regionColors[region.id] || regionColors[region.partOf] || EMPTY_COLOR;

export const getShapeTransform = (shape, width) =>
  `translate(${shape.x * width} ${shape.y * FLAG_HEIGHT}) rotate(${shape.rotation}) scale(${(shape.scale * FLAG_HEIGHT) / 100})`;

// A finished design, read-only: gallery pictures, the flagpole and PNG export.
function DesignSvg({ design, className, svgRef }) {
  const width = getFlagWidth(design.ratio);

  return (
    <svg
      className={className}
      ref={svgRef}
      viewBox={`0 0 ${width} ${FLAG_HEIGHT}`}
      role="img"
      aria-label={design.name || 'My flag'}
    >
      {getTemplateRegions(design.template, design.ratio).map((region) => {
        const color = getRegionColor(design, region);
        // An outline in the same color closes hairline gaps between regions.
        return (
          <SvgRegion
            key={region.id}
            region={{ ...region, stroke: color, strokeWidth: 0.5 }}
            fill={color}
          />
        );
      })}
      {sortShapes(design.shapes).map((shape) => (
        <path
          key={shape.id}
          d={symbols[shape.type].d}
          fill={shape.color}
          transform={getShapeTransform(shape, width)}
        />
      ))}
    </svg>
  );
}

export default DesignSvg;
