import { useLayoutEffect, useRef, useState } from 'react';
import { MoveDiagonal2, RotateCw } from 'lucide-react';
import SvgRegion from '../components/SvgRegion.jsx';
import { EMPTY_COLOR, getShapeTransform } from './DesignSvg.jsx';
import { snapPosition, snapRotation, sortShapes } from './designModel.js';
import { symbols } from './symbols.js';
import { FLAG_HEIGHT, getCantonSize, getFlagWidth, getTemplateRegions } from './templates.js';

const DRAG_START_PIXELS = 5;
const SNAP_PIXELS = 10;
const HANDLE_OVERHANG = 24; // how far a handle's middle may sit outside the flag
const CORNERS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const SIDES = [[0, -1], [0, 1], [-1, 0], [1, 0]];

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Where the two handles go, in screen pixels from the flag's top-left corner.
// They stay far enough from the shape's middle, and from each other, for small
// fingers, and they move to another corner or side when one is off the flag.
const placeHandles = (shape, flagPixels) => {
  const unit = (shape.scale * flagPixels.height) / 100;
  const [symbolWidth, symbolHeight] = symbols[shape.type].size;
  const center = { x: shape.x * flagPixels.width, y: shape.y * flagPixels.height };
  const angle = (shape.rotation * Math.PI) / 180;

  const placeAt = ([sideX, sideY], gap, minimum) => {
    const x = (sideX * symbolWidth * unit) / 2;
    const y = (sideY * symbolHeight * unit) / 2;
    const length = Math.hypot(x, y) || 1;
    const stretch = Math.max(length + gap, minimum) / length;
    return {
      x: center.x + (x * Math.cos(angle) - y * Math.sin(angle)) * stretch,
      y: center.y + (x * Math.sin(angle) + y * Math.cos(angle)) * stretch
    };
  };
  const isReachable = ({ x, y }) =>
    x >= -HANDLE_OVERHANG &&
    y >= -HANDLE_OVERHANG &&
    x <= flagPixels.width + HANDLE_OVERHANG &&
    y <= flagPixels.height + HANDLE_OVERHANG;
  const keepReachable = ({ x, y }) => ({
    x: Math.min(flagPixels.width + HANDLE_OVERHANG, Math.max(-HANDLE_OVERHANG, x)),
    y: Math.min(flagPixels.height + HANDLE_OVERHANG, Math.max(-HANDLE_OVERHANG, y))
  });

  const corners = CORNERS.map((corner) => placeAt(corner, 12, 50));
  const resize = keepReachable(corners.find(isReachable) || corners[0]);
  const sides = SIDES.map((side) => placeAt(side, 30, 56));
  const isClear = (point) => distance(point, resize) >= 48;
  const rotate =
    sides.find((point) => isReachable(point) && isClear(point)) ||
    sides.map(keepReachable).find(isClear) ||
    keepReachable({ x: resize.x, y: resize.y - 52 });

  return { resize, rotate };
};

function DesignerCanvas({ editor, dispatch, selectedColor }) {
  const { design, selectedId } = editor;
  const width = getFlagWidth(design.ratio);
  const canton = getCantonSize(width);
  const selectedShape = design.shapes.find((shape) => shape.id === selectedId);
  const stageRef = useRef(null);
  const svgRef = useRef(null);
  const pointersRef = useRef(new Map());
  const gestureRef = useRef(null);
  const ignoreClickRef = useRef(false);
  const [flagPixels, setFlagPixels] = useState({ width, height: FLAG_HEIGHT });
  const [guides, setGuides] = useState({});

  useLayoutEffect(() => {
    const measure = () => {
      const box = svgRef.current.getBoundingClientRect();
      setFlagPixels({ width: box.width, height: box.height });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(svgRef.current);
    return () => observer.disconnect();
  }, [width]);

  const handles = selectedShape ? placeHandles(selectedShape, flagPixels) : null;

  // --- Gestures: move, resize, rotate and pinch ---------------------------

  const toFlagPixels = (event) => {
    const box = svgRef.current.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  const startGesture = (mode, shape, start) => {
    gestureRef.current = {
      mode,
      shape,
      start,
      center: { x: shape.x * flagPixels.width, y: shape.y * flagPixels.height },
      hasMoved: false
    };
  };

  const handlePointerDown = (event) => {
    if (event.button > 0) return;
    const pointers = pointersRef.current;
    const point = toFlagPixels(event);
    if (pointers.size === 0) ignoreClickRef.current = false;
    pointers.set(event.pointerId, point);

    if (pointers.size === 2 && selectedShape) {
      const [first, second] = [...pointers.values()];
      ignoreClickRef.current = true;
      [...pointers.keys()].forEach((id) => stageRef.current.setPointerCapture(id));
      // The first finger may already be dragging: carry on as the same undo step.
      const isUnderway = gestureRef.current?.hasMoved;
      startGesture('pinch', selectedShape, null);
      gestureRef.current.startDistance = Math.max(20, distance(first, second));
      gestureRef.current.hasMoved = isUnderway;
      setGuides({});
      return;
    }

    if (pointers.size > 1) return;

    const handle = event.target.closest('[data-handle]')?.dataset.handle;
    const shapeId = event.target.closest('[data-shape]')?.dataset.shape;

    if (handle) {
      startGesture(handle, selectedShape, point);
    } else if (shapeId) {
      dispatch({ type: 'select', shapeId });
      startGesture('move', design.shapes.find((shape) => shape.id === shapeId), point);
    } else {
      return; // a tap on the flag itself is handled as a click
    }

    stageRef.current.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event) => {
    const pointers = pointersRef.current;
    const gesture = gestureRef.current;
    if (!pointers.has(event.pointerId)) return;
    const point = toFlagPixels(event);
    pointers.set(event.pointerId, point);
    if (!gesture) return;

    if (!gesture.hasMoved) {
      if (gesture.start && distance(point, gesture.start) < DRAG_START_PIXELS) return;
      gesture.hasMoved = true;
      dispatch({ type: 'gesture-start' });
    }

    const { mode, shape, start, center } = gesture;
    let change;

    if (mode === 'move') {
      const snapped = snapPosition(
        design.ratio,
        shape.x + (point.x - start.x) / flagPixels.width,
        shape.y + (point.y - start.y) / flagPixels.height,
        (SNAP_PIXELS * FLAG_HEIGHT) / flagPixels.height
      );
      setGuides(snapped.guides);
      change = { x: snapped.x, y: snapped.y };
    } else if (mode === 'resize') {
      change = { scale: (shape.scale * distance(point, center)) / distance(start, center) };
    } else if (mode === 'rotate') {
      const angleOf = ({ x, y }) => (Math.atan2(y - center.y, x - center.x) * 180) / Math.PI;
      change = { rotation: snapRotation(shape.rotation + angleOf(point) - angleOf(start)) };
    } else {
      if (pointers.size < 2) return;
      const [first, second] = [...pointers.values()];
      change = { scale: (shape.scale * distance(first, second)) / gesture.startDistance };
    }

    dispatch({ type: 'gesture-change', change });
  };

  const handlePointerEnd = (event) => {
    if (!pointersRef.current.delete(event.pointerId)) return;
    const gesture = gestureRef.current;
    if (!gesture) return;
    if (gesture.mode === 'pinch' && pointersRef.current.size > 0) return;
    if (gesture.hasMoved) dispatch({ type: 'gesture-end' });
    gestureRef.current = null;
    setGuides({});
    // The browser may still send a click for this gesture. It is not a tap on the flag.
    ignoreClickRef.current = true;
    window.setTimeout(() => {
      ignoreClickRef.current = false;
    }, 60);
  };

  // --- Taps ----------------------------------------------------------------

  const handleRegionTap = (regionId) => {
    if (ignoreClickRef.current) return;
    if (selectedId) dispatch({ type: 'select', shapeId: null });
    else dispatch({ type: 'fill', regionId, color: selectedColor });
  };

  const handleStageClick = (event) => {
    if (event.target === stageRef.current && !ignoreClickRef.current && selectedId) {
      dispatch({ type: 'select', shapeId: null });
    }
  };

  const guideProps = { stroke: '#1f5fbf', strokeWidth: 1.2, strokeDasharray: '6 5', opacity: 0.75, fill: 'none', pointerEvents: 'none' };

  return (
    <div
      className="designer-stage"
      ref={stageRef}
      style={{ '--flag-ratio': width / FLAG_HEIGHT }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onClick={handleStageClick}
    >
      <div className="designer-flag">
        <svg ref={svgRef} viewBox={`0 0 ${width} ${FLAG_HEIGHT}`} aria-label="Your flag">
          {getTemplateRegions(design.template, design.ratio).map((region) => (
            <SvgRegion
              key={region.id}
              className="flag-region"
              region={{ ...region, stroke: '#111111', strokeWidth: 1.2 }}
              fill={design.regionColors[region.id] || EMPTY_COLOR}
              onActivate={handleRegionTap}
            />
          ))}
          {sortShapes(design.shapes).map((shape) => {
            const symbol = symbols[shape.type];
            const pixelsPerUnit = (shape.scale * flagPixels.height) / 100;
            return (
              <g
                key={shape.id}
                className="designer-shape"
                data-shape={shape.id}
                role="button"
                tabIndex={0}
                aria-label={`Select ${symbol.label}`}
                aria-pressed={shape.id === selectedId}
                transform={getShapeTransform(shape, width)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    dispatch({ type: 'select', shapeId: shape.id });
                  }
                }}
              >
                {/* An invisible wide outline makes thin and small shapes easy to grab. */}
                <path d={symbol.d} fill={shape.color} stroke="transparent" strokeWidth={20 / pixelsPerUnit} pointerEvents="all" />
                {shape.id === selectedId ? (
                  <rect
                    x={-symbol.size[0] / 2}
                    y={-symbol.size[1] / 2}
                    width={symbol.size[0]}
                    height={symbol.size[1]}
                    fill="none"
                    stroke="#111111"
                    strokeDasharray="5 4"
                    strokeWidth="2"
                    vectorEffect="non-scaling-stroke"
                    // The whole box drags, so a hollow crescent can be grabbed anywhere.
                    pointerEvents="all"
                  />
                ) : null}
              </g>
            );
          })}
          {guides.x !== undefined ? <path d={`M${guides.x * width} 0 V${FLAG_HEIGHT}`} {...guideProps} /> : null}
          {guides.y !== undefined ? <path d={`M0 ${guides.y * FLAG_HEIGHT} H${width}`} {...guideProps} /> : null}
          {guides.canton ? (
            <path
              d={`M0 0 H${canton.width} V${canton.height} H0 Z M${canton.width / 2} 0 V${canton.height} M0 ${canton.height / 2} H${canton.width}`}
              {...guideProps}
            />
          ) : null}
        </svg>

        {handles ? (
          <>
            <button
              className="designer-handle"
              data-handle="resize"
              type="button"
              aria-label="Drag to change size. Use plus and minus keys."
              style={{ left: handles.resize.x, top: handles.resize.y }}
              onKeyDown={(event) => {
                const step = { '+': 1.1, '=': 1.1, '-': 1 / 1.1 }[event.key];
                if (step) dispatch({ type: 'change', change: { scale: selectedShape.scale * step } });
              }}
            >
              <MoveDiagonal2 size={20} />
            </button>
            <button
              className="designer-handle"
              data-handle="rotate"
              type="button"
              aria-label="Drag to turn. Press Enter to turn a little."
              style={{ left: handles.rotate.x, top: handles.rotate.y }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  dispatch({ type: 'change', change: { rotation: (selectedShape.rotation + 15) % 360 } });
                }
              }}
            >
              <RotateCw size={20} />
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}

export default DesignerCanvas;
