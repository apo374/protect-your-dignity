import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

// An isolated DOM/WebGL adapter exercises the real packed startup, event wiring,
// and frame loop. It deliberately does not claim to validate GPU rendering.
test('packed app handles stage selection, PC movement, mouse look, touch, pause and retry',async()=>{
 const html=await readFile(new URL('../play.html',import.meta.url),'utf8');
 const elements=new Map(),errors=[],windowEvents=new Map(),docEvents=new Map();let frame=null,now=0,draws=0,camera=[],view=[];
 function element(id){
   if(elements.has(id))return elements.get(id);
   const classes=new Set(['hud','stage-screen','result-screen','panel-overlay','boot-error','wave-warning'].includes(id)?['hidden']:[]),listeners=new Map();
   const e={id,style:{},textContent:'',innerHTML:'',value:'',disabled:false,checked:false,clientWidth:390,clientHeight:844,
     classList:{add:c=>classes.add(c),remove:c=>classes.delete(c),contains:c=>classes.has(c),toggle(c,b){if(b===undefined)b=!classes.has(c);b?classes.add(c):classes.delete(c);return b;}},
     addEventListener(type,fn){if(!listeners.has(type))listeners.set(type,[]);listeners.get(type).push(fn);},
     fire(type,event={}){for(const fn of listeners.get(type)||[])fn({currentTarget:e,target:e,preventDefault(){},...event});},
     querySelector:q=>element(q.slice(1)),querySelectorAll:q=>q==='.held'?[...elements.values()].filter(e=>e.classList.contains('held')):[],
     getBoundingClientRect:()=>({left:0,top:0,width:116,height:116}),setPointerCapture(){},setAttribute(){},focus(){document.activeElement=e;},matches:()=>false,
   };elements.set(id,e);return e;
 }
 const gl=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,getAttribLocation:()=>0,getUniformLocation:(_,name)=>name,uniform3fv:(_,value)=>{camera=[...value];},uniformMatrix4fv:(name,_,value)=>{if(name==='uView')view=[...value];},createShader:()=>({}),createProgram:()=>({}),createTexture:()=>({}),createBuffer:()=>({}),drawArrays:()=>draws++},{get:(t,k)=>k in t?t[k]:/^[A-Z_0-9]+$/.test(k)?1:()=>{}});
 const ctx2d={fillRect(){},fillText(){}};
 element('world').getContext=()=>gl;
 const document={getElementById:element,createElement:()=>({getContext:()=>ctx2d}),body:element('body'),activeElement:element('start'),hidden:false,
   querySelectorAll:()=>[],addEventListener:(type,fn)=>docEvents.set(type,fn)};
 const sandbox={document,window:{addEventListener:(type,fn)=>windowEvents.set(type,fn)},navigator:{vibrate:()=>false},
   localStorage:{getItem:()=>null,setItem(){}},matchMedia:query=>({matches:query==='(pointer:fine)'}),devicePixelRatio:2,
   requestAnimationFrame:fn=>{frame=fn;},performance:{now:()=>now},setTimeout,clearTimeout,
   console:{error:e=>errors.push(e),log(){}},Float32Array,Math,Map,Set,Promise};
 vm.runInNewContext(html.match(/<script>([\s\S]*)<\/script>/)[1],sandbox,{timeout:2000});
 assert.equal(errors.length,0);assert.ok(frame,'animation starts');
 function step(n=1){for(let i=0;i<n;i++){now+=50;frame(now);}}
 step();assert.ok(draws>0,'world draw submitted');
 element('start').onclick();step();assert.equal(element('stage-screen').classList.contains('hidden'),false);assert.equal(element('hud').classList.contains('hidden'),true);
 element('stage-easy').onclick();step();assert.equal(element('hud').classList.contains('hidden'),false);
 assert.ok(element('body').classList.contains('desktop'));assert.equal(element('stage-indicator').textContent,'EASY · 1F');
 const key=(type,code)=>windowEvents.get(type)({code,target:element('body'),preventDefault(){},repeat:false});
 let oldZ=camera[2];key('keydown','KeyW');step(20);assert.ok(Math.abs((oldZ-camera[2])-3.375)<.001,'walk is 1.5 times the original 2.25m/s');
 oldZ=camera[2];key('keydown','ShiftLeft');step(20);assert.ok(Math.abs((oldZ-camera[2])-5.325)<.001,'run preserves the faster speed ratio');key('keyup','ShiftLeft');
 oldZ=camera[2];key('keydown','Space');step(20);assert.ok(Math.abs((oldZ-camera[2])-1.98)<.001,'clenching slows walking');assert.ok(parseInt(element('stamina-value').textContent)<100);key('keyup','Space');key('keyup','KeyW');
 const oldView=[...view];element('world').fire('pointerdown',{pointerId:10,button:0,clientX:20,clientY:300});element('world').fire('pointermove',{pointerId:10,clientX:90,clientY:310});step();assert.notDeepEqual(view,oldView,'dragging the left side of the canvas changes the camera');element('world').fire('pointerup',{pointerId:10});
 key('keydown','Escape');step();assert.equal(element('panel-overlay').classList.contains('hidden'),false);element('quit-game').onclick();element('start').onclick();element('stage-easy').onclick();step();
 element('joystick').fire('pointerdown',{pointerId:1,clientX:58,clientY:15});
 element('look-zone').fire('pointerdown',{pointerId:2,clientX:300,clientY:300});
 element('look-zone').fire('pointermove',{pointerId:2,clientX:330,clientY:310});
 element('clench').fire('pointerdown',{pointerId:3});step(20);
 assert.ok(parseInt(element('stamina-value').textContent)<100,'clench consumes stamina while moving and looking');
 element('joystick').fire('pointercancel',{pointerId:1});element('look-zone').fire('pointercancel',{pointerId:2});element('clench').fire('pointercancel',{pointerId:3});step(60);
 assert.equal(element('clench').classList.contains('held'),false);assert.equal(element('stamina-value').textContent,'100%');
 element('pause').onclick();const timer=element('timer').textContent;step(100);assert.equal(element('timer').textContent,timer);assert.equal(element('panel-overlay').classList.contains('hidden'),false);
 element('close-panel').fire('click');step(25);assert.notEqual(element('timer').textContent,timer);
 // Allow an unprotected run to fail, then verify a clean reset via the actual UI.
 step(6000);assert.equal(element('result-screen').classList.contains('hidden'),false);assert.equal(element('result-title').textContent,'終焉。');
 element('retry').onclick();step();assert.equal(element('result-screen').classList.contains('hidden'),true);assert.equal(element('stamina-value').textContent,'100%');assert.ok(element('urge-value').innerHTML.startsWith('28'));
 for(const id of ['normal','hard']){
   element('pause').onclick();element('quit-game').onclick();element('start').onclick();element('stage-'+id).onclick();step(10);
   assert.equal(element('stage-indicator').textContent,id.toUpperCase()+' · 1F');assert.equal(element('stage-screen').classList.contains('hidden'),true);
   assert.ok(element('urge-value').innerHTML.startsWith(id==='hard'?'60':'28'),'selected stage uses correct pressure rules');
 }
 assert.equal(errors.length,0);
});
