// Assemble the site in a private staging directory before replacing a previous build.
import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const manifest = '.anui-site-files.json';

function layout(dir, prefix = '') {
  const result = [];
  for (const entry of readdirSync(path.join(dir, prefix), { withFileTypes: true })) {
    const name = prefix ? prefix + '/' + entry.name : entry.name;
    if (entry.isSymbolicLink() || (!entry.isFile() && !entry.isDirectory())) {
      throw new Error('Unexpected entry in site output.');
    }
    result.push(name);
    if (entry.isDirectory()) result.push(...layout(dir, name));
  }
  return result.sort();
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.resolve(root, process.env.SITE_DIR || '_site');
const relative = path.relative(root, out);
const segments = relative.split(path.sep);
if (!relative || path.isAbsolute(relative) || segments.some(part => part.startsWith('.')) ||
    ['skills', 'scripts', 'site', 'node_modules'].includes(segments[0])) {
  throw new Error('Choose a build output directory inside the repository, separate from its sources.');
}
let parent = root;
for (const part of segments) {
  parent = path.join(parent, part);
  if (lstatSync(parent, { throwIfNoEntry: false })?.isSymbolicLink()) {
    throw new Error('Build output must not pass through a symbolic link.');
  }
}
mkdirSync(path.dirname(out), { recursive: true });

// Serialize builds for this destination, including the short swap-and-restore window.
const lock = out + '.anui-build-lock';
mkdirSync(lock);
try {
  const next = path.join(lock, 'next');
  const previous = path.join(lock, 'previous');
  cpSync(path.join(root, 'site'), next, { recursive: true });
  for (const name of readdirSync(path.join(root, 'skills'))) {
    const demo = path.join(root, 'skills', name, 'demo');
    if (existsSync(demo)) {
      cpSync(demo, path.join(next, 'skills', name, 'demo'), {
        recursive: true, filter: entry => path.relative(demo, entry).split(path.sep)[0] !== 'src',
      });
    }
  }
  const planned = layout(next);
  if (existsSync(out)) {
    const old = layout(out);
    const owned = old.includes(manifest);
    const expected = owned ? JSON.parse(readFileSync(path.join(out, manifest), 'utf8')) : planned;
    const actual = old.filter(name => name !== manifest);
    if (old.length && ((!owned && !actual.includes('skills/anui/demo/index.html')) ||
        !Array.isArray(expected) || actual.length !== expected.length ||
        actual.some((name, i) => name !== expected[i]))) {
      throw new Error('Existing files do not match the generated site layout. Choose an empty output directory.');
    }
  }
  writeFileSync(path.join(next, manifest), JSON.stringify(planned));
  if (existsSync(out)) {
    renameSync(out, previous);
  }
  try {
    renameSync(next, out);
  } catch (error) {
    if (existsSync(previous)) renameSync(previous, out);
    throw error;
  }
  rmSync(previous, { recursive: true, force: true });
  console.log('site → ' + relative);
} finally {
  // A failed restore leaves the previous build here for recovery.
  if (!existsSync(path.join(lock, 'previous'))) rmSync(lock, { recursive: true, force: true });
}
