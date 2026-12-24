// Gives every country a name tag on the map without any two tags overlapping.
// Tags start on their country and are pushed apart; a line shows where they belong.

const TAG_HEIGHT = 44; // a comfortable size for small fingers
const LETTER_WIDTH = 8;
const LONGEST_LINE = 14;
const GAP = 4;

const tagWidth = (name) => {
  const longestWord = Math.max(...name.split(' ').map((word) => word.length));
  const letters = Math.min(name.length, Math.max(LONGEST_LINE, longestWord));
  return Math.max(TAG_HEIGHT, Math.round(letters * LETTER_WIDTH + 22));
};

export const placeMarkers = (places, width, height) => {
  const tags = places.map((place) => ({
    ...place,
    pinX: place.x,
    pinY: place.y,
    width: tagWidth(place.flag.name),
    height: TAG_HEIGHT
  }));

  const keepInside = (tag) => {
    tag.pinX = Math.min(width - tag.width / 2 - GAP, Math.max(tag.width / 2 + GAP, tag.pinX));
    tag.pinY = Math.min(height - tag.height / 2 - GAP, Math.max(tag.height / 2 + GAP, tag.pinY));
  };

  for (let round = 0; round < 600; round += 1) {
    let moved = false;

    // Drift back towards the country, less and less, so tags settle close by.
    const pull = round < 400 ? 0.04 * (1 - round / 400) : 0;
    tags.forEach((tag) => {
      tag.pinX += (tag.x - tag.pinX) * pull;
      tag.pinY += (tag.y - tag.pinY) * pull;
    });

    for (let i = 0; i < tags.length; i += 1) {
      for (let j = i + 1; j < tags.length; j += 1) {
        const a = tags[i];
        const b = tags[j];
        const overlapX = (a.width + b.width) / 2 + GAP - Math.abs(a.pinX - b.pinX);
        const overlapY = (a.height + b.height) / 2 + GAP - Math.abs(a.pinY - b.pinY);
        if (overlapX <= 0.01 || overlapY <= 0.01) continue;

        moved = true;
        const axis = overlapX < overlapY ? 'X' : 'Y';
        const difference = a[`pin${axis}`] - b[`pin${axis}`] || a[axis.toLowerCase()] - b[axis.toLowerCase()];
        const push = ((axis === 'X' ? overlapX : overlapY) / 2) * (difference < 0 ? -1 : 1);
        a[`pin${axis}`] += push;
        b[`pin${axis}`] -= push;
      }
    }

    tags.forEach(keepInside);
    if (!moved && pull === 0) break;
  }

  return tags;
};
