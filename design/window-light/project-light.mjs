// Build a small light field behind a photograph, using the bright glass as emitters.
// Both the review stills and an eventual preprocessor can use this without a browser.
export function windowPlacement(width, height, aspect) {
  const pictureHeight = Math.min(height * .73, width * .58 / aspect);
  const pictureWidth = pictureHeight * aspect;
  return { x: (width - pictureWidth) / 2, y: height * .045, width: pictureWidth, height: pictureHeight };
}

function findEmitters({ data, width, height, channels }) {
  // A hue histogram in each cell keeps ruby and emerald from averaging to brown.
  const cols = 5, rows = 7, bins = 18;
  const cells = Array.from({ length: cols * rows }, () =>
    Array.from({ length: bins + 1 }, () => ({ power: 0, x: 0, y: 0, rgb: [0, 0, 0] })));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * channels;
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]].map(v => v / 255);
      const hi = Math.max(r, g, b), lo = Math.min(r, g, b), chroma = hi - lo;
      if (hi < .25) continue;
      const hue = Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b);
      const bin = chroma < .12 ? bins : (Math.round(hue / (2 * Math.PI) * bins) + bins) % bins;
      const power = hi ** 2 * (chroma ** 1.3 + .007) * (channels === 4 ? data[i + 3] / 255 : 1);
      const u = (x + .5) / width, v = (y + .5) / height;
      const sample = cells[Math.floor(v * rows) * cols + Math.floor(u * cols)][bin];
      sample.power += power;
      sample.x += u * power;
      sample.y += v * power;
      [r, g, b].forEach((c, k) => { sample.rgb[k] += c / hi * power; });
    }
  }
  return cells.map(cell => cell.reduce((a, b) => a.power >= b.power ? a : b))
    .filter(sample => sample.power > 0)
    .map(s => ({
      x: s.x / s.power, y: s.y / s.power,
      rgb: s.rgb.map(c => (c / s.power) ** 1.65),
      power: Math.min(1, Math.sqrt(s.power * rows * cols / (width * height)) * 5),
    }));
}

// Geometry is expressed in stage pixels. Render this layer behind the original image.
export function projectLight(source, width, height, picture) {
  const light = new Float32Array(width * height * 3);
  const unit = Math.min(width, height);
  for (const emitter of findEmitters(source)) {
    const x0 = picture.x + emitter.x * picture.width, y0 = picture.y + emitter.y * picture.height;
    // A virtual sun above the window gives all shafts a common direction and a gentle spread.
    const tilt = .48 + (x0 - width * .5) / unit * .70;
    for (let y = Math.ceil(y0); y < height; y++) {
      const travel = (y - y0) / unit;
      const center = x0 + (y - y0) * tilt;
      const radius = unit * (.010 + travel * .052);
      const decay = Math.exp(-travel * 2.65) * emitter.power;
      const lo = Math.max(0, Math.floor(center - 5 * radius));
      const hi = Math.min(width - 1, Math.ceil(center + 5 * radius));
      for (let x = lo; x <= hi; x++) {
        const d = ((x - center) / radius) ** 2;
        const density = decay * (.38 * Math.exp(-d * 3.8) + .48 * Math.exp(-d * .55) + .14 * Math.exp(-d * .07));
        const i = (y * width + x) * 3;
        for (let c = 0; c < 3; c++) light[i + c] += density * emitter.rgb[c];
      }
    }
  }
  return light;
}

export function exposeLight(light, width, height, exposure) {
  const result = new Uint8ClampedArray(light.length);
  for (let y = 0; y < height; y++) {
    // Fade out before the caption starts.
    const edge = Math.max(0, Math.min(1, (1 - y / height) / .18));
    const fade = edge * edge * (3 - 2 * edge);
    for (let i = y * width * 3; i < (y + 1) * width * 3; i++) {
      result[i] = 6 + 210 * (1 - Math.exp(-exposure * fade * light[i]));
    }
  }
  return result;
}

// Some catalogue images have a nearly solid black mount. Let the illumination
// meet the glass at its silhouette, while keeping all interior detail opaque.
export function outerMatte({ data, width, height, channels }) {
  const mask = new Uint8Array(width * height).fill(255);
  const dark = i => Math.max(data[i*channels], data[i*channels+1], data[i*channels+2]) < 15;
  const corners = [0, width-1, (height-1)*width, width*height-1];
  if (corners.filter(dark).length < 3) return mask;
  function trim(start, step, length) {
    for (let n=0, i=start; n<length && dark(i); n++, i+=step) mask[i]=0;
  }
  for (let x=0; x<width; x++) {
    trim(x,width,height); trim(x+(height-1)*width,-width,height);
  }
  for (let y=0; y<height; y++) {
    trim(y*width,1,width); trim((y+1)*width-1,-1,width);
  }
  return mask;
}
