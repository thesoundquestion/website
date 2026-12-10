import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const excluded = new Set(['.git', '.github', 'staging', 'tests', 'docs', 'assets', 'deployment', 'scripts', 'site-dist', '.pages-dist']);
const cache = new Map();
// Equipment topics are hash routes rendered by player.js, not static HTML anchors.
const equipmentTarget = path.resolve(root,'labs/equipment/index.html');
const equipmentTopics = new Set(JSON.parse(readFileSync(path.join(root,'labs/equipment/catalog.json'),'utf8')).pages.map(p=>p.id));
const equipmentPlayer = readFileSync(path.join(root,'labs/equipment/player.js'),'utf8');
import {validateCatalogue,renderIndex,renderQuestion} from '../scripts/questions-preview-model.mjs';
const questions=validateCatalogue(JSON.parse(readFileSync(path.join(root,'staging/questions/content.json'),'utf8')));
const generated=new Map([['questions/index.html',renderIndex(questions)],...questions.articles.map(a=>['questions/'+a.slug+'/index.html',renderQuestion(questions,a.slug)])].map(([p,html])=>[path.resolve(root,p),html]));
function read(file) {
 if (generated.has(file)) return generated.get(file);
 if (!cache.has(file)) cache.set(file, readFileSync(file, 'utf8'));
 return cache.get(file);
}
function pages(dir = root) {
 const files = [];
 for (const item of readdirSync(dir, { withFileTypes: true })) {
  if (item.isDirectory()) {
   if (!excluded.has(item.name)) files.push(...pages(path.join(dir, item.name)));
  } else if (item.name === 'index.html') files.push(path.join(dir, item.name));
 }
 return files;
}

test('every internal href/src from published page templates resolves to a staged file', () => {
 const missing = [];
 const invalidFragments = [];
 let checked = 0;
 const all = pages();
 for (const file of all) {
  const html = read(file);
  const base = 'https://site.invalid/' + path.relative(root, file).split(path.sep).join('/');
  for (const match of html.matchAll(/\b(?:href|src)\s*=\s*["']([^"']+)["']/gi)) {
   const href = match[1];
   if (/^(https?:|mailto:|tel:|data:|javascript:|#|\/\/)/i.test(href)) continue;
   let u;
   try { u = new URL(href, base); } catch { missing.push([path.relative(root,file),href,'malformed URL']); continue; }
   let sitePath;
   try { sitePath = decodeURIComponent(u.pathname).replace(/^\//, ''); }
   catch { missing.push([path.relative(root,file),href,'invalid encoding']); continue; }
   if (!sitePath) sitePath = 'index.html';
   else if (sitePath.endsWith('/') || !path.posix.extname(sitePath)) sitePath = sitePath.replace(/\/?$/, '/') + 'index.html';
   const target = path.resolve(root, sitePath);
   checked++;
   if (!target.startsWith(root + path.sep) && target !== path.join(root,'index.html')) {
    missing.push([path.relative(root,file),href,'outside root']); continue;
   }
   if (!generated.has(target) && (!existsSync(target) || !statSync(target).isFile())) {
    missing.push([path.relative(root,file),href,'missing target']); continue;
   }
   if (u.hash && target.endsWith('.html')) {
    const fragment = decodeURIComponent(u.hash.slice(1));
    const targetHtml = read(target);
    if (target===equipmentTarget && equipmentTopics.has(fragment) &&
        equipmentPlayer.includes('pages.findIndex(p => p.id === location.hash.slice(1))') &&
        equipmentPlayer.includes("addEventListener('hashchange', route)")) continue;
    if (!targetHtml.includes('id="' + fragment + '"') &&
        !targetHtml.includes("id='" + fragment + "'") &&
        !targetHtml.includes('name="' + fragment + '"') &&
        !targetHtml.includes("name='" + fragment + "'")) {
     invalidFragments.push([path.relative(root,file),href]);
    }
   }
  }
 }
 assert.ok(checked > 1000, 'expected broad sitewide coverage');
 assert.deepEqual(missing, [], 'broken local page or asset links');
 assert.deepEqual(invalidFragments, [], 'links to missing internal sections');
});