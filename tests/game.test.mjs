import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Simulation,seededRandom} from '../src/simulation.js';
import {MOVEMENT_SPEED} from '../src/controls.js';
import {SPAWN,STAGES,canStand,moveWithCollision,doors,obstacles,targets,distanceToToilet,lineOfSight,activateStage,stageObstacles,crowd,updateCrowd,inBox,usableDoor,insideUsableCubicle} from '../src/map.js';

const quiet={moving:false,run:false,clench:false};
function advance(sim,seconds,input=quiet){for(let t=0;t<seconds;t+=.05)sim.tick(.05,input);}
test('waves warn first and standing clench materially reduces the surge',()=>{
 const a=new Simulation(()=>.5),b=new Simulation(()=>.5);
 a.nextWave=0;b.nextWave=0;a.tick(.05,quiet);b.tick(.05,quiet);
 assert.equal(a.wave,'warning');assert.ok(a.drain().some(e=>e.type==='wave-warning'));
 advance(a,3.2);advance(b,3.2);
 assert.equal(a.wave,'active');const initialA=a.urge,initialB=b.urge;
 advance(a,4,quiet);advance(b,4,{...quiet,clench:true});
 assert.ok(a.urge-initialA>10);assert.ok(b.urge-initialB<2);assert.ok(b.stamina>0);
});
test('uninterrupted clench exhausts and requires release before it can work again',()=>{
 const s=new Simulation(()=>.5);s.nextWave=999;
 advance(s,8,{...quiet,clench:true});assert.equal(s.exhausted,true);
 advance(s,8,{...quiet,clench:true});assert.equal(s.clenching,false);assert.equal(s.exhausted,true);
 advance(s,.1);assert.equal(s.exhausted,false);
 s.tick(.05,{...quiet,clench:true});assert.equal(s.clenching,true);
});
test('running is costly; survival has a hard limit and stopped states do not tick',()=>{
 const walking=new Simulation(()=>.5),running=new Simulation(()=>.5);walking.nextWave=999;running.nextWave=999;walking.nextEvent=999;running.nextEvent=999;
 advance(walking,20,{...quiet,moving:true});advance(running,20,{...quiet,moving:true,run:true});
 assert.ok(running.urge-walking.urge>20);
 running.urge=99.99;running.tick(.05,quiet);assert.equal(running.status,'lost');assert.equal(running.urge,100);
 const t=running.time;advance(running,10);assert.equal(running.time,t);
});
test('a deterministic, responsive strategy survives 120 seconds across 120 seeds',()=>{
 for(let seed=1;seed<=120;seed++){
   const s=new Simulation(seededRandom(seed));
   for(let t=0;t<120;t+=.05){
     // Wave warnings allow stamina recovery; protect the event during calm periods.
     const clench=s.wave==='active'||(s.eventWarning&&s.eventAt-s.time<.5);
     s.tick(.05,{...quiet,moving:s.wave!=='active',clench});
   }
   assert.equal(s.status,'playing',`seed ${seed}: urge ${s.urge}`);
   assert.ok(s.wavesSurvived>=3);
 }
});
test('entrance is valid, all props are solid, and large movements cannot tunnel',()=>{
 assert.ok(canStand(SPAWN.x,SPAWN.z));
 for(const o of obstacles)assert.equal(canStand(o.x,o.z),false,`${o.type} collider`);
 const p={x:0,z:14};moveWithCollision(p,0,-20);assert.ok(p.z>6.7,'stops at fountain');
 const q={x:7,z:19};moveWithCollision(q,20,0);assert.ok(q.x<9,'stops at wall');
});
test('usable cubicle is reachable and locked cubicles remain inaccessible',()=>{
 const openDoors=doors.map(d=>({...d,open:!d.locked}));
 assert.ok(distanceToToilet(SPAWN.x,SPAWN.z)>40);
 assert.ok(distanceToToilet(SPAWN.x,SPAWN.z)<110);
 assert.ok(canStand(37.8,-9.4,.24,openDoors));
 assert.equal(canStand(37.8,-8.55,.24,doors),false);
 assert.ok(canStand(37.8,-8.55,.24,openDoors));
 for(const x of [31.8,34.8])assert.equal(canStand(x,-8.55,.24,openDoors),false);
 assert.ok(lineOfSight(37.5,-9.2,37.5,-10.5,openDoors));
});
test('each investigation can be reached without seeing through a wall or prop',()=>{
 const positions={directory:[-3.8,25], 'east-sign':[9.5,4.9],cleaning:[-23.5,5.1],full:[-1.5,-15],locker:[11,28.5],broken:[31.8,-7],occupied:[34.8,-7],available:[37.8,-7],seat:[37.5,-9.4]};
 const openDoors=doors.map(d=>({...d,open:!d.locked}));
 for(const target of targets){const [x,z]=positions[target.id];assert.ok(canStand(x,z,.24,openDoors),target.id+' reachable');assert.ok(lineOfSight(x,z,target.x,target.z,openDoors),target.id+' visible');assert.ok(Math.hypot(x-target.x,z-target.z)<target.r);}
});
test('full navigation with collisions, waves, opening the door and sitting can win',()=>{
 const s=new Simulation(seededRandom(12)),p={...SPAWN},ds=doors.map(d=>({...d}));
 const points=[[4,27],[4,13],[5.7,10],[9.3,6],[21,6],[27,4],[28,-7],[32,-6.8],[37.8,-6.8]];
 for(const [x,z]of points){
   for(let i=0;i<5000&&Math.hypot(x-p.x,z-p.z)>.06;i++){
     const clench=s.wave==='active';
     if(!clench){const dist=Math.hypot(x-p.x,z-p.z),step=Math.min(dist,MOVEMENT_SPEED.walk*.05);moveWithCollision(p,(x-p.x)/dist*step,(z-p.z)/dist*step,ds);}
     s.tick(.05,{...quiet,moving:!clench,clench});assert.equal(s.status,'playing');
   }
   assert.ok(Math.hypot(x-p.x,z-p.z)<.1,`route stuck going to ${x},${z}: ${p.x},${p.z}`);
 }
 ds[2].open=true;moveWithCollision(p,0,-2.6,ds);assert.ok(p.z< -9);
 s.sit();advance(s,2.3);assert.equal(s.status,'won');assert.ok(s.result().score>60);
});
test('entering the restroom alone never wins, only completed seating does',()=>{
 const s=new Simulation(()=>.5);advance(s,1);assert.equal(s.status,'playing');
 s.sit();advance(s,1);assert.equal(s.status,'playing');advance(s,1.2);assert.equal(s.status,'won');
});
test('all static paths remain relative and generated output is self-contained',async()=>{
 const html=await readFile(new URL('../play.html',import.meta.url),'utf8');
 assert.ok(html.includes('DIGNITY MONITOR'));assert.ok(html.includes('const modules = {}'));
 assert.equal(/(?:src|href)=["']\//.test(html),false);
 assert.equal(/<script[^>]+src=/.test(html),false);
 assert.equal(/import\s*\{/.test(html),false);
 assert.equal(/https?:\/\//.test(html.replace(/http:\/\/www\.w3\.org\/2000\/svg/g,'')),false);
});

test('each difficulty adds the advertised crowds and obstacles without blocking the toilet',()=>{
 try{
   for(const stage of STAGES){
     activateStage(stage.id);assert.equal(crowd.length,stage.crowdCount);assert.equal(stageObstacles.length,stage.props.length);
     assert.ok(canStand(SPAWN.x,SPAWN.z),'spawn is safe on '+stage.id);
     const distance=distanceToToilet(SPAWN.x,SPAWN.z);assert.ok(distance!==null&&distance<130,'restroom reachable on '+stage.id);
     for(const o of stageObstacles)assert.equal(canStand(o.x,o.z),false,'added prop is solid');
     for(const person of crowd)assert.equal(canStand(person.x,person.z),false,'people are solid');
     const original=crowd.map(p=>[p.x,p.z]);
     for(let i=0;i<600;i++)updateCrowd(.05,SPAWN);
     assert.ok(crowd.length===0||crowd.some((p,i)=>Math.hypot(p.x-original[i][0],p.z-original[i][1])>.2),'people actually move');
     for(const person of crowd){
       assert.ok(canStand(person.x,person.z,.24,doors,person),'person does not clip through scenery');
       assert.ok(Math.hypot(person.x-SPAWN.x,person.z-SPAWN.z)>.70,'no pushing the player');
     }
     assert.notEqual(distanceToToilet(SPAWN.x,SPAWN.z),null,'route remains open as crowds move');
   }
 }finally{activateStage('easy');}
});

test('HARD requires wave management: ignoring waves or rushing fails before crossing the maze',()=>{
 for(let seed=1;seed<=80;seed++)for(const run of [false,true]){
   const s=new Simulation(seededRandom(seed));s.reset('hard');let distance=0;
   while(s.status==='playing'&&s.time<30){s.tick(.05,{moving:true,run,clench:false});distance+=(run?MOVEMENT_SPEED.run:MOVEMENT_SPEED.walk)*.05;}
   assert.equal(s.status,'lost');assert.ok(distance<89,'cannot outrun the first strong surge');assert.ok(s.time<14);
 }
});

test('HARD remains beatable across 240 seeds with timed bracing and a 95m movement budget',()=>{
 // Isolated pressure budget. Collision/navigation tests separately check the
 // physical maze and pedestrians; this is not a browser playthrough.
 for(let seed=1;seed<=240;seed++){
   const s=new Simulation(seededRandom(seed));s.reset('hard');let distance=0;
   while(s.status==='playing'&&s.time<100){
     const clench=s.wave==='active'||s.wave==='calm'&&s.eventWarning&&s.eventAt-s.time<.5;
     const moving=s.wave==='calm'&&!s.seating;
     if(moving)distance+=(clench?MOVEMENT_SPEED.clench:MOVEMENT_SPEED.walk)*.05;
     if(distance>=95&&!s.seating)s.sit();
     s.tick(.05,{moving:moving&&!s.seating,run:false,clench});
   }
   assert.equal(s.status,'won',`seed ${seed}: ${s.time}s / ${s.urge}%`);
   assert.ok(s.urge>85,'hard clears stay tense with good timing');assert.ok(s.wavesSurvived>=3);
 }
 const s=new Simulation(()=>.5);s.reset('hard');assert.equal(s.urge,60);s.reset('normal');assert.equal(s.urge,28);s.reset('easy');assert.equal(s.urge,28);
});


test('all six EASY cubicle layouts have matching labels, locked doors and a reachable winning seat',()=>{
 const layouts=new Set(),availableSlots=new Set();
 try{
   for(let first=0;first<3;first++)for(let second=0;second<2;second++){
     // Enumerate every outcome of the two Fisher–Yates draws without flaky statistics.
     const draws=[(first+.1)/3,(second+.1)/2];
     doors.forEach(d=>d.open=true);
     activateStage('easy',()=>draws.shift());
     layouts.add(doors.map(d=>d.cubicle).join(','));
     const free=usableDoor(),seat=targets.find(t=>t.id==='seat');availableSlots.add(free.cubicle);
     assert.equal(doors.filter(d=>!d.locked).length,1);assert.ok(doors.every(d=>!d.open),'retry closes every door');
     for(const d of doors){
       const t=targets.find(t=>t.id===d.id);
       assert.equal(t.x,d.x);assert.ok(t.label.includes(String(d.cubicle).padStart(2,'0')));
       assert.ok(lineOfSight(d.x,-7,t.x,t.z),'door status can be investigated');
       assert.equal(canStand(d.x,d.z),false);
     }
     assert.ok(Math.abs(seat.x-(free.x-.3))<.001);
     const distance=distanceToToilet(SPAWN.x,SPAWN.z);assert.ok(distance>40&&distance<110);
     assert.equal(insideUsableCubicle({x:seat.x,z:-9.5}),false,'closed door cannot qualify');
     free.open=true;
     assert.ok(canStand(free.x,free.z),'only the usable door opens');
     for(const d of doors.filter(d=>d.locked)){
       assert.equal(canStand(d.x,d.z),false);assert.equal(insideUsableCubicle({x:d.x,z:-9.5}),false);
     }
     assert.equal(insideUsableCubicle({x:free.x,z:-7}),false,'hallway is not a win');
     const player={...SPAWN},sim=new Simulation(seededRandom(12));
     const points=[[4,27],[4,13],[5.7,10],[9.3,6],[21,6],[27,4],[28,-7],[32,-6.8],[free.x,-6.8],[free.x,-9.4]];
     for(const [x,z] of points){
       for(let i=0;i<5000&&Math.hypot(x-player.x,z-player.z)>.06;i++){
         const clench=sim.wave==='active';
         if(!clench){const dist=Math.hypot(x-player.x,z-player.z),step=Math.min(dist,MOVEMENT_SPEED.walk*.05);moveWithCollision(player,(x-player.x)/dist*step,(z-player.z)/dist*step);}
         sim.tick(.05,{...quiet,moving:!clench,clench});assert.equal(sim.status,'playing');
       }
       assert.ok(Math.hypot(x-player.x,z-player.z)<.1,'route reaches randomized cubicle');
     }
     assert.ok(insideUsableCubicle(player));assert.ok(lineOfSight(player.x,player.z,seat.x,seat.z));
     assert.ok(Math.hypot(player.x-seat.x,player.z-seat.z)<seat.r);
     sim.sit();advance(sim,2.3);assert.equal(sim.status,'won');
     assert.ok(distanceToToilet(free.x,-7)<distanceToToilet(free.x+(free.cubicle===3?-3:3),-7),'failure distance follows actual usable cubicle');
   }
   assert.equal(layouts.size,6);assert.equal(availableSlots.size,3);
   for(const id of ['normal','hard']){
     activateStage(id,()=>{throw new Error('other stages must stay fixed');});
     assert.deepEqual(doors.map(d=>d.cubicle),[1,2,3]);assert.ok(Math.abs(usableDoor().x-37.8)<.001);
   }
 }finally{activateStage('normal');crowd.length=0;stageObstacles.length=0;}
});
