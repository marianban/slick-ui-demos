import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const [destination] = process.argv.slice(2);
const site = resolve(destination);
const staticDemos = {
  'candy-text': ['index.html', 'styles.css', 'index.mjs', 'p5.func.js', 'HachiMaruPop-Regular.ttf', 'HachiMaruPop-OFL.txt'],
  'flow-field': ['index.html', 'styles.css', 'index.mjs', 'framework.mjs'],
  'underwater-button-effect': ['index.html', 'styles.css', 'script.js'],
};

for (const project of readdirSync('.', { withFileTypes: true })) {
  const { name } = project;
  const manifest = join(name, 'package.json');
  if (!project.isDirectory() || !existsSync(manifest)) continue;

  const { scripts } = JSON.parse(readFileSync(manifest, 'utf8'));
  if (!scripts?.build) {
    if (Object.hasOwn(staticDemos, name)) continue;
    throw new Error(`${name} needs a build script or an entry in staticDemos`);
  }

  console.log(`Building ${name}`);
  const options = { cwd: name, stdio: 'inherit' };
  try {
    execFileSync('npm', ['ci'], options);
    execFileSync('npm', ['run', 'build'], options);
  } catch (error) {
    throw new Error(`Build failed for ${name}`, { cause: error });
  }

  const outputs = ['dist', 'build'].filter(directory =>
    statSync(join(name, directory), { throwIfNoEntry: false })?.isDirectory()
  );
  const [output] = outputs;
  if (outputs.length !== 1 || !statSync(join(name, output, 'index.html'), { throwIfNoEntry: false })?.isFile()) {
    throw new Error(`${name} must produce either dist/index.html or build/index.html`);
  }

  cpSync(join(name, output), join(site, name, output), { recursive: true });
}

for (const [name, files] of Object.entries(staticDemos)) {
  const directory = join(site, name);
  mkdirSync(directory, { recursive: true });
  for (const file of files) {
    cpSync(join(name, file), join(directory, file));
  }
}
