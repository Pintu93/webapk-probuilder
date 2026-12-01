#!/usr/bin/env node
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'dist-html');
const outputHtmlPath = path.join(rootDir, 'cg-fire-standalone.html');

console.log('[build:html] Building single-bundle production assets...');
fs.rmSync(outDir, { recursive: true, force: true });

execSync('npx vite build', {
  cwd: rootDir,
  stdio: 'inherit',
  env: { ...process.env, SINGLE_FILE: '1' },
});

const builtHtmlPath = path.join(outDir, 'index.html');
if (!fs.existsSync(builtHtmlPath)) {
  throw new Error(`Expected built HTML at ${builtHtmlPath}`);
}

let html = fs.readFileSync(builtHtmlPath, 'utf8');

// 1. Inline icon.svg and apple-touch-icon.png as data URIs
const iconSvgPath = path.join(rootDir, 'public', 'icon.svg');
if (fs.existsSync(iconSvgPath)) {
  const svgB64 = fs.readFileSync(iconSvgPath).toString('base64');
  html = html.replace(
    /href="\/icon\.svg"/g,
    `href="data:image/svg+xml;base64,${svgB64}"`
  );
}

const touchIconPath = path.join(rootDir, 'public', 'apple-touch-icon.png');
if (fs.existsSync(touchIconPath)) {
  const pngB64 = fs.readFileSync(touchIconPath).toString('base64');
  html = html.replace(
    /href="\/apple-touch-icon\.png"/g,
    `href="data:image/png;base64,${pngB64}"`
  );
}

// 2. Inline all built CSS <link rel="stylesheet"> tags
html = html.replace(
  /<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["'][^>]*\/?>/gi,
  (match, href) => {
    if (/^https?:\/\//i.test(href)) return match;
    const cleanHref = href.replace(/^\.?\//, '');
    const cssPath = path.join(outDir, cleanHref);
    if (!fs.existsSync(cssPath)) return match;
    const css = fs.readFileSync(cssPath, 'utf8');
    return `<style>\n${css}\n</style>`;
  }
);

// 3. Remove any modulepreload links that pointed to inlined chunks
html = html.replace(/<link\b[^>]*rel=["']modulepreload["'][^>]*\/?>\s*/gi, '');

// 4. Inline all built JS <script type="module" src="..."> tags
let inlinedScriptCount = 0;
html = html.replace(
  /<script\b[^>]*src=["']([^"']+)["'][^>]*><\/script>/gi,
  (match, src) => {
    if (/^https?:\/\//i.test(src)) return match;
    const cleanSrc = src.replace(/^\.?\//, '');
    const jsPath = path.join(outDir, cleanSrc);
    if (!fs.existsSync(jsPath)) return match;
    const js = fs.readFileSync(jsPath, 'utf8').replace(/<\/script/gi, '<\\/script');
    inlinedScriptCount++;
    return `<script type="module">\n${js}\n</script>`;
  }
);

if (inlinedScriptCount === 0) {
  throw new Error('Failed to inline any JavaScript bundle into standalone HTML.');
}

// 5. Inject lightweight offline image fallback so map preview thumbnails look crisp even on file://
const fallbackScript = `<script>
(function(){
  window.addEventListener('error', function(e){
    var t = e && e.target;
    if (!t || t.tagName !== 'IMG' || t.dataset.cgFallback) return;
    t.dataset.cgFallback = '1';
    var label = (t.alt || 'CG FIRE').slice(0, 22).replace(/[<>&"]/g, '');
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#1e293b"/></linearGradient></defs><rect width="320" height="180" fill="url(#g)"/><rect x="8" y="8" width="304" height="164" fill="none" stroke="#f59e0b" stroke-opacity="0.45" stroke-width="2" rx="8"/><text x="160" y="96" text-anchor="middle" fill="#fbbf24" font-family="sans-serif" font-weight="700" font-size="18">' + label + '</text></svg>';
    t.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }, true);
})();
</script>`;

html = html.replace('</head>', `${fallbackScript}\n  </head>`);

fs.writeFileSync(outputHtmlPath, html, 'utf8');
fs.rmSync(outDir, { recursive: true, force: true });

const sizeKb = (fs.statSync(outputHtmlPath).size / 1024).toFixed(1);
console.log(`[build:html] Generated standalone single HTML file: cg-fire-standalone.html (${sizeKb} KB)`);
