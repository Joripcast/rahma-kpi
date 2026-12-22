import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { minify: terserMinify } = require('next/dist/compiled/terser');

function minifyCssSafe(css) {
  // Preserve /* ... */ comments only if /*! ... */ (license), strip other comments and collapse whitespace safely
  return css
    .replace(/\/\*(?!!)[\s\S]*?\*\//g, '')
    .replace(/\s*([{}:;,>+~])\s*/g, '$1')
    .replace(/;}/g, '}')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

async function main() {
  const publicDir = path.resolve(process.cwd(), 'public');
  const appJsPath = path.join(publicDir, 'app.js');
  const appMinPath = path.join(publicDir, 'app.min.js');
  const cssPath = path.join(publicDir, 'styles.css');
  const cssMinPath = path.join(publicDir, 'styles.min.css');

  const [jsSource, cssSource] = await Promise.all([
    fs.readFile(appJsPath, 'utf8'),
    fs.readFile(cssPath, 'utf8')
  ]);

  const jsResult = await terserMinify(jsSource, {
    compress: {
      passes: 2,
      drop_debugger: true
    },
    mangle: true,
    format: {
      comments: false
    }
  });

  if (!jsResult || !jsResult.code) {
    throw new Error('Terser minification returned empty output for public/app.js');
  }

  const cssMinified = minifyCssSafe(cssSource);

  await Promise.all([
    fs.writeFile(appMinPath, jsResult.code, 'utf8'),
    fs.writeFile(cssMinPath, cssMinified, 'utf8')
  ]);

  const jsBeforeKb = (Buffer.byteLength(jsSource, 'utf8') / 1024).toFixed(1);
  const jsAfterKb = (Buffer.byteLength(jsResult.code, 'utf8') / 1024).toFixed(1);
  const cssBeforeKb = (Buffer.byteLength(cssSource, 'utf8') / 1024).toFixed(1);
  const cssAfterKb = (Buffer.byteLength(cssMinified, 'utf8') / 1024).toFixed(1);

  console.log(`Minified app.js: ${jsBeforeKb} KB -> app.min.js: ${jsAfterKb} KB`);
  console.log(`Minified styles.css: ${cssBeforeKb} KB -> styles.min.css: ${cssAfterKb} KB`);
}

main().catch((err) => {
  console.error('Asset minification failed:', err);
  process.exit(1);
});
