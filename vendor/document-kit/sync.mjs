// Refresh the vendored document-kit build from a checkout of the kit:
//
//   node vendor/document-kit/sync.mjs ../document-kit
//
// Builds the kit's library minified (its own vite.config.ts, `--minify`) into a
// scratch folder, then copies only the files reachable from the entries
// Knitterer imports (ENTRIES) into `runtime/` (`dist/` is ignored here), with the kit's licence and the
// reamkit notice. Record the kit's commit in UPSTREAM.md afterwards.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, mkdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const ENTRIES = ['index.js', 'docx.js', 'layout.js', 'pdf-attachments.js'];
const kit = resolve(process.argv[2] ?? '../document-kit');
const here = new URL('.', import.meta.url).pathname;
const scratch = mkdtempSync(join(tmpdir(), 'document-kit-'));
execFileSync('npx', ['vite', 'build', '--minify', '--outDir', scratch, '--emptyOutDir'], { cwd: kit, stdio: 'inherit' });

const files = new Set();
const visit = (file) => {
  if (files.has(file)) return;
  files.add(file);
  const source = readFileSync(join(scratch, file), 'utf8');
  for (const match of source.matchAll(/(?:from\s*|import\s*\(\s*|import\s+)["']\.\/([^"']+\.js)["']/g)) visit(match[1]);
};
ENTRIES.forEach(visit);

rmSync(join(here, 'runtime'), { recursive: true, force: true });
mkdirSync(join(here, 'runtime'));
let bytes = 0;
for (const file of [...files].sort()) {
  cpSync(join(scratch, file), join(here, 'runtime', file));
  bytes += statSync(join(scratch, file)).size;
}
for (const file of ['LICENSE', 'NOTICE-REAMKIT.md']) cpSync(join(kit, file), join(here, file));
rmSync(scratch, { recursive: true, force: true });
const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: kit, encoding: 'utf8' }).trim();
console.log(`${files.size} files, ${bytes} bytes, from document-kit ${commit}`);
