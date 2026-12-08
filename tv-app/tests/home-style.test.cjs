'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const assets = path.join(__dirname, '../assets');
const src = fs.readFileSync(path.join(assets, 'app.js'), 'utf8');
const nodes = {};
let styleOn = false;
function node(id) {
  return nodes[id] || (nodes[id] = { innerHTML: '', textContent: '', classList: { toggle(name, value) { assert.equal(name, 'style2'); styleOn = value; } } });
}
const context = {
  $: node, S: { homeStyle: '1', msg: '<script>bad</script>' },
  events: () => [{ name: 'رمضان', days: 90 }, { name: 'يوم عرفة', days: 158 }],
  adhkarKind: () => 'evening', fmtDays: (n) => 'بعد ' + n + ' يوم',
  svg: () => '<svg></svg>',
  esc: (s) => s.replace(/</g, '&lt;').replace(/>/g, '&gt;'),
  show() {}, editMessage() {}, nowC: () => new Date(), eventText: () => ['عيد الفطر', 'التالي'],
  openModal: (html) => { nodes.modal = html; },
};
vm.createContext(context);
vm.runInContext(src.slice(src.indexOf('function arafahEvent('), src.indexOf('function renderCards()')), context);
context.applyHomeStyle();
assert.equal(styleOn, false, 'style 1 remains default');
context.S.homeStyle = '2';
context.applyHomeStyle();
assert.equal(styleOn, true);
context.renderPhotoCards(new Date());
assert.match(nodes.cards.innerHTML, /أذكار المساء/);
assert.match(nodes.cards.innerHTML, /158/);
assert.match(nodes.cards.innerHTML, /stroke-dasharray="153.42 276.46"/);
assert.match(nodes.cards.innerHTML, /&lt;script&gt;/);
assert.doesNotMatch(nodes.cards.innerHTML, /<script>/);
for (const id of ['cDhikr', 'cArt', 'cEv', 'cMsg']) assert.equal(typeof nodes[id].onok, 'function');
nodes.cEv.onok();
assert.match(nodes.modal, /رمضان/);
assert.match(nodes.modal, /يوم عرفة/);
context.adhkarKind = () => 'morning';
context.renderPhotoCards(new Date());
assert.match(nodes.cards.innerHTML, /أذكار الصباح/);
const css = fs.readFileSync(path.join(assets, 'home-style2.css'), 'utf8');
const selectors = css.replace(/\/\*[\s\S]*?\*\//g, '').match(/[^{}]+(?=\{)/g);
for (const selector of selectors) for (const part of selector.split(',')) assert.ok(part.trim().startsWith('#home.style2'), part);
for (const file of ['night', 'arafat', 'family']) assert.ok(fs.statSync(path.join(assets, 'home-style2', file + '.jpg')).size > 1000);
assert.match(src, /homeStyle: '1'/);
assert.match(src, /homeStyle: \{ label: 'شكل الشاشة الرئيسية'/);
console.log('PASS default, scoped CSS, both variants, four remote actions, real Arafah days/ring, escaped message and offline assets');
