// Draws an inline SVG onto a canvas of the given height. The SVG must carry its
// colors as attributes, because page styles do not reach the copy.
export const rasterizeSvg = async (svg, height) => {
  const [, , boxWidth, boxHeight] = svg.getAttribute('viewBox').split(' ').map(Number);
  const width = Math.round((height * boxWidth) / boxHeight);
  const copy = svg.cloneNode(true);
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  copy.setAttribute('width', width);
  copy.setAttribute('height', height);

  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    new XMLSerializer().serializeToString(copy)
  )}`;
  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = () => reject(new Error('The flag picture could not be drawn.'));
  });

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d').drawImage(image, 0, 0, width, height);
  return canvas;
};
