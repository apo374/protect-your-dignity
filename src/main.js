import {Renderer} from './engine.js';
import {buildWorld} from './world.js';
import {SPAWN,STAGES,doors,targets,moveWithCollision,lineOfSight,locationName,distanceToToilet,inBox,usableDoor,insideUsableCubicle} from './map.js';
import {Simulation,clamp,seededRandom} from './simulation.js';
import {Controls,MOVEMENT_SPEED} from './controls.js';
import {Sound} from './audio.js';
import {UI,loadSettings} from './ui.js';

const $=id=>document.getElementById(id);
function boot(){
 const canvas=$('world'),renderer=new Renderer(canvas),world=buildWorld(renderer),sound=new Sound(),settings=loadSettings();
 const ui=new UI(settings,s=>{sound.set(s.volume,s.muted);renderer.quality=s.quality;});
 const controls=new Controls($('game'),settings),sim=new Simulation(seededRandom()),player={...SPAWN,pitch:0};
 sound.set(settings.volume,settings.muted);renderer.quality=settings.quality;
 let state='title',currentStage=STAGES[0],currentTarget=null,previous=performance.now(),bob=0,impact=0,fade=0,finishDelay=0,monologueAt=8,lastInteract=-10,lastVibration=0,frames=0,frameTime=0;
 const desktop=matchMedia('(pointer:fine)').matches;
 document.body.classList.toggle('desktop',desktop);
 if(desktop){
   $('control-hint').textContent='WASD 移動 / ドラッグ・矢印 視点 / E 調べる';
   $('look-zone').setAttribute('aria-label','マウスをドラッグして視点移動');
   $('platform-label').textContent='スマホ / PC 対応';
 }
 const vibrate=pattern=>{if(settings.vibration&&navigator.vibrate)navigator.vibrate(pattern);};
 function selectStage(){
   state='select';controls.enabled=false;controls.clear();sound.running=false;sound.stopMusic();ui.reset();ui.showStages();
   canvas.style.transform='';$('flash').style.opacity='0';
 }
 function start(stageId=currentStage.id){
   currentStage=STAGES.find(s=>s.id===stageId)||STAGES[0];ui.setStage(currentStage);
   // AudioContext creation happens synchronously inside the user's gesture.
   sound.unlock();sound.reset();world.reset(currentStage.id);sim.reset(currentStage.id);Object.assign(player,{...SPAWN,pitch:0});controls.clear();controls.yaw=0;controls.pitch=0;controls.enabled=true;
   state='playing';ui.reset();ui.screen('play');fade=0;impact=0;finishDelay=0;monologueAt=9;lastInteract=-10;previous=performance.now();
   canvas.style.filter='';$('flash').style.background='#9b3323';$('flash').style.opacity='0';
   ui.say(currentStage.id==='hard'?'最初から、もう限界が近い。波だけは、止まって耐えろ。':'……まずい。トイレ、どこだ。',0,true,4.5);currentTarget=null;
 }
 function home(){
   state='title';controls.enabled=false;controls.clear();sound.running=false;sound.stopMusic();ui.screen('title');ui.reset();fade=0;canvas.style.transform='';canvas.style.filter='';$('flash').style.opacity='0';$('start').focus();
 }
 function pause(){
   if(state!=='playing')return;
   state='paused';controls.enabled=false;controls.clear();sound.pause();ui.openPanel('pause');
 }
 function resume(){
   if(state!=='paused')return;
   if(document.hidden||needsRotation())return;
   state='playing';controls.clear();controls.enabled=true;sound.resume();previous=performance.now();
 }
 ui.onClosePanel=resume;ui.onQuit=home;controls.onPause=pause;controls.onBlur=pause;
 $('start').onclick=selectStage;$('retry').onclick=()=>start();$('result-home').onclick=home;$('pause').onclick=pause;
 $('stage-back').onclick=home;$('result-stages').onclick=selectStage;
 for(const stage of STAGES)$(`stage-${stage.id}`).onclick=()=>start(stage.id);
 const needsRotation=()=>matchMedia('(orientation:landscape) and (max-height:600px) and (pointer:coarse)').matches;
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
 window.addEventListener('resize',()=>{if(needsRotation())pause();});
 function findTarget(){
   if(sim.seating)return null;
   let best=null,bestScore=-100;
   const fx=Math.sin(player.yaw),fz=-Math.cos(player.yaw);
   for(const t of targets){
     if(t.kind==='seat'&&!insideUsableCubicle(player))continue;
     const dx=t.x-player.x,dz=t.z-player.z,d=Math.hypot(dx,dz);if(d>t.r)continue;
     const dot=d<.45?1:(fx*dx+fz*dz)/d;
     if(dot<.40||Math.abs(player.pitch)>.95)continue;
     if(!lineOfSight(player.x,player.z,t.x,t.z,doors))continue;
     const score=dot*3-d*.25+(t.kind==='seat'?3:0);
     if(score>bestScore){bestScore=score;best={...t};if(t.id==='available'&&usableDoor().open){best.action='扉を閉める';best.label=`個室 ${String(t.cubicle||3).padStart(2,'0')} / 開放中`;}}
   }
   return best;
 }
 function interact(){
   if(state!=='playing'||!currentTarget||sim.time-lastInteract<.65||sim.seating)return;lastInteract=sim.time;
   const target=currentTarget;
   if(target.kind==='seat'){
     if(!insideUsableCubicle(player))return;
     sim.sit();controls.clear();ui.say('間に合った……のか。',sim.time,true,3);sound.door();
   }else if(target.id==='available'){
     const d=usableDoor();
     if(d.open&&inBox(player.x,player.z,{x:d.x,z:d.z,w:d.w,d:.15},.32)){ui.say('扉から、少し離れよう。',sim.time,true);return;}
     d.open=!d.open;sound.door();ui.say(d.open?target.text:'誰にも、邪魔はさせない。',sim.time,true);
   }else{
     ui.say(target.text,sim.time,true,5.5);
     if(target.kind==='blocked'||target.kind==='door')sound.door();else sound.tone(520,.12,.035,'sine',680);
   }
 }
 $('interact').onclick=interact;controls.onInteract=interact;
 function finish(won){
   if(state!=='playing')return;
   state='ending';controls.enabled=false;controls.clear();currentTarget=null;finishDelay=0;sound.running=false;
   if(!won){vibrate([100,60,160]);ui.say('……。',sim.time,true);}
   else{ui.say('世界は、こんなにも美しかった。',sim.time,true,5);}
 }
 const eventWarnings={sneeze:'今、くしゃみだけはやめろ。',rumble:'腹の奥で、嫌な音がした。',doubt:'これ……おなら、なのか。',relief:'あれ。少し、楽になった……？'};
 const eventLines={sneeze:'……っくしゅ！ 今のは、危なかった。',rumble:'ここで人間として終わるわけにはいかない。',doubt:'信用するな。その感覚を、信用するな。',relief:'まだいける。今のうちだ。'};
 function events(){
   for(const e of sim.drain())switch(e.type){
     case 'wave-warning':sound.gurgle(true);ui.say('来る。……波が来る。',sim.time,true);vibrate([40,70,40]);break;
     case 'wave-start':sound.gurgle(true);vibrate(75);break;
     case 'wave-end':ui.say('今の波は耐えた……',sim.time,true);sound.tone(220,.65,.025,'sine',330);break;
     case 'exhausted':ui.say('力が、入らない。いったん緩めろ。',sim.time,true);vibrate([50,50,50]);break;
     case 'recovered':ui.say('よし。また耐えられる。',sim.time);break;
     case 'event-warning':ui.say(eventWarnings[e.event],sim.time,true);if(e.event!=='relief')sound.gurgle();break;
     case 'event':ui.say(eventLines[e.event],sim.time,true);if(e.event==='sneeze'){sound.sneeze();impact=.8;vibrate(60);}else if(e.event!=='relief')sound.gurgle(true);break;
     case 'bump':impact=.25;sound.bump();break;
     case 'lost':finish(false);break;
     case 'won':finish(true);break;
   }
 }
 function frame(now){
   requestAnimationFrame(frame);
   const rawdt=Math.max(0,(now-previous)/1000),dt=Math.min(rawdt,.05);previous=now;
   let tension=0,shake=0,cameraY=1.64;
   if(state==='playing'){
     const input=controls.read(dt);player.yaw=input.yaw+SPAWN.yaw;player.pitch=clamp(input.pitch,-.92,.92);controls.pitch=player.pitch;
     const moving=Math.hypot(input.x,input.y)>.08&&!sim.seating;
     const speed=sim.seating?0:input.clench?MOVEMENT_SPEED.clench:input.run?MOVEMENT_SPEED.run:MOVEMENT_SPEED.walk;
     const sy=Math.sin(player.yaw),cy=Math.cos(player.yaw);
     const dx=(input.x*cy-input.y*sy)*speed*dt,dz=(input.x*sy+input.y*cy)*speed*dt;
     const oldx=player.x,oldz=player.z;
     const hit=moveWithCollision(player,dx,dz,doors),actualMove=Math.hypot(player.x-oldx,player.z-oldz)>.0004;
     if(hit&&moving)sim.bump();
     sim.tick(dt,{...input,moving:actualMove});events();
     if(state==='playing'){
       currentTarget=findTarget();ui.update(sim,locationName(player.x,player.z),currentTarget);
       if(sim.time>monologueAt){
         monologueAt=sim.time+12+sim.random()*9;
         const lines=sim.urge>85?['神様、お願いします。','ここで人間として終わるわけにはいかない。','頼む、空いていてくれ。']:sim.running?['走るな。絶対に走るな。']:sim.urge>60?['まだだ。まだ、終わってない。','落ち着け。呼吸を整えろ。']:['まだいける。','案内板……案内板を探そう。'];
         ui.say(lines[Math.floor(sim.random()*lines.length)],sim.time);
       }
       if(sim.urge>90&&sim.time-lastVibration>3){lastVibration=sim.time;vibrate(35);}
       sound.update(sim,actualMove,dt);
     }
     tension=clamp((sim.urge-55)/45,0,1);
     bob+=dt*(sim.running?12:8);cameraY+=settings.motion&&actualMove?Math.sin(bob)*(.018+tension*.032):0;
     if(sim.seating){const t=clamp(sim.seating/2.1,0,1);cameraY=1.64-t*.65;player.pitch=-.15-t*.4;}
     if(settings.motion){shake=tension*tension*.009+impact*.025;if(sim.wave==='active')shake+=.005;}
   }else if(state==='title'||state==='select'){
     renderer.camera(2.8,1.72,27,Math.sin(now*.00007)*.08-.07,-.015);
   }else if(state==='ending'){
     finishDelay+=dt;const won=sim.status==='won';
     fade=Math.min(1,finishDelay/(won?1.1:.9));$('flash').style.background=won?'#edf0d9':'#050706';$('flash').style.opacity=String(fade);
     if(finishDelay>(won?1.5:1.3)){
       state='result';sound.finish(won);ui.showResult(sim.result(),won?null:distanceToToilet(player.x,player.z));$('flash').style.opacity='0';
     }
   }
   if(state!=='title'&&state!=='select'){
     const jitter=settings.motion?shake:0;
     renderer.camera(player.x,cameraY,player.z,player.yaw+Math.sin(now*.043)*jitter,player.pitch+Math.cos(now*.037)*jitter*.7);
   }
   impact=Math.max(0,impact-dt*1.5);world.update(dt,player,state==='playing');
   $('vignette').style.background=`radial-gradient(ellipse at 50% 43%,transparent ${Math.max(0,25-tension*22)}%,rgba(2,9,7,${.60+tension*.30}) 100%)`;
   if(state==='playing'){
     const distortion=settings.motion&&sim.urge>=90?Math.sin(now*.005)*.002:0;
     canvas.style.transform=distortion?`scale(${1.014+distortion}) skewX(${Math.sin(now*.007)*.12}deg)`:'none';
     $('flash').style.opacity=impact>.1?String(impact*.12):'0';
   }
   renderer.render(world.meshes,now/1000,tension);
   // Reduce the internal resolution on slow devices; avoid fighting explicit settings.
   if(state==='playing'&&rawdt<.2){frames++;frameTime+=rawdt;if(frameTime>5){if(settings.quality==='auto')renderer.ratio=frames/frameTime<38?1:1.35;frames=0;frameTime=0;}}
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();$('boot-message').textContent='3D描画が中断されました。ほかのアプリを閉じてから再読み込みしてください。';$('boot-error').classList.remove('hidden');});
 world.reset();requestAnimationFrame(frame);
}
try{boot();}catch(error){console.error(error);$('boot-message').textContent=error.message;$('boot-error').classList.remove('hidden');}
