'use strict';
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict'), path = require('node:path');
const assets = path.join(__dirname, '../assets');
const base = process.argv[2];
if (!base) throw new Error('Pass the extracted original APK assets directory');
let count = 0;
function test(name, fn) { fn(); count++; console.log('PASS ' + name); }
const source = Object.fromEntries(['places.js', 'prayer.js', 'mawaqit.js'].map(n=>[n,fs.readFileSync(path.join(assets,n),'utf8')]));
const entry = {date:'2026-12-07',config:{timezone:'Europe/Berlin',times:['05:00','11:00','13:00','15:00','17:00'],calendar:Array.from({length:12},()=>({}))}};
entry.config.calendar[11]['7'] = ['06:20','08:20','12:24','14:08','16:28','18:21'];
entry.config.calendar[11]['8'] = ['06:21','08:21','12:24','14:07','16:28','18:21'];
function make(saved) {
  const store = {'homescreen.mawaqit.arrahma.v1':JSON.stringify(saved || entry)};
  const intervals=[], events={}, devents={};
  let fetched=structuredClone(entry), requests=0, writes=0;
  class Clock extends Date { constructor(...args){super(...(args.length ? args : ['2026-12-07T22:00:00Z']));} static now(){return new Clock().getTime();} }
  const ctx={Date:Clock, console, Intl, Promise, Event, AbortController, setTimeout:()=>1,clearTimeout:()=>{},
    setInterval:(fn,ms)=>{intervals.push({fn,ms});},localStorage:{getItem:k=>store[k] || null,setItem:(k,v)=>{store[k]=v;writes++;}},
    addEventListener:(name,fn)=>events[name]=fn,dispatchEvent:()=>{},document:{hidden:false,addEventListener:(name,fn)=>devents[name]=fn},
    fetch:async ()=>{requests++; if(fetched instanceof Error)throw fetched;return {ok:true,json:async()=>structuredClone(fetched)};}};
  ctx.window=ctx;vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(base,'adhan.js'),'utf8'),ctx);
  Object.values(source).forEach(s=>vm.runInContext(s,ctx));
  return {run:s=>vm.runInContext(s,ctx),intervals,events,devents,ctx,store,setFetch:x=>fetched=x,get requests(){return requests;},get writes(){return writes;}};
}
const env=make();
const result=expr=>JSON.parse(JSON.stringify(env.run(expr)));
test('calendar is authoritative over stale public times',()=>assert.deepEqual(result("Mawaqit.values(JSON.parse(localStorage.getItem('homescreen.mawaqit.arrahma.v1')), new Date(2026,11,7))"),['06:20','12:24','14:08','16:28','18:21']));
test('offline next-day calendar',()=>assert.deepEqual(result("Mawaqit.values(JSON.parse(localStorage.getItem('homescreen.mawaqit.arrahma.v1')),new Date(2026,11,8))"),['06:21','12:24','14:07','16:28','18:21']));
test('annual calendars never reused in following year',()=>assert.equal(result("Mawaqit.values(JSON.parse(localStorage.getItem('homescreen.mawaqit.arrahma.v1')),new Date(2027,11,7))"),null));
test('missing calendar may use times only on fetched date',()=>{
 const e=structuredClone(entry);delete e.config.calendar;
 assert.ok(env.run('Mawaqit.values') (e,new Date(2026,11,7)));
 assert.equal(env.run('Mawaqit.values')(e,new Date(2026,11,8)),null);
});
test('invalid hours, unsorted rows, injected text rejected',()=>{
 for(const v of ['24:01','hello','06:20";alert(1)']){
 const e=structuredClone(entry);e.config.calendar[11]['7'][3]=v;
 assert.equal(env.run('Mawaqit.values')(e,new Date(2026,11,7)),null);
 }
 const e=structuredClone(entry);e.config.calendar[11]['7'][3]='05:00';
 assert.equal(env.run('Mawaqit.values')(e,new Date(2026,11,7)),null);
});
test('real prayer API returns mosque values and next prayer',()=>{
 assert.equal(env.run("prayerTimes(new Date(2026,11,7),findPlace(Mawaqit.placeId),{method:'mwl',madhab:'shafi',mode:'city'}).dhuhr.getHours()"),12);
 assert.equal(env.run("prayerTimes(new Date(2026,11,7),findPlace(Mawaqit.placeId),{method:'mwl',madhab:'shafi',mode:'city'}).dhuhr.getMinutes()"),24);
 assert.equal(env.run("nextPrayer(findPlace(Mawaqit.placeId),new Date(2026,11,7,23,59),{method:'mwl',madhab:'shafi',mode:'city'}).time.getDate()"),8);
});
test('other cities keep existing astronomical calculation',()=>{
 assert.equal(env.run("Mawaqit.times(new Date(2026,11,7),findPlace('riyadh'))"),null);
 assert.ok(env.run("prayerTimes(new Date(2026,11,7),findPlace('riyadh'),{method:'umm',madhab:'shafi',mode:'city'}).fajr instanceof Date"));
});
test('no cache still uses existing calculation for mosque',()=>{
 const c=make({});assert.ok(c.run("prayerTimes(new Date(2026,11,7),findPlace(Mawaqit.placeId),{method:'mwl',madhab:'shafi',mode:'city'}).fajr instanceof Date"));
});
(async()=>{
 const c=make();
 c.run('Mawaqit.start()'); await c.run('Mawaqit.refresh(true)');
 test('startup refresh and both periodic/daily maintenance',()=>{
 assert.equal(c.requests,1);assert.deepEqual(c.intervals.map(x=>x.ms),[900000,60000]);assert.ok(c.events.online);assert.ok(c.devents.visibilitychange);
 });
 const changed=structuredClone(entry);changed.config.calendar[11]['7'][0]='06:22';c.setFetch(changed);
 await c.run('Mawaqit.refresh(true)');
 test('mosque edits replace good calendar and persist',()=>assert.equal(JSON.parse(c.store['homescreen.mawaqit.arrahma.v1']).config.calendar[11]['7'][0],'06:22'));
 const saved=c.store['homescreen.mawaqit.arrahma.v1'];c.setFetch(new Error('offline'));await c.run('Mawaqit.refresh(true)');
 test('offline refresh preserves last good calendar',()=>assert.equal(c.store['homescreen.mawaqit.arrahma.v1'],saved));
 const broken=structuredClone(entry);broken.config.calendar[11]['7'][0]='invalid';c.setFetch(broken);await c.run('Mawaqit.refresh(true)');
 test('malformed feed cannot poison persisted calendar',()=>assert.equal(c.store['homescreen.mawaqit.arrahma.v1'],saved));
 const bad=structuredClone(entry);bad.config.timezone='Asia/Riyadh';c.setFetch(bad);await c.run('Mawaqit.refresh(true)');
 test('wrong timezone rejected',()=>assert.equal(c.store['homescreen.mawaqit.arrahma.v1'],saved));
 const n=c.requests;await c.run('Mawaqit.refresh(false)');
 test('rapid maintenance events throttled',()=>assert.equal(c.requests,n));
 console.log(count+' tests passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
