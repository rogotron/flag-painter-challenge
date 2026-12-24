import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { borderPath, greenlandPath, landPaths } from '../data/worldMapPaths.js';
import { MAP_HEIGHT, MAP_WIDTH, mapRegions } from '../data/mapRegions.js';
import { placeMarkers } from './placeMarkers.js';

const worldView = [0, 0, MAP_WIDTH, MAP_HEIGHT];
const allLand = Object.values(landPaths).join('');

// Soft patches of sand and high ground, painted on top of the green land.
const terrain = [
  { id: 'sahara', kind: 'sand', cx: 497, cy: 252, rx: 78, ry: 26 },
  { id: 'arabia', kind: 'sand', cx: 600, cy: 250, rx: 28, ry: 25 },
  { id: 'central-asia', kind: 'sand', cx: 642, cy: 207, rx: 48, ry: 22 },
  { id: 'gobi', kind: 'sand', cx: 733, cy: 196, rx: 58, ry: 16 },
  { id: 'thar', kind: 'sand', cx: 667, cy: 240, rx: 15, ry: 13 },
  { id: 'outback', kind: 'sand', cx: 831, cy: 389, rx: 52, ry: 27 },
  { id: 'kalahari', kind: 'sand', cx: 522, cy: 386, rx: 18, ry: 20 },
  { id: 'southwest', kind: 'sand', cx: 164, cy: 220, rx: 24, ry: 18 },
  { id: 'atacama', kind: 'sand', cx: 275, cy: 383, rx: 7, ry: 24 },
  { id: 'patagonia', kind: 'sand', cx: 279, cy: 451, rx: 10, ry: 24 },
  { id: 'himalaya', kind: 'rock', cx: 714, cy: 222, rx: 36, ry: 13 },
  { id: 'rockies', kind: 'rock', cx: 150, cy: 180, rx: 14, ry: 38 },
  { id: 'andes', kind: 'rock', cx: 265, cy: 345, rx: 8, ry: 32 },
  { id: 'alps', kind: 'rock', cx: 497, cy: 178, rx: 10, ry: 4 }
];

function MapArt({ view, onChooseRegion }) {
  return (
    <svg className="world-map-art" viewBox={view.join(' ')} aria-hidden="true">
      <defs>
        <radialGradient id="ocean-gradient" gradientUnits="userSpaceOnUse" cx="500" cy="250" r="620">
          <stop offset="0%" stopColor="#8fd3ee" />
          <stop offset="100%" stopColor="#4fa3d1" />
        </radialGradient>
        {/* From the snowy north, through forests, to the rainforests at the equator. */}
        <linearGradient id="land-gradient" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="520">
          <stop offset="4%" stopColor="#f3f8f6" />
          <stop offset="16%" stopColor="#c9d9c0" />
          <stop offset="24%" stopColor="#84b078" />
          <stop offset="38%" stopColor="#8fc06a" />
          <stop offset="50%" stopColor="#86bd62" />
          <stop offset="61%" stopColor="#4d9e4c" />
          <stop offset="72%" stopColor="#7db75c" />
          <stop offset="100%" stopColor="#8dbb6e" />
        </linearGradient>
        <radialGradient id="terrain-sand">
          <stop offset="45%" stopColor="#ecd193" />
          <stop offset="100%" stopColor="#ecd193" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="terrain-rock">
          <stop offset="20%" stopColor="#c4b78c" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#c4b78c" stopOpacity="0" />
        </radialGradient>
        <clipPath id="land-clip">
          <path d={allLand} />
        </clipPath>
      </defs>
      <rect x="0" y="0" width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#ocean-gradient)" />
      <path className="map-shallows" d={allLand} />
      <path className="map-land" d={allLand} />
      <g clipPath="url(#land-clip)">
        {terrain.map(({ id, kind, ...ellipse }) => (
          <ellipse key={id} fill={`url(#terrain-${kind})`} {...ellipse} />
        ))}
      </g>
      <path className="map-ice" d={greenlandPath} />
      <path className="map-borders" d={borderPath} />
      <path className="map-coast" d={allLand} />
      {onChooseRegion
        ? mapRegions.map((region) => (
            <path
              className="map-region-hit"
              d={landPaths[region.id]}
              key={region.id}
              onClick={() => onChooseRegion(region.id)}
            />
          ))
        : null}
    </svg>
  );
}

const usePanelWidth = () => {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const measure = () => setWidth(ref.current?.clientWidth || 0);
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  return [ref, width];
};

function RegionMap({ region, flags, panelWidth, onChoose }) {
  const [left, top, viewWidth, viewHeight] = region.view;
  // On a phone the map stays big enough to read and scrolls sideways.
  const width = Math.max(panelWidth, region.minWidth);
  const height = (width * viewHeight) / viewWidth;

  const markers = useMemo(
    () =>
      placeMarkers(
        flags.map((flag) => ({
          flag,
          x: (((flag.mapPosition.x / 100) * MAP_WIDTH - left) / viewWidth) * width,
          y: (((flag.mapPosition.y / 100) * MAP_HEIGHT - top) / viewHeight) * height
        })),
        width,
        height
      ),
    [flags, left, top, viewWidth, viewHeight, width, height]
  );

  return (
    <div className="map-canvas" style={{ width, height }}>
      <MapArt view={region.view} />
      <svg className="world-map-art map-leaders" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
        {markers.map(({ flag, x, y, pinX, pinY }) => (
          <g key={flag.id}>
            <line x1={x} y1={y} x2={pinX} y2={pinY} />
            <circle cx={x} cy={y} r="4" />
          </g>
        ))}
      </svg>
      {markers.map(({ flag, pinX, pinY, width: markerWidth, height: markerHeight }) => (
        <button
          className="map-marker"
          key={flag.id}
          type="button"
          style={{ left: pinX, top: pinY, width: markerWidth, height: markerHeight }}
          aria-label={`Select ${flag.name}`}
          title={flag.name}
          onClick={() => onChoose(flag)}
        >
          <span className="marker-label">{flag.name}</span>
        </button>
      ))}
    </div>
  );
}

function WorldMapSelector({ flags, onChoose }) {
  const [regionId, setRegionId] = useState(null);
  const [panelRef, panelWidth] = usePanelWidth();
  const region = mapRegions.find(({ id }) => id === regionId);
  const regionFlags = useMemo(
    () => flags.filter((flag) => flag.mapPosition?.region === regionId),
    [flags, regionId]
  );

  // Start a scrolling map in its middle.
  useEffect(() => {
    const panel = panelRef.current;
    if (panel) panel.scrollLeft = (panel.scrollWidth - panel.clientWidth) / 2;
  }, [regionId, panelRef, panelWidth]);

  return (
    <section aria-label="Choose a country from the world map">
      <p className="map-help" role="status">
        {region ? `${region.name}: tap a country.` : 'Tap a part of the world to zoom in.'}
      </p>
      <div className="map-region-buttons">
        {region ? (
          <button type="button" onClick={() => setRegionId(null)}>
            <ArrowLeft size={18} /> Whole world
          </button>
        ) : (
          mapRegions.map(({ id, name }) => (
            <button key={id} type="button" onClick={() => setRegionId(id)}>
              {name}
            </button>
          ))
        )}
      </div>
      <div className="world-map-panel" ref={panelRef}>
        {region ? (
          <RegionMap region={region} flags={regionFlags} panelWidth={panelWidth} onChoose={onChoose} />
        ) : (
          <MapArt view={worldView} onChooseRegion={setRegionId} />
        )}
      </div>
    </section>
  );
}

export default WorldMapSelector;
