const commonsAudioUrl = (fileName) =>
  `https://commons.wikimedia.org/wiki/Special:Redirect/file/${fileName}`;

const commonsSourceUrl = (fileName) =>
  `https://commons.wikimedia.org/wiki/File:${fileName}`;

export const clip = (fileName, credit) => ({
  credit,
  sourceUrl: commonsSourceUrl(fileName),
  src: commonsAudioUrl(fileName)
});

export const recording = (...clips) => ({ clips });
