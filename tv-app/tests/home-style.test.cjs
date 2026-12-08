'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const assets = path.join(__dirname, '../assets');
const src = fs.readFileSync(path.join(assets, 'app.js'), 'utf8');
const nodes = {};
let styleOn = false, opened = '', edited = false, period = {m:8,d:20};
function node(id) {
  return nodes[id] || (nodes[id] = { id, style: {}, children: [], textContent: '', innerHTML: '',
    classList: { add() {}, toggle(name,value) {styleOn=value;} }, setAttribute(k,v) {this[k]=v;},
    appendChild(el) {this.children.push(el);if(el.id)nodes[el.id]=el;} });
}
Object.defineProperty(node('cards'),'innerHTML',{set(html) {
  this.html=html;this.children=['cDhikr','cArt','cEv','cMsg'].map(id=>{delete nodes[id];return node(id);});
  ['evT','evS','cArtImg'].forEach(id=>{delete nodes[id];node(id);});
},get(){return this.html;}});
const photo={id:'p:test',name:'لوحة مختارة',src:'photos/minarets.jpg',pos:'40% 60%'};
const ctx = {
  $:node,S:{homeStyle:'1',cur:photo.id,msg:'<script>bad</script>'},
  hij:()=>period,nowC:()=>new Date(2026,11,8),findItem:()=>photo,itemSrc:async()=>photo.src,
  fmtDays:n=>'بعد '+n+' يوم',adhkarKind:()=> 'evening',svg:()=>'<svg></svg>',
  esc:s=>String(s).replace(/</g,'&lt;').replace(/>/g,'&gt;'),
  show:id=>{opened=id;},editMessage:()=>{edited=true;},applyPrayerWidgetSize(){},
  document:{createElement:tag=>({tag,style:{}})},
};
vm.createContext(ctx);
vm.runInContext(src.slice(src.indexOf('let evCache'),src.indexOf('function renderHomeBg()')),ctx);
const names=['رمضان','عيد الفطر','يوم عرفة','عيد الأضحى','يوم التأسيس','اليوم الوطني'];
const fixtures=names.map((name,i)=>({name,days:60+i*12}));
ctx.events=()=>fixtures;
ctx.adhkarKind=()=> 'evening';
ctx.dhikrKind='';ctx.dhikrIdx=0;ctx.dhikrLeft=null;
(async()=>{
ctx.applyHomeStyle();assert.equal(styleOn,false);
const states=[];
for(const style of ['1','2']){
 ctx.S.homeStyle=style;vm.runInContext('evIdx=0',ctx);ctx.applyHomeStyle();ctx.renderCards();
 assert.match(nodes.cards.innerHTML,/لوحة مختارة/);
 assert.match(nodes.cards.innerHTML,/&lt;script&gt;/);
 assert.doesNotMatch(nodes.cards.innerHTML,/<script>/);
 const cycle=[];
 for(let i=0;i<=fixtures.length;i++){
  const state=ctx.eventState(ctx.nowC());
  cycle.push(state.text);
  assert.equal(nodes.evT.textContent,state.text[0]);
  assert.equal(nodes.evS.textContent,state.text[1]);
  if(style==='2'){
   const file=ctx.eventPhoto(state.name);
   assert.ok(fs.statSync(path.join(assets,file)).size>1000);
   assert.ok(nodes.cEv.style.backgroundImage.includes(file));
   assert.ok(nodes.eventRing.innerHTML.includes((ctx.eventProgress(state)*276.46).toFixed(2)));
  }
  nodes.cEv.onok();
 }
 states.push(cycle);
 await Promise.resolve();
 if(style==='2')assert.ok(nodes.cArt.style.backgroundImage.includes(photo.src));
 assert.equal(nodes.cArtImg.children[0].src,photo.src);
 nodes.cArt.onok();assert.equal(opened,'pick');
 nodes.cDhikr.onok();assert.equal(opened,'adhkar');
 nodes.cMsg.onok();assert.equal(edited,true);
}
assert.deepEqual(states[0],states[1],'both styles cycle the exact same title/countdown list and wrap');
assert.equal(new Set(names.map(ctx.eventPhoto)).size,6);
assert.ok(fs.existsSync(path.join(assets,ctx.eventPhoto('unknown'))));
ctx.events=()=>[];assert.equal(ctx.eventState(ctx.nowC()).days,null);
assert.equal(ctx.eventProgress(ctx.eventState(ctx.nowC())),0);
ctx.events=()=>fixtures;period={m:9,d:12};vm.runInContext('evIdx=0',ctx);
assert.equal(ctx.eventState(ctx.nowC()).text[0],'رمضان كريم');
assert.equal(ctx.eventProgress(ctx.eventState(ctx.nowC())),0.4);
assert.deepEqual(Array.from(ctx.eventText(ctx.nowC())),['رمضان كريم','اليوم 12 رمضان']);
period={m:8,d:20};ctx.events=()=>[{name:'عيد الفطر',days:0}];
assert.equal(ctx.eventState(ctx.nowC()).text[0],'اليوم عيد الفطر');
assert.equal(ctx.eventProgress(ctx.eventState(ctx.nowC())),1);
const css=fs.readFileSync(path.join(assets,'home-style2.css'),'utf8');
for(const selector of css.replace(/\/\*[\s\S]*?\*\//g,'').match(/[^{}]+(?=\{)/g))
 for(const part of selector.split(','))assert.ok(part.trim().startsWith('#home.style2'));
assert.equal((src.match(/\$\('cEv'\)\.onok =/g)||[]).length,1,'only one action shared by both styles');
assert.doesNotMatch(src,/arafahEvent|renderPhotoCards/);
console.log('PASS shared card rendering/actions, full occasion cycle/wrap parity, all six distinct offline photos + fallback, ring/day/Ramadan/empty states, selected gallery image and escaped family text');
})().catch(e=>{console.error(e);process.exitCode=1;});
