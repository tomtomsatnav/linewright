// Puts a version made from the code into every script and style address in index.html, so browsers can never
// mix old and new files. Run `npm run stamp` after changing any of them; a unit test checks it was done.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const at = f => new URL(f, import.meta.url);
export function stamped(html = readFileSync(at('index.html'), 'utf8')) {
  const hash = createHash('sha256');
  for (const f of new Set([...html.matchAll(/([\w./-]+)\?v=/g)].map(m => m[1]))) hash.update(readFileSync(at(f)));
  return html.replace(/\?v=\w*/g, `?v=${hash.digest('hex').slice(0, 10)}`);
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) writeFileSync(at('index.html'), stamped());
