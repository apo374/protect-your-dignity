import {Geometry,SignAtlas,modelMatrix} from './engine.js';
import {floors,TILE,obstacles,doors,STAGES,crowd,activateStage,updateCrowd,RESTROOMS,restroomObstacles} from './map.js';

export function buildWorld(renderer){
 const g=new Geometry(),atlas=new SignAtlas(),signs=new Geometry();
 const colors={wall:0x777d6d,trim:0x263c33,floor:0x9b9c88,ceiling:0x626e61,metal:0x32463b,wood:0x756a46};
 // The exposed faces of the walkable tile union define all external walls.
 // Consecutive faces are merged, keeping draw calls and geometry small.
 const edgeGroups=new Map();
 const addEdge=(axis,fixed,along,side)=>{const key=`${axis},${fixed},${side}`;if(!edgeGroups.has(key))edgeGroups.set(key,[]);edgeGroups.get(key).push(along);};
 for(const key of floors){
   const [cx,cz]=key.split(',').map(Number),x=cx*TILE,z=cz*TILE;
   g.quad([x,.0,z+TILE],[x+TILE,0,z+TILE],[x+TILE,0,z],[x,0,z],[0,1,0],colors.floor,1);
   g.quad([x,4.7,z],[x+TILE,4.7,z],[x+TILE,4.7,z+TILE],[x,4.7,z+TILE],[0,-1,0],colors.ceiling,3);
   if(!floors.has(`${cx-1},${cz}`))addEdge('x',x,z,-1);
   if(!floors.has(`${cx+1},${cz}`))addEdge('x',x+TILE,z,1);
   if(!floors.has(`${cx},${cz-1}`))addEdge('z',z,x,-1);
   if(!floors.has(`${cx},${cz+1}`))addEdge('z',z+TILE,x,1);
 }
 for(const [key,values]of edgeGroups){
   const [axis,ff,ss]=key.split(','),fixed=+ff,side=+ss;values.sort((a,b)=>a-b);
   for(let i=0;i<values.length;){let end=i;while(values[end+1]===values[end]+TILE)end++;
     const length=values[end]-values[i]+TILE,mid=values[i]+length/2;
     const x=axis==='x'?fixed+side*.08:mid,z=axis==='z'?fixed+side*.08:mid;
     const w=axis==='x'?.16:length,d=axis==='z'?.16:length;
     g.box(x,2.35,z,w,4.7,d,colors.wall);
     g.box(x,.14,z,w+.035,.28,d+.035,colors.trim);
     g.box(x,3.75,z,w+.04,.12,d+.04,0x505d4d);
     i=end+1;
   }
 }
 const sign=(x,y,z,w,h,yaw,title,sub,style='green')=>signs.sign(x,y,z,w,h,yaw,atlas.add(title,sub,style));
 const hanging=(x,z,w,title,sub='',yaw=0)=>{
   const dx=Math.cos(yaw)*w*.36,dz=-Math.sin(yaw)*w*.36;
   for(const s of [-1,1])g.box(x+dx*s,4.14,z+dz*s,.025,1.08,.025,0x333f33);
   if(Math.abs(Math.sin(yaw))<.5)g.box(x,3.53,z,w,.72,.12,0x102e24);
   else g.box(x,3.53,z,.12,.72,w,0x102e24);
   const nx=Math.sin(yaw)*.075,nz=Math.cos(yaw)*.075;
   sign(x+nx,3.53,z+nz,w-.05,.68,yaw,title,sub);
   sign(x-nx,3.53,z-nz,w-.05,.68,yaw+Math.PI,title,sub);
 };
 const light=(x,z,w=2.3,d=.18)=>{
   g.box(x,4.58,z,w,.10,d,0xcbd9b4,0,.95);
   g.box(x,4.63,z,w+.16,.11,d+.08,0x233b31);
   // A small inlaid reflection in the polished tile.
   g.box(x,.008,z,w*.7,.006,d*.32,0xa8ad8d,0,.15);
 };
 for(let z=15;z<=30;z+=4.5)for(const x of [-4.5,4.5])light(x,z);
 for(let z=-9;z<13;z+=6)for(const x of [-7.5,7.5])light(x,z);
 for(let x=-21;x<=36;x+=6){light(x,-7.5);if(x< -12||x>12)light(x,6,1.6);}
 for(const z of [-3,3])light(27,z,1.6);
 for(const room of RESTROOMS){light(room.left+4.5,room.back+6.5,2.5);for(const offset of [1.5,4.5,7.5])light(room.left+offset,room.back+1.8,1.3);}
 // Slatted storefronts, with illuminated fascia and shallow window displays.
 function shop(x,z,yaw,name,sub,w=6){
   const local=(px,py,pz)=>[x+px*Math.cos(yaw)+pz*Math.sin(yaw),py,z-px*Math.sin(yaw)+pz*Math.cos(yaw)];
   const box=(px,py,pz,ww,hh,dd,color)=>{const p=local(px,py,pz);if(Math.abs(Math.sin(yaw))>.5)g.box(...p,dd,hh,ww,color);else g.box(...p,ww,hh,dd,color);};
   box(0,1.65,0,w,3.3,.08,0x293f36);
   for(let y=.3;y<3.0;y+=.16)box(0,y,.06,w-.24,.035,.035,0x536255);
   for(const s of [-1,1])box(s*(w/2-.08),1.68,.12,.16,3.35,.16,0x77735a);
   box(0,3.45,.05,w,.55,.18,0x172d24);
   const p=local(0,3.46,.155);sign(...p,w-.3,.50,yaw,name,sub,'gold');
 }
 shop(-8.88,27,Math.PI/2,'mori.','LIFE & HOME',7);
 shop(-8.88,18,Math.PI/2,'LUNE','FINE JEWELRY',5.5);
 shop(8.88,16,-Math.PI/2,'NOCTURNE','COFFEE & ROASTERY',5.2);
 shop(8.88,31,-Math.PI/2,'SEASON','FLOWER & GREEN',3.4);
 shop(-11.88,0,Math.PI/2,'FORME','CONTEMPORARY WEAR',4.7);
 shop(11.88,0,-Math.PI/2,'quiet room','BOOKS & CULTURE',4.7);
 shop(-11.88,10.4,Math.PI/2,'KASA','DAILY ESSENTIALS',2.7);
 shop(11.88,10.4,-Math.PI/2,'THÉ','TEA & SWEETS',2.7);
 shop(8,-11.88,0,'ECHO','SOUND & LIVING',7.6);
 shop(18,-11.88,0,'THE ARCHIVE','SELECT STORE',7.8);
 shop(15,8.88,Math.PI,'MIZU','COSMETICS',5.5);
 shop(-15,8.88,Math.PI,'PATINA','LEATHER GOODS',5.5);
 // Architectural beams, not at player height.
 for(const z of [13,22,32]){g.box(0,4.4,z,18,.40,.42,0x4f5b4b);}
 for(const x of [-11,11])for(const z of [-1.8,10.8]){
   g.box(x,2.2,z,.7,4.4,.7,0x66705c);g.box(x,.25,z,.8,.5,.8,0x33483a);
 }
 // Benches and planters match the collider footprints in map.js.
 for(const o of obstacles){
   if(o.type==='bench'){
     g.box(o.x,.46,o.z,o.w,.18,o.d,colors.wood);
     for(const s of [-1,1])g.box(o.x+(o.w>o.d?s*o.w*.35:0),.2,o.z+(o.d>=o.w?s*o.d*.35:0),o.w>o.d?.13:.65,.45,o.d>o.w?.13:.65,colors.metal);
     if(o.d>o.w){g.box(o.x+(o.x<0?-.38:.38),.85,o.z,.13,.65,o.d,0x6d6548);}
   }
   if(o.type==='plant'){
     g.cylinder(o.x,.42,o.z,.60,.84,0x666650,10,.68);g.cylinder(o.x,.87,o.z,.61,.1,0x293d2c,10);
     g.cylinder(o.x,1.43,o.z,.095,1.3,0x62523a,7,.055);
     for(let j=0;j<7;j++){const a=j*2.4;g.cylinder(o.x+Math.sin(a)*.38,1.9+(j%3)*.22,o.z+Math.cos(a)*.38,.5,.9,0x34563a,5,.08);}
   }
   if(o.type==='wetfloor'){
     g.box(o.x,.43,o.z,.55,.86,.45,0xbca157);sign(o.x,.5,o.z+.24,.48,.31,0,'!','CAUTION','gold');
   }
   if(o.type==='partition'){g.box(o.x,1.34,o.z,o.w,2.68,o.d,0x688877);g.box(o.x,.12,o.z,o.w+.02,.24,o.d+.02,0x233c32);}
   if(o.type==='toilet'){
     g.cylinder(o.x,.25,o.z,.26,.5,0xc5cdc0,12,.30);
     g.cylinder(o.x,.49,o.z+.18,.4,.15,0xe0e3d5,14,.43);
     g.cylinder(o.x,.574,o.z+.18,.25,.015,0x405e50,14);
     g.box(o.x,.83,o.z-.3,.7,.75,.30,0xd2d9c9);
     g.box(o.x+.19,1.23,o.z-.29,.12,.025,.09,0x879c89);
     g.box(o.x+.58,.70,o.z+.10,.12,.10,.26,0xbdc2ad);
   }
   if(o.type==='occupied'){
     g.box(o.x,1.4,o.z,o.w,2.8,o.d,0x577261);sign(o.x,1.6,o.z+o.d/2+.02,1.5,.38,0,'使用中','OCCUPIED','red');
   }
   if(o.type==='locker'){
     g.box(o.x,1.35,o.z,o.w,2.7,o.d,0x304e51);
     for(let y=.4;y<2.7;y+=.65)for(const x of [-.55,.05,.65]){g.box(o.x+x,y,o.z+1.02,.52,.55,.06,0x607c78);g.box(o.x+x+.14,y,o.z+1.06,.04,.12,.04,0xb8b397);}
   }
 }
 // Atrium fountain, deliberately dry after hours.
 g.cylinder(0,.20,4,2.60,.4,0x555e4b,24);g.cylinder(0,.45,4,2.43,.2,0xaca387,24);
 g.cylinder(0,.56,4,2.12,.07,0x203f36,24);g.cylinder(0,.80,4,.48,.6,0x78836a,10,.36);
 g.cylinder(0,1.45,4,.12,1,0x828d6d,8,.09);g.cylinder(0,1.93,4,.70,.14,0x969d7e,14);
 // Directory kiosk.
 g.box(-3.8,.55,22.7,.65,1.1,.5,0x364a3b);g.box(-3.8,1.6,22.7,2.8,1.5,.18,0x233e31);
 sign(-3.8,1.8,22.805,2.62,.68,0,'1F   FLOOR GUIDE','KASUMI MALL','cream');
 sign(-3.8,1.12,22.81,2.62,.55,0,'↑ 北側 WC   ← 西側 WC','RESTROOMS / NORTH & WEST','green');
 hanging(0,20,4.5,'↑  お手洗い   RESTROOMS','NORTH GALLERY / WEST WING');
 hanging(0,12,4.4,'← 西側 WC     東側 WC →','KASUMI MALL / 1F');
 hanging(14.5,6,3.5,'↑ 東側トイレ','EAST WING → NORTH GALLERY',Math.PI/2);
 hanging(27,2,3.7,'↑ お手洗い  右折 →','NORTH GALLERY');
 hanging(27,-6.8,3.6,'お手洗い →','RESTROOMS / EAST');
 sign(7.39,1.55,4.9,1.7,.9,Math.PI/2,'東側トイレ →','左折、その先を右へ','cream');
 g.box(7.3,1.0,4.9,.15,2,1.8,0x273e30);
 sign(-23.82,2.8,5.5,3.5,.7,Math.PI/2,'お手洗い','RESTROOMS / WEST');
 sign(-1.5,3.25,-12.1,4,.7,0,'お手洗い','RESTROOMS / NORTH');
 sign(30.12,3.1,-7.5,4.8,.78,-Math.PI/2,'お手洗い','RESTROOMS / EAST');
 sign(13,3.2,29.86,3.6,.7,Math.PI,'▣ コインロッカー','COIN LOCKERS','cream');
 // Restroom mirrors, washbasins, and a hand dryer.
 g.box(34.5,1.85,-3.12,3.2,1.25,.09,0x8ba49a);
 g.box(34.5,.9,-3.45,3.6,.16,.65,0xc6c6ad);
 for(const x of [33.5,35.5]){g.cylinder(x,1,-3.6,.34,.15,0xd2d8c9,12);g.box(x,1.15,-3.3,.04,.28,.04,0x97a79a);}
 g.box(38.83,1.35,-5,.26,.65,.6,0xb9c8b4);
 // A distant closed entrance, mall branding and clock.
 sign(0,3.25,32.82,6,.9,Math.PI,'KASUMI MALL','HAVE A QUIET EVENING','gold');
 for(const x of [-4.5,0,4.5])g.box(x,1.8,32.9,4.35,3.55,.10,0x203e35);
 sign(0,2.3,32.8,3,.7,Math.PI,'CLOSED','21:47','dark');

 const staticMesh=renderer.upload(g),signMesh=renderer.upload(signs),doorMeshes=[];
 for(const d of doors){
   const dg=new Geometry();dg.box(-d.w/2,1.34,0,d.w,2.5,.12,d.locked?0x526e5c:0x7d9c87);
   dg.box(-d.w+.18,1.1,.09,.07,.24,.09,0xb0b49a);
   dg.box(-d.w+.16,1.55,.078,.12,.12,.03,d.locked?0xc68b73:0xc4e5a6,0,.7);
   const mesh=renderer.upload(dg);doorMeshes.push({door:d,mesh,angle:0});
 }
 // Shared templates keep all room/status combinations allocation-free on retries.
 const cubicleSigns=new Map();
 for(const [id,title,sub,style] of [['broken','故障中','OUT OF ORDER','red'],['occupied','使用中','OCCUPIED','red'],['available','空室','VACANT','green'],['cleaning','清掃中','CLEANING','gold']]){
   for(let slot=1;slot<=3;slot++){
     const sg=new Geometry();sg.sign(0,2.98,0,2.5,.48,0,atlas.add(`${String(slot).padStart(2,'0')}  ${title}`,sub,style));
     cubicleSigns.set(`${id}:${slot}`,renderer.upload(sg));
   }
 }
 const roomSigns=new Map();
 for(const room of RESTROOMS)for(const [state,title,sub,style] of [
   ['available','利用可能','CHECK CUBICLE SIGNS','green'],['cleaning','清 掃 中','CLEANING / TRY ANOTHER WC','gold'],['occupied','全室使用中','OCCUPIED / TRY ANOTHER WC','red'],
 ]){
   const sg=new Geometry(),{x,z,yaw}=room.entry;
   sg.sign(x,2.3,z,2.7,.65,yaw,atlas.add(title,sub,style));
   roomSigns.set(`${room.id}:${state}`,renderer.upload(sg));
 }
 const barrier=new Geometry();barrier.box(-25.1,.75,5.1,.45,1.5,3.8,0x687553);
 barrier.sign(-24.83,1.25,5.1,2.9,.9,Math.PI/2,atlas.add('清 掃 中','CLEANING / TRY ANOTHER WC','gold'));
 const barrierMesh=renderer.upload(barrier);
 renderer.setAtlas(atlas);
 const stageMeshes=new Map();
 for(const stage of STAGES){
   const props=new Geometry();
   for(const p of stage.props){
     props.box(p.x,.06,p.z,p.w+.12,.12,p.d+.12,0x25392f);
     props.box(p.x,.62,p.z,p.w,1.12,p.d,p.type==='cart'?0x52685c:0x756b4b);
     props.box(p.x,1.24,p.z,p.w+.06,.12,p.d+.06,0xaaa082);
     for(const offset of [-.26,.26])props.box(p.x+offset,1.45,p.z,.32,.30,.38,0x9a9b80);
     if(p.type==='cart')props.box(p.x+p.w/2,1.08,p.z,.06,.75,p.d+.14,0x879b88);
   }
   stageMeshes.set(stage.id,renderer.upload(props));
 }
 const personTemplates=[0x6d7862,0x6b6152,0x48675d,0x7c6c68].map(shirt=>{
   const human=new Geometry();
   human.cylinder(0,1.09,0,.23,.64,shirt,8,.25);
   human.cylinder(0,1.61,0,.17,.32,0xb59f80,8,.16);
   human.cylinder(0,1.79,0,.175,.09,0x29332a,8);
   for(const side of [-1,1]){
     human.box(side*.13,.46,0,.19,.76,.23,0x2e4036);
     human.box(side*.13,.09,-.065,.22,.16,.36,0x24332b);
     human.box(side*.30,1.05,0,.14,.59,.17,shirt);
     human.box(side*.30,.71,0,.12,.13,.15,0xa99173);
   }
   // A shopping bag gives the silhouettes an ordinary mall character.
   human.box(.37,.51,.06,.22,.39,.22,0x9a8c68);
   return renderer.upload(human);
 });
 let people=[];
 const baseMeshes=[staticMesh,signMesh,...doorMeshes.map(d=>d.mesh)];
 const api={
   meshes:baseMeshes,
   update(dt,player=null,active=false){
     for(const d of doorMeshes){const goal=d.door.open?-Math.PI/2:0;d.angle+=(goal-d.angle)*Math.min(1,dt*7);d.mesh.model=modelMatrix(d.door.x+d.door.w/2,0,d.door.z,d.angle);}
     if(active&&player)updateCrowd(dt,player);
     for(const {person,mesh} of people)mesh.model=modelMatrix(person.x,active?Math.sin(person.t*person.length*6)*.014:0,person.z,person.yaw);
   },
   reset(stageId='easy',random=Math.random){
     const stage=activateStage(stageId,random);
     for(const d of doorMeshes){d.door.open=false;d.angle=0;d.mesh.model=modelMatrix(d.door.x+d.door.w/2,0,d.door.z,0);}
     people=crowd.map(person=>({person,mesh:{...personTemplates[person.id%personTemplates.length],model:modelMatrix(person.x,0,person.z,0)}}));
     const plaque=(id,slot,x,z)=>({...cubicleSigns.get(`${id}:${slot}`),model:modelMatrix(x-.3,0,z+.10)});
     const statusSigns=doors.map(d=>plaque(d.id,d.cubicle,d.x,d.z));
     const closedDoors=restroomObstacles.filter(o=>o.type==='blocked-door').map(d=>{
       const room=RESTROOMS.find(r=>r.id===d.roomId);
       statusSigns.push(plaque(room.state,d.slot,d.x,d.z));
       return {...doorMeshes[0].mesh,model:modelMatrix(d.x+d.w/2,0,d.z)};
     });
     api.meshes=[...baseMeshes,...closedDoors,...statusSigns,...RESTROOMS.map(r=>roomSigns.get(`${r.id}:${r.state}`)),
       ...(RESTROOMS[1].state==='cleaning'?[barrierMesh]:[]),stageMeshes.get(stage.id),...people.map(p=>p.mesh)];
   },
 };
 return api;
}
