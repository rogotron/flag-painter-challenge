// Draws a flag as cloth: the picture is cut into thin upright slices and each one
// is shifted by a moving sine wave. The first slice never moves, and the wave
// grows toward the free end. strength 0 draws a flat flag.
export const drawWavingFlag = (context, picture, { width, height, top, seconds, strength }) => {
  const step = Math.max(2, Math.round(width / 340));
  const sourceScale = picture.width / width;
  const edge = [];

  for (let x = 0; x < width; x += step) {
    const along = x / width;
    const phase = along * Math.PI * 3.1 - seconds * 4.4;
    const ripple = Math.sin(phase) + 0.3 * Math.sin(phase * 1.7 + 1.3);
    const reach = Math.pow(along, 0.85);
    const y = top + strength * height * (0.075 * reach * ripple + 0.035 * along * along);
    const sliceWidth = Math.min(step, width - x);

    context.drawImage(
      picture,
      x * sourceScale,
      0,
      Math.max(1, sliceWidth * sourceScale),
      picture.height,
      x,
      y,
      // A slight overlap hides seams between slices.
      sliceWidth + (x + step < width ? 0.6 : 0),
      height
    );

    // Folds facing away from the light are darker, the others catch it.
    const fold = Math.cos(phase - 0.5) * Math.min(1, along * 2.2) * strength;
    context.fillStyle = fold > 0 ? `rgba(0, 0, 20, ${fold * 0.26})` : `rgba(255, 255, 255, ${-fold * 0.2})`;
    context.fillRect(x, y, sliceWidth, height);
    edge.push([x, y]);
  }

  edge.push([width, edge[edge.length - 1][1]]);

  // A fine outline keeps white flags visible against the sky.
  context.beginPath();
  edge.forEach(([x, y], index) => (index === 0 ? context.moveTo(x, y) : context.lineTo(x, y)));
  [...edge].reverse().forEach(([x, y]) => context.lineTo(x, y + height));
  context.closePath();
  context.lineWidth = Math.max(1, height / 170);
  context.lineJoin = 'round';
  context.strokeStyle = 'rgba(17, 17, 17, 0.55)';
  context.stroke();
};
