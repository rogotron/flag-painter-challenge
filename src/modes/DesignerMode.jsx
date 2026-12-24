import { useEffect, useReducer, useRef, useState } from 'react';
import {
  ArrowDownToLine, ArrowLeft, ArrowUpToLine, Check, Copy, Download, Flag, Pencil, Plus, Redo2, Trash2, Undo2
} from 'lucide-react';
import { speakText } from '../audio/player.js';
import ColorPalette from '../components/ColorPalette.jsx';
import SpeechButton from '../components/SpeechButton.jsx';
import SvgRegion from '../components/SvgRegion.jsx';
import { allPaletteColors, flags } from '../data/flags.js';
import DesignSvg from '../designer/DesignSvg.jsx';
import DesignerCanvas from '../designer/DesignerCanvas.jsx';
import { copyDesign, createDesign, createEditor, editorReducer } from '../designer/designModel.js';
import { readDesigns, readDraft, writeDesigns, writeDraft } from '../designer/designStorage.js';
import { symbols } from '../designer/symbols.js';
import {
  FLAG_HEIGHT, RATIOS, getFlagWidth, getTemplateRegions, getTemplateToggle, pickableTemplates
} from '../designer/templates.js';
import FlagpoleScene from '../flagpole/FlagpoleScene.jsx';
import { prepareFanfare } from '../flagpole/fanfare.js';
import { rasterizeSvg } from '../flagpole/rasterizeSvg.js';
import '../designer/designer.css';

const NAME_PROMPT = 'What is your flag called?';
const PNG_HEIGHT = 1000;
const FACT_MILLISECONDS = 3500;
const UNNAMED = 'My flag';
const TEMPLATE_GRAYS = ['#e3e6ea', '#a9b0b9', '#c7ccd3', '#8b939e'];

// The shared palette stores some names as code words, such as "skyBlue".
const designerColors = allPaletteColors.map((color) => ({
  ...color,
  name: { argentinaBlue: 'pale blue', swedenBlue: 'sea blue', skyBlue: 'sky blue', saffron: 'light orange' }[color.name] || color.name
}));

const hasContent = (design) =>
  Boolean(design) && (design.shapes.length > 0 || Object.keys(design.regionColors).length > 0);

const saveInto = (designs, design) =>
  designs.some((item) => item.id === design.id)
    ? designs.map((item) => (item.id === design.id ? design : item))
    : [design, ...designs];

const savePicture = async (svg, name) => {
  const canvas = await rasterizeSvg(svg, PNG_HEIGHT);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${(name || UNNAMED).replace(/[^\p{L}\p{N} _-]/gu, '').trim() || UNNAMED}.png`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
};

function TemplateThumbnail({ template, ratio }) {
  const regions = getTemplateRegions(template, ratio);
  // Pieces of one background share a gray.
  const groups = [...new Set(regions.map((region) => region.partOf || region.id))];

  return (
    <svg viewBox={`0 0 ${getFlagWidth(ratio)} ${FLAG_HEIGHT}`} aria-hidden="true">
      {regions.map((region) => {
        const Shape = region.type;
        return (
          <Shape
            key={region.id}
            {...region.attrs}
            fill={TEMPLATE_GRAYS[groups.indexOf(region.partOf || region.id) % TEMPLATE_GRAYS.length]}
            stroke="#5b6470"
            strokeWidth="3"
          />
        );
      })}
    </svg>
  );
}

// The game stores its flags 3:2, so the examples are fitted to their real shape:
// the square one is cropped around the middle and the long one is stretched.
function RatioExample({ option }) {
  const flag = flags.find((item) => item.id === option.exampleFlagId);

  return (
    <svg
      className="ratio-example-flag"
      viewBox={option.id === '1:1' ? '50 0 200 200' : flag.viewBox}
      preserveAspectRatio="none"
      style={{ width: option.width / 5.5, height: FLAG_HEIGHT / 5.5 }}
      aria-hidden="true"
    >
      {flag.regions.map((region) => (
        <SvgRegion key={region.id} region={region} fill={region.correctColor} />
      ))}
    </svg>
  );
}

function DesignEditor({ initialDesign, onDone, onBack }) {
  const [editor, dispatch] = useReducer(editorReducer, initialDesign, createEditor);
  const [selectedColor, setSelectedColor] = useState(designerColors[0].hex);
  const [fact, setFact] = useState('');
  const { design, selectedId } = editor;
  const selectedShape = design.shapes.find((shape) => shape.id === selectedId);
  const toggle = getTemplateToggle(design.template);

  useEffect(() => {
    writeDraft(hasContent(design) ? design : null);
  }, [design]);

  useEffect(() => {
    if (!fact) return undefined;
    const timeoutId = window.setTimeout(() => setFact(''), FACT_MILLISECONDS);
    return () => window.clearTimeout(timeoutId);
  }, [fact]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        dispatch({ type: event.shiftKey ? 'redo' : 'undo' });
        return;
      }

      if (!selectedShape) return;
      const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];

      if (move) {
        event.preventDefault();
        dispatch({
          type: 'change',
          change: { x: selectedShape.x + move[0] * 0.02, y: selectedShape.y + move[1] * 0.02 }
        });
      } else if (event.key === 'Delete' || event.key === 'Backspace') {
        dispatch({ type: 'delete' });
      } else if (event.key === 'Escape') {
        dispatch({ type: 'select', shapeId: null });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedShape]);

  const chooseColor = (hex) => {
    setSelectedColor(hex);
    if (selectedShape && selectedShape.color !== hex) {
      dispatch({ type: 'change', change: { color: hex } });
    }
  };

  const addShape = (shapeType) => {
    dispatch({ type: 'add', shapeType, color: selectedColor });
    setFact(symbols[shapeType].fact);
  };

  const tools = [
    ['Undo', Undo2, { type: 'undo' }, editor.past.length > 0],
    ['Redo', Redo2, { type: 'redo' }, editor.future.length > 0],
    ['Copy', Copy, { type: 'duplicate' }, Boolean(selectedShape)],
    ['Forward', ArrowUpToLine, { type: 'stack', step: 1 }, Boolean(selectedShape)],
    ['Back', ArrowDownToLine, { type: 'stack', step: -1 }, Boolean(selectedShape)],
    ['Delete', Trash2, { type: 'delete' }, Boolean(selectedShape)]
  ];
  const tip = selectedShape
    ? 'Drag to move. Tap a color to change it. Tap outside the shape when you are done.'
    : 'Pick a color and tap the flag, or add a shape.';

  return (
    <section className="game-layout designer">
      <div className="designer-header">
        <button className="icon-button" type="button" onClick={onBack} aria-label="Back to My Flags">
          <ArrowLeft size={22} />
        </button>
        <h1>Flag Designer</h1>
        <button className="action-button check" type="button" onClick={() => onDone(design)}>
          <Check size={20} /> Done
        </button>
      </div>

      <div className="play-area">
        <div className="canvas-panel">
          <DesignerCanvas editor={editor} dispatch={dispatch} selectedColor={selectedColor} />
          <div className="designer-toolbar" role="toolbar" aria-label="Editing tools">
            {tools.map(([label, Icon, action, isEnabled]) => (
              <button key={label} type="button" disabled={!isEnabled} onClick={() => dispatch(action)}>
                <Icon size={20} />
                <span>{label}</span>
              </button>
            ))}
          </div>
          <p className={`game-message ${fact ? 'designer-fact' : ''}`} role="status">
            {fact || tip}
          </p>
        </div>

        <aside className="tool-panel" aria-label="Colors and shapes">
          <ColorPalette
            colors={designerColors}
            selectedColor={selectedShape ? selectedShape.color : selectedColor}
            onSelectColor={chooseColor}
          />
          <div>
            <h2>Shapes</h2>
            <div className="symbol-tray">
              {Object.entries(symbols).map(([type, symbol]) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => addShape(type)}
                  aria-label={`Add ${symbol.label}`}
                  title={symbol.label}
                >
                  <svg viewBox="-56 -56 112 112" aria-hidden="true">
                    <path d={symbol.d} fill="#111111" />
                  </svg>
                </button>
              ))}
            </div>
            {toggle ? (
              <button
                className="action-button designer-toggle"
                type="button"
                onClick={() => dispatch({ type: 'template', template: toggle.nextTemplate })}
              >
                {toggle.label}
              </button>
            ) : null}
          </div>
        </aside>
      </div>
    </section>
  );
}

function DesignerMode({ onExit }) {
  const [designs, setDesigns] = useState(readDesigns);
  const [draft, setDraft] = useState(readDraft);
  const [step, setStep] = useState('gallery'); // gallery | ratio | template | edit | name | saved
  const [ratio, setRatio] = useState(RATIOS[0].id);
  const [current, setCurrent] = useState(null);
  const [name, setName] = useState('');
  const [raisedDesign, setRaisedDesign] = useState(null);
  const [problem, setProblem] = useState('');
  const savedSvgRef = useRef(null);

  const storeDesigns = (nextDesigns) => {
    setDesigns(nextDesigns);
    setProblem(
      writeDesigns(nextDesigns) ? '' : 'This device could not save your flags. It may be out of space.'
    );
  };

  const clearDraft = () => {
    writeDraft(null);
    setDraft(null);
  };

  // Starting something new keeps the unfinished flag instead of dropping it.
  const keepDraft = () => {
    if (hasContent(draft)) storeDesigns(saveInto(designs, draft));
    clearDraft();
  };

  const openGallery = () => {
    setDraft(readDraft());
    setStep('gallery');
  };

  const edit = (design) => {
    setCurrent(design);
    setStep('edit');
  };

  const saveCurrent = (event) => {
    event.preventDefault();
    const saved = { ...current, name: name.trim(), updatedAt: new Date().toISOString() };
    storeDesigns(saveInto(designs, saved));
    clearDraft();
    setCurrent(saved);
    setStep('saved');
  };

  const deleteDesign = (design) => {
    if (!window.confirm(`Are you sure? "${design.name || UNNAMED}" will be gone forever.`)) return;
    storeDesigns(designs.filter((item) => item.id !== design.id));
    if (draft?.id === design.id) clearDraft();
  };

  const raise = (design) => {
    prepareFanfare();
    setRaisedDesign(design);
  };

  const exportPicture = (svg, design) =>
    savePicture(svg, design.name).catch(() => setProblem('The picture could not be saved. Try again.'));

  const pageHeader = (title, onBack) => (
    <div className="designer-header">
      <button className="icon-button" type="button" onClick={onBack} aria-label="Go back">
        <ArrowLeft size={22} />
      </button>
      <h1>{title}</h1>
    </div>
  );

  let page;

  if (step === 'edit') {
    page = (
      <DesignEditor
        key={current.id}
        initialDesign={current}
        onBack={openGallery}
        onDone={(design) => {
          setCurrent(design);
          setName(design.name);
          setStep('name');
        }}
      />
    );
  } else if (step === 'ratio') {
    page = (
      <section className="home-panel designer">
        {pageHeader('Pick a flag shape', openGallery)}
        <div className="ratio-grid">
          {RATIOS.map((option) => (
            <button
              className="country-card"
              key={option.id}
              type="button"
              onClick={() => {
                setRatio(option.id);
                setStep('template');
              }}
            >
              <svg className="ratio-shape" viewBox={`0 0 ${option.width} ${FLAG_HEIGHT}`} style={{ width: option.width / 2.2 }} aria-hidden="true">
                <rect x="3" y="3" width={option.width - 6} height={FLAG_HEIGHT - 6} fill="#e3e6ea" stroke="#111111" strokeWidth="6" />
              </svg>
              <span>{option.title}</span>
              <span className="ratio-example">
                <RatioExample option={option} />
                {option.note}
              </span>
            </button>
          ))}
        </div>
      </section>
    );
  } else if (step === 'template') {
    page = (
      <section className="home-panel designer">
        {pageHeader('Pick a layout', () => setStep('ratio'))}
        <div className="template-grid">
          {pickableTemplates.map(({ id, caption }) => (
            <button
              className="country-card"
              key={id}
              type="button"
              onClick={() => {
                keepDraft();
                edit(createDesign(ratio, id));
              }}
            >
              <TemplateThumbnail template={id} ratio={ratio} />
              <span>{caption}</span>
            </button>
          ))}
        </div>
      </section>
    );
  } else if (step === 'name') {
    page = (
      <form className="home-panel designer name-form" onSubmit={saveCurrent}>
        {pageHeader('Name your flag', () => setStep('edit'))}
        <DesignSvg className="design-picture large" design={current} />
        <div className="name-prompt big-speech">
          <label htmlFor="flag-name">{NAME_PROMPT}</label>
          <SpeechButton label="Hear the question" onSpeak={() => speakText(NAME_PROMPT)} />
        </div>
        <input
          id="flag-name"
          type="text"
          maxLength={30}
          value={name}
          autoComplete="off"
          placeholder={UNNAMED}
          onChange={(event) => setName(event.target.value)}
        />
        <button className="action-button check" type="submit">
          <Check size={20} /> Save my flag
        </button>
      </form>
    );
  } else if (step === 'saved') {
    page = (
      <section className="home-panel designer name-form">
        {pageHeader(current.name || UNNAMED, openGallery)}
        <DesignSvg className="design-picture large" design={current} svgRef={savedSvgRef} />
        <div className="completion-actions">
          <button className="action-button check" type="button" onClick={() => raise(current)}>
            <Flag size={20} /> Raise it!
          </button>
          <button className="action-button" type="button" onClick={() => exportPicture(savedSvgRef.current, current)}>
            <Download size={20} /> Save picture
          </button>
          <button className="action-button" type="button" onClick={() => edit(current)}>
            <Pencil size={20} /> Keep editing
          </button>
          <button className="action-button" type="button" onClick={openGallery}>
            My Flags
          </button>
        </div>
      </section>
    );
  } else {
    page = (
      <section className="home-panel designer">
        {pageHeader('My Flags', onExit)}
        <div className="completion-actions gallery-start">
          <button className="action-button check" type="button" onClick={() => setStep('ratio')}>
            <Plus size={20} /> Make a new flag
          </button>
          {hasContent(draft) ? (
            <button className="action-button" type="button" onClick={() => edit(draft)}>
              <Pencil size={20} /> Finish my last flag
            </button>
          ) : null}
        </div>
        {designs.length > 0 ? (
          <div className="design-grid">
            {designs.map((design) => (
              <article className="design-card" key={design.id} aria-label={design.name || UNNAMED}>
                <DesignSvg className="design-picture" design={design} />
                <h2>{design.name || UNNAMED}</h2>
                <button className="action-button check" type="button" onClick={() => raise(design)}>
                  <Flag size={20} /> Raise it!
                </button>
                <div className="design-actions">
                  <button
                    type="button"
                    aria-label="Edit"
                    title="Edit"
                    onClick={() => {
                      if (draft?.id === design.id) edit(draft);
                      else {
                        keepDraft();
                        edit(design);
                      }
                    }}
                  >
                    <Pencil size={20} />
                  </button>
                  <button type="button" aria-label="Copy" title="Copy" onClick={() => storeDesigns([copyDesign(design), ...designs])}>
                    <Copy size={20} />
                  </button>
                  <button
                    type="button"
                    aria-label="Save picture"
                    title="Save picture"
                    onClick={(event) =>
                      exportPicture(event.currentTarget.closest('article').querySelector('.design-picture'), design)
                    }
                  >
                    <Download size={20} />
                  </button>
                  <button type="button" aria-label="Delete" title="Delete" onClick={() => deleteDesign(design)}>
                    <Trash2 size={20} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="game-message">Your flags will show up here. Make your first one!</p>
        )}
      </section>
    );
  }

  return (
    <main className="app-shell">
      {page}
      {problem ? <p className="game-message" role="alert">{problem}</p> : null}
      {raisedDesign ? (
        <FlagpoleScene
          title={raisedDesign.name || UNNAMED}
          onSpeak={() => speakText(raisedDesign.name || UNNAMED)}
          onClose={() => setRaisedDesign(null)}
        >
          <DesignSvg design={raisedDesign} />
        </FlagpoleScene>
      ) : null}
    </main>
  );
}

export default DesignerMode;
