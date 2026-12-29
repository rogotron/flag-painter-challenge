# Flag Painter Challenge

A kid-friendly React + Vite game where players choose a country, paint outlined SVG flag regions, and check whether each region has the right color.

## Run Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Project Structure

- `src/App.jsx` manages country selection, painting, scoring, checking answers, reset, and hints.
- `src/data/flags.js` stores every flag locally as reusable SVG region data.
- `src/components/FlagCanvas.jsx` renders clickable inline SVG regions from the data model.
- `src/components/ColorPalette.jsx` renders per-flag paint swatches.
- `src/components/CountrySelect.jsx` renders country cards and difficulty filters.
- `src/styles.css` contains the responsive game styling.

## Game Modes

- **Flag Painter** and **Flag Reveal** use the flags in `src/data/flags.js`.
- **Flag Designer** (`src/modes/DesignerMode.jsx`, `src/designer/`): `templates.js` holds the layouts, `symbols.js` the shapes and their facts, `designModel.js` the editing rules, snapping and undo. Designs are plain JSON in localStorage.
- **Twin Flags** (`src/modes/TwinFlagsMode.jsx`, `src/twins/`): pairs and their notes are in `src/data/twinFlags.js`.
- **Flagpole** (`src/flagpole/`): full-screen scene that raises any flag given to it as one inline SVG. `breath.js` turns blowing on the microphone into wind; it only measures loudness on the device.
- `src/data/libraryFlags.js` holds flags that are built like the others but are not in the painting list yet. To make one paintable, move it into `flags.js` and add its country facts.

## World Map

- `src/components/WorldMapSelector.jsx` shows the world, then zooms into a region from `src/data/mapRegions.js`.
- A flag's `mapPosition` is a percentage of the whole map (Miller projection) plus its region id.
- `src/components/placeMarkers.js` spreads the name tags so none overlap.
- `src/data/worldMapPaths.js` holds generated outlines from Natural Earth (public domain).

## Pronunciation

- `src/audio/player.js` plays a clip when there is one and falls back to the device's voice.
- Hello and goodbye use human recordings where available. Country names and capitals are spoken by Puck, questions and Twin Flags notes by Heart: two [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) voices (Apache 2.0), saved in `public/voices`.
- After adding a country, run `scripts/make-voice-clips.mjs` (its first lines explain how).
- After adding a country, also run `scripts/make-intro-song.mjs`. It makes the country song on the home screen (`public/intro-song.mp3`): an original tune with six Kokoro voices taking turns to name every country in rhyming lines. The words are in `LYRICS`, the voices in `SINGERS`, and `src/data/introSong.js` tells `src/components/IntroSong.jsx` which flag to show when.
- `src/audio/speechPlan.js` chooses the words, language and voice.
- `src/data/speakAs.js` holds optional spoken text for names, capitals and greetings, separate from the text on screen.
- `/voice-test` is a parent-only page, not linked from the game, for hearing every field on a device.
- `node scripts/verify-speech.mjs` checks the speech data and voice rules.

## Flag Data Model

Every flag in `src/data/flags.js` has:

- `id`: unique country id.
- `name`: display name.
- `difficulty`: `easy`, `medium`, or `hard`.
- `viewBox`: SVG coordinate system, such as `0 0 300 200`.
- `palette`: paint colors available for that flag.
- `previewColors`: small country-card preview stripes.
- `regions`: clickable SVG shapes.

Every region has:

- `id`: unique region id inside the flag.
- `label`: child-friendly region name.
- `type`: `rect`, `circle`, `polygon`, or `path`.
- `attrs`: SVG attributes for that shape.
- `correctColor`: hex color checked by the game.
- `stroke`, `strokeWidth`: optional outline settings.
- `hint`: optional hint text shown when the player uses a hint.

## Region Examples

Rectangle:

```js
{
  id: 'top-stripe',
  label: 'Top stripe',
  type: 'rect',
  attrs: { x: 0, y: 0, width: 300, height: 66 },
  correctColor: '#d62828',
  hint: 'Red is the top stripe.'
}
```

Circle:

```js
{
  id: 'center-circle',
  label: 'Center circle',
  type: 'circle',
  attrs: { cx: 150, cy: 100, r: 44 },
  correctColor: '#d62828'
}
```

Polygon:

```js
{
  id: 'diamond',
  label: 'Diamond',
  type: 'polygon',
  attrs: { points: '150,25 270,100 150,175 30,100' },
  correctColor: '#f5c542'
}
```

Path:

```js
{
  id: 'curved-band',
  label: 'Curved band',
  type: 'path',
  attrs: { d: 'M105 92 C132 82 171 84 197 104 L190 115 C164 96 133 96 110 106 Z' },
  correctColor: '#ffffff'
}
```

## Simplifying Complex Flags

Keep regions large enough for kids to tap. For detailed emblems, use a simplified placeholder shape instead of trying to draw every detail. A circle, shield, badge, star group, or short path is usually enough for gameplay. Prefer major visual regions first: stripes, triangles, diamonds, circles, borders, and simple emblems.
