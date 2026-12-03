import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import sharp from 'sharp';
import { windowPlacement, projectLight, exposeLight, outerMatte } from './project-light.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'public/window-light');
const width = 400, height = 270;
const subtle = .25;

async function createOverlay(bytes, picture, destination) {
  const source = sharp(bytes).rotate().toColourspace('srgb').ensureAlpha();
  const small = await source.clone().resize(112, 112, {fit:'inside'}).raw().toBuffer({resolveWithObject:true});
  const light = projectLight({...small.info, data:small.data}, width, height, picture);
  const rgb = exposeLight(light, width, height, subtle);
  const scale = 2;
  const background = await sharp(Buffer.from(rgb), {raw:{width,height,channels:3}})
    .resize(width * scale, height * scale).raw().toBuffer();
  // Keep the artwork intact. Only the surround and the outer black mounting
  // area receive light. Black on a screen-blended layer is fully transparent.
  const w = Math.max(1, Math.round(picture.width * scale)), h = Math.max(1, Math.round(picture.height * scale));
  const pixels = await source.clone().resize(w, h, {fit:'fill'}).raw().toBuffer();
  const matte = outerMatte({data:pixels, width:w, height:h, channels:4});
  for (let i=0; i<background.length; i++) background[i] = Math.max(0, background[i] - 6);
  const left = Math.round(picture.x * scale), top = Math.round(picture.y * scale);
  for (let y=0; y<h; y++) {
    for (let x=0; x<w; x++) {
      if (matte[y*w+x] && pixels[(y*w+x)*4+3]) {
        const i = ((top+y) * width * scale + left+x) * 3;
        background.fill(0, i, i+3);
      }
    }
  }
  await sharp(background,{raw:{width:width*scale,height:height*scale,channels:3}})
    .webp({lossless:true}).toFile(destination);
}

export async function prepareWindowLight() {
  const locationsDir = path.join(root,'src/content/locations');
  const urls = new Set();
  for (const name of await fs.readdir(locationsDir)) {
    if (!/\.ya?ml$/.test(name)) continue;
    const location = yaml.load(await fs.readFile(path.join(locationsDir,name),'utf8'));
    for (const window of location.windows) for (const photo of window.images) {
      if (/^\/images\/.*\.(webp|jpe?g|png|avif)$/i.test(photo.url)) urls.add(photo.url);
    }
  }

  await fs.mkdir(output,{recursive:true});
  const manifest = {};
  const recipe = Buffer.concat(await Promise.all([import.meta.url, new URL('./project-light.mjs',import.meta.url)].map(url=>fs.readFile(new URL(url)))));
  for (const url of [...urls].sort()) {
    const bytes = await fs.readFile(path.join(root,'public',url));
    const digest = createHash('sha256').update(recipe).update(bytes).digest('hex').slice(0,20);
    const filename = digest + '.webp';
    const destination = path.join(output,filename);
    const meta = await sharp(bytes).metadata();
    const aspect = meta.orientation >= 5 ? meta.height/meta.width : meta.width/meta.height;
    const picture = windowPlacement(width,height,aspect);
    if (!(await fs.stat(destination).catch(()=>null))) {
      const temporary = destination + '.' + process.pid + '.tmp';
      try {
        await createOverlay(bytes, picture, temporary);
        await fs.rename(temporary,destination);
      } finally { await fs.rm(temporary,{force:true}); }
    }
    manifest[url] = {url:'/window-light/'+filename, aspect, width:width/picture.width, height:height/picture.height, left:-picture.x/picture.width, top:-picture.y/picture.height};
  }
  const src = path.join(root,'src/generated');
  await fs.mkdir(src,{recursive:true});
  const file = path.join(src,'window-light.json');
  const data = JSON.stringify(manifest);
  if (await fs.readFile(file,'utf8').catch(()=>null) !== data) await fs.writeFile(file,data);
}
