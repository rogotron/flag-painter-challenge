import { isValidDesign } from './designModel.js';

const DESIGNS_STORAGE_KEY = 'myFlagDesigns';
const DRAFT_STORAGE_KEY = 'myFlagDraft';

const read = (key) => {
  try {
    return JSON.parse(window.localStorage.getItem(key));
  } catch {
    return null;
  }
};

const write = (key, value) => {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};

export const readDesigns = () => {
  const stored = read(DESIGNS_STORAGE_KEY);
  return Array.isArray(stored) ? stored.filter(isValidDesign) : [];
};

export const writeDesigns = (designs) => write(DESIGNS_STORAGE_KEY, designs);

// The flag being worked on, kept so a refresh does not lose it.
export const readDraft = () => {
  const draft = read(DRAFT_STORAGE_KEY);
  return isValidDesign(draft) ? draft : null;
};

export const writeDraft = (design) => write(DRAFT_STORAGE_KEY, design);
