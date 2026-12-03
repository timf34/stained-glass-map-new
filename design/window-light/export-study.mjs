// Export a self-contained review page so the comparisons also work offline.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { catalogue } from './catalogue.mjs';

const directory = path.dirname(fileURLToPath(import.meta.url));
const sharp = createRequire(new URL('../../stained-glass-map-new/package.json', import.meta.url))('sharp');
const destination = process.argv[2];
if (!destination) throw new Error('Provide the output HTML path.');

const entries = [];
for (const entry of catalogue) {
  const photo = path.resolve(directory, entry.url);
  const encode = async size => {
    const bytes = await sharp(photo).resize(size, size, {fit:'inside', withoutEnlargement:true})
      .webp({quality:88}).toBuffer();
    return 'data:image/webp;base64,' + bytes.toString('base64');
  };
  entries.push({...entry, url:await encode(1152), thumb:await encode(104)});
}
const template = await fs.readFile(path.join(directory, 'index.html'), 'utf8');
const projection = await fs.readFile(path.resolve(directory, '../../stained-glass-map-new/scripts/project-light.mjs'), 'utf8');
const page = template
  .replace(/^import .* from '.*\/project-light\.mjs';$/m, () => projection)
  .replace(/^import .* from '\.\/catalogue\.mjs';$/m, () => 'const catalogue = ' + JSON.stringify(entries).replaceAll('<','\\u003c') + ';');
const temporary = destination + '.' + process.pid + '.tmp';
try {
  await fs.writeFile(temporary, page);
  await fs.rename(temporary, destination);
} finally {
  await fs.rm(temporary, {force:true});
}
