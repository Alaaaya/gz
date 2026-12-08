'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/../assets/app.js','utf8');
let persisted=0,applied=0;
const ctx={S:{prayerWidth:'normal',prayerHeight:'normal'},save(){persisted++;},applyPrayerWidgetSize(){applied++;},
  chooseAdhanVoice(){},AdhanSound:{names:['test']},Object};
vm.createContext(ctx);
const sizes=source.slice(source.indexOf('const WIDGET_SIZES'),source.indexOf('function applyPrayerWidgetSize'));
const options=source.slice(source.indexOf('const OPTS'),source.indexOf('\nfunction renderSettings'));
vm.runInContext(sizes+options,ctx);
assert.equal(ctx.widgetSize('broken'),'normal');
for(const key of ['prayerWidth','prayerHeight']){
 const seen=[];
 for(let i=0;i<4;i++){ctx.cycle(key,1);seen.push(ctx.S[key]);}
 assert.equal(new Set(seen).size,4);
 assert.equal(ctx.S[key],'normal');
 ctx.cycle(key,-1);assert.equal(ctx.S[key],'small');
 ctx.cycle(key,1);assert.equal(ctx.S[key],'normal');
}
assert.equal(persisted,12);assert.equal(applied,12);
assert.ok(source.includes("prayerWidth: 'normal', prayerHeight: 'normal'"));
console.log('PASS independent persistent size presets, touch/OK cycle, reverse remote navigation, invalid preference fallback');
