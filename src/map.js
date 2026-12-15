// Coordinates are metres. Keeping navigation/collision data independent of graphics
// makes new stages possible without changing the simulation.
export const TILE=3;
export const SPAWN={x:0,z:28,yaw:0};
// Every restroom shares the same three-cubicle layout, facing south.
export const RESTROOMS=[
 {id:'east',name:'東側トイレ',left:30,back:-12,target:'east-room',state:'available',entry:{x:30.15,z:-6.6,yaw:-Math.PI/2}},
 {id:'west',name:'西側トイレ',left:-33,back:0,target:'cleaning',state:'cleaning',entry:{x:-24.15,z:5.1,yaw:Math.PI/2}},
 {id:'north',name:'北側トイレ',left:-6,back:-21,target:'full',state:'occupied',entry:{x:-1.5,z:-12.15,yaw:0}},
];
export const restroomObstacles=[];
export function activeRestroom(){return RESTROOMS.find(room=>room.state==='available');}
const cubicleFixtures=RESTROOMS.flatMap(room=>[
 ...[3,6].map(x=>({x:room.left+x,z:room.back+1.7,w:.12,d:3.4,type:'partition'})),
 ...[.35,3.35,6.35].map(x=>({x:room.left+x,z:room.back+3.45,w:.7,d:.12,type:'partition'})),
 ...[1.5,4.5,7.5].map(x=>({x:room.left+x,z:room.back+1.1,w:.8,d:1.1,type:'toilet'})),
]);
const normalProps=[
 {x:-1.7,z:17,w:2.1,d:1.4,type:'display'},
 {x:17,z:7.5,w:1.3,d:1.3,type:'cart'},
 {x:27,z:-4.5,w:1.2,d:.8,type:'display'},
];
export const STAGES=[
 {id:'easy',level:'EASY',name:'閉店間際のモール',description:'使えるトイレは毎回変わる。案内板を頼りに、生還を。',crowdCount:0,props:[]},
 {id:'normal',level:'NORMAL',name:'週末のショッピングモール',description:'行き交う買い物客と搬入カート。進路を見極めろ。',crowdCount:8,props:normalProps},
 {id:'hard',level:'HARD',name:'セール最終日のモール',description:'便意60%からの戦い。強い波と蛇行する通路を突破しろ。',crowdCount:24,props:[...normalProps,
   {x:4.7,z:24,w:2.2,d:1.4,type:'display'},
   {x:-4,z:14,w:2.4,d:1.4,type:'display'},
   {x:5.7,z:10,w:2,d:1.6,type:'cart'},
   {x:22,z:4.3,w:1.3,d:1.1,type:'cart'},
   {x:15,z:-6.3,w:2.2,d:1.4,type:'display'},
   {x:28,z:-8.8,w:1.2,d:.9,type:'cart'},
   {x:-3,z:25.5,w:11.3,d:.85,type:'display'},
   {x:3,z:20.8,w:11.3,d:.85,type:'display'},
   {x:-3,z:16.1,w:11.3,d:.85,type:'display'},
 ]},
];
export const stageObstacles=[];
export const crowd=[];
// Pedestrian routes stay out of the usable restroom and leave room to pass.
const crowdRoutes=[
 [-5.3,29.6,5.3,29.6], [7.7,15,7.7,30], [-6.3,11.8,6.3,11.8], [13,6.2,29,6.2],
 [-7.7,15,-7.7,30], [-6,-2,6,-2], [28.4,-8,28.4,5.5], [5,-9.9,21,-9.9],
 [-5.5,26.5,5.5,26.5], [-5.5,21.4,5.5,21.4], [9.5,-2,9.5,10], [-9.5,-2,-9.5,10],
 [13,5.6,29,5.6], [6,-4.4,21,-4.4], [-21,6.6,-13,6.6], [7.7,15,7.7,30],
 [-6.3,11.8,6.3,11.8], [5,-9.9,21,-9.9],
];
const rects=[[-9,9,12,33],[-12,12,-3,12],[12,30,3,9],[24,30,-12,9],[-12,30,-12,-3],[-24,-12,3,9],[-24,-18,-12,9],[-24,-12,-12,-6],[-33,-24,0,9],[-6,3,-21,-12],[30,39,-12,-3],[9,15,21,30]];
export const floors=new Set();
for(const [x0,x1,z0,z1] of rects)for(let x=x0;x<x1;x+=TILE)for(let z=z0;z<z1;z+=TILE)floors.add(`${x/TILE},${z/TILE}`);
export const isFloor=(x,z)=>floors.has(`${Math.floor(x/TILE)},${Math.floor(z/TILE)}`);
export const obstacles=[
 {x:0,z:4,w:5.2,d:5.2,type:'fountain'},
 {x:-6.7,z:20,w:1.1,d:3.2,type:'bench'},{x:6.7,z:16,w:1.1,d:3.2,type:'bench'},
 {x:-8,z:9,w:1.3,d:1.3,type:'plant'},{x:8,z:9,w:1.3,d:1.3,type:'plant'},
 {x:8,z:-1,w:1.3,d:1.3,type:'plant'},{x:-8,z:-1,w:1.3,d:1.3,type:'plant'},
 {x:18,z:4.1,w:2.4,d:.85,type:'bench'},{x:26,z:-.5,w:1.4,d:1.4,type:'plant'},
 {x:-20,z:3.7,w:1.3,d:1.3,type:'plant'},
 {x:1.8,z:20,w:.75,d:.75,type:'wetfloor'},
 {x:24,z:-8,w:.8,d:.8,type:'wetfloor'},
 {x:11,z:26,w:2,d:2,type:'locker'},
 ...cubicleFixtures,
 {x:-3.8,z:22.7,w:2.85,d:.55,type:'kiosk'},
 {x:7.3,z:4.9,w:.2,d:1.8,type:'east-sign'},
 ...[-11,11].flatMap(x=>[-1.8,10.8].map(z=>({x,z,w:.8,d:.8,type:'pillar'}))),
];
export const doors=[
 {id:'broken',x:31.8,z:-8.55,w:2.1,open:false,locked:true},
 {id:'occupied',x:34.8,z:-8.55,w:2.1,open:false,locked:true},
 {id:'available',x:37.8,z:-8.55,w:2.1,open:false,locked:false},
];
export const targets=[
 {id:'directory',x:-3.8,z:23.02,r:3.5,label:'フロア案内',action:'案内を見る',text:'トイレは北側と西側。東側の連絡通路にもあるようだ。',kind:'sign'},
 {id:'east-sign',x:7.5,z:4.9,r:3.4,label:'東ウイング案内',action:'案内を見る',text:'東ウイングのトイレ → 連絡通路を進み、左折。その先を右。',kind:'sign'},
 {id:'east-room',x:30.15,z:-6.6,r:3,label:'東側トイレ',action:'調べる',text:'開いている。個室の表示を確かめよう。',kind:'sign'},
 {id:'cleaning',x:-24.72,z:5.1,r:4,label:'西側トイレ',action:'調べる',text:'清掃中……だと……？ 北側にもトイレがあるらしい。',kind:'blocked'},
 {id:'full',x:-1.5,z:-12.15,r:3,label:'北側トイレ',action:'調べる',text:'全部、使用中。東側のトイレへ……頼む。',kind:'blocked'},
 {id:'locker',x:11,z:27.15,r:3.8,label:'青いピクトグラム',action:'調べる',text:'コインロッカー。今、預けたいのは荷物じゃない。',kind:'blocked'},
 {id:'broken',x:31.8,z:-8.45,r:2.25,label:'個室 01 / 故障中',action:'調べる',text:'故障中。隣だ。まだ、隣がある。',kind:'door'},
 {id:'occupied',x:34.8,z:-8.45,r:2.25,label:'個室 02 / 使用中',action:'調べる',text:'「入ってます」……どうか、ごゆっくり。',kind:'door'},
 {id:'available',x:37.8,z:-8.45,r:2.45,label:'個室 03 / 空室',action:'扉を開く',text:'空いてる……！ 便座まで、あと少し。',kind:'door'},
 {id:'seat',x:37.5,z:-10.5,r:1.65,label:'便座',action:'座る',text:'ここまで、よく耐えた。',kind:'seat'},
];
export function inBox(x,z,b,r=0){return Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r;}
export function canStand(x,z,r=.24,doorState=doors,ignorePerson=null){
 for(const [dx,dz] of [[-r,-r],[-r,r],[r,-r],[r,r],[0,0]])if(!isFloor(x+dx,z+dz))return false;
 for(const b of obstacles)if(inBox(x,z,b,r))return false;
 for(const b of stageObstacles)if(inBox(x,z,b,r))return false;
 for(const b of restroomObstacles)if(inBox(x,z,b,r))return false;
 for(const person of crowd)if(person!==ignorePerson&&inBox(x,z,person,r))return false;
 for(const d of doorState){
   if(!d.open&&inBox(x,z,{x:d.x,z:d.z,w:d.w,d:.13},r))return false;
   // The open panel rests against the right wall of the cubicle.
   if(d.open&&inBox(x,z,{x:d.x+d.w/2-.07,z:d.z-d.w/2,w:.13,d:d.w},r))return false;
 }
 return true;
}
export function moveWithCollision(player,dx,dz,doorState=doors){
 let hit=false;const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.1));
 for(let i=0;i<steps;i++){
   if(canStand(player.x+dx/steps,player.z,.24,doorState))player.x+=dx/steps;else if(Math.abs(dx)>.0001)hit=true;
   if(canStand(player.x,player.z+dz/steps,.24,doorState))player.z+=dz/steps;else if(Math.abs(dz)>.0001)hit=true;
 }
 return hit;
}
export function lineOfSight(ax,az,bx,bz,doorState=doors){
 const distance=Math.hypot(bx-ax,bz-az),steps=Math.ceil(distance/.15);
 for(let i=1;i<steps;i++){
   const t=i/steps,x=ax+(bx-ax)*t,z=az+(bz-az)*t;
   if(!isFloor(x,z))return false;
   if(obstacles.some(o=>o.type!=='toilet'&&inBox(x,z,o))||stageObstacles.some(o=>inBox(x,z,o))||restroomObstacles.some(o=>inBox(x,z,o))||crowd.some(o=>inBox(x,z,o)))return false;
   if(doorState.some(d=>!d.open&&inBox(x,z,{x:d.x,z:d.z,w:d.w,d:.10})))return false;
 }
 return true;
}
// Keep status IDs stable while moving the playable cubicles to the chosen room.
export function resetCubicles(randomize=false,random=Math.random,roomId='east',reverseClosed=false){
 const room=RESTROOMS.find(r=>r.id===roomId)||RESTROOMS[0],slots=[0,1,2];
 if(randomize)for(let i=slots.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[slots[i],slots[j]]=[slots[j],slots[i]];}
 const closedStates=reverseClosed?['occupied','cleaning']:['cleaning','occupied'];let closedIndex=0;
 restroomObstacles.length=0;
 for(const other of RESTROOMS){
   other.state=other===room?'available':closedStates[closedIndex++];
   const target=targets.find(t=>t.id===other.target);
   target.kind=other.state==='available'?'sign':'blocked';
   target.label=`${other.name} / ${other.state==='available'?'利用可能':other.state==='cleaning'?'清掃中':'全室使用中'}`;
   target.text=other.state==='available'?'開いている。個室の表示を確かめよう。':other.state==='cleaning'?'清掃中……だと……？ 別のトイレを探そう。':'全部、使用中。別のトイレへ……頼む。';
   if(other!==room)for(let slot=0;slot<3;slot++)restroomObstacles.push({x:other.left+1.8+slot*3,z:other.back+3.45,w:2.1,d:.13,type:'blocked-door',roomId:other.id,slot:slot+1});
 }
 if(RESTROOMS[1].state==='cleaning')restroomObstacles.push({x:-25.1,z:5.1,w:.5,d:3.8,type:'cleaning-barrier'});
 for(let i=0;i<doors.length;i++){
   const d=doors[i],slot=slots[i],target=targets.find(t=>t.id===d.id);
   d.roomId=room.id;d.cubicle=slot+1;d.x=room.left+1.8+slot*3;d.z=room.back+3.45;d.open=false;
   target.x=d.x;target.z=d.z+.1;target.cubicle=d.cubicle;
   target.label=`個室 ${String(d.cubicle).padStart(2,'0')} / ${d.id==='broken'?'故障中':d.id==='occupied'?'使用中':'空室'}`;
 }
 Object.assign(targets.find(t=>t.id==='seat'),{x:usableDoor().x-.3,z:room.back+1.5});
}
export function usableDoor(){return doors.find(d=>!d.locked);}
export function insideUsableCubicle(player){
 const d=usableDoor();
 return d.open&&Math.abs(player.x-(d.x-.3))<1.26&&player.z<d.z-.15&&player.z>activeRestroom().back;
}
export function activateStage(id='easy',random=Math.random){
 const stage=STAGES.find(s=>s.id===id)||STAGES[0];
 const roomId=stage.id==='easy'?RESTROOMS[Math.floor(random()*RESTROOMS.length)].id:'east';
 resetCubicles(stage.id==='easy',random,roomId,stage.id==='easy'&&random()<.5);
 stageObstacles.splice(0,stageObstacles.length,...stage.props.map(p=>({...p})));
 crowd.length=0;
 for(let i=0;i<stage.crowdCount;i++){
   const [ax,az,bx,bz]=crowdRoutes[i%crowdRoutes.length],length=Math.hypot(bx-ax,bz-az);
   const person={id:i,x:ax,z:az,w:.56,d:.56,ax,az,bx,bz,t:(i*.337+.2)%1,direction:i%2?-1:1,speed:(.65+(i%4)*.12)*(stage.id==='hard'?1.35:1),length,yaw:0};
   for(let attempt=0;attempt<24;attempt++){
     person.x=ax+(bx-ax)*person.t;person.z=az+(bz-az)*person.t;
     if(canStand(person.x,person.z,.29,doors))break;
     person.t=(person.t+.073)%1;
   }
   if(canStand(person.x,person.z,.29,doors))crowd.push(person);
 }
 return stage;
}
export function updateCrowd(dt,player){
 for(const person of crowd){
   let t=person.t+person.direction*person.speed*dt/person.length;
   if(t<0||t>1){person.direction*=-1;t=Math.max(0,Math.min(1,t));}
   const x=person.ax+(person.bx-person.ax)*t,z=person.az+(person.bz-person.az)*t;
   // Never push the player through a wall or clip through someone standing still.
   if(Math.hypot(player.x-x,player.z-z)>.78&&canStand(x,z,.29,doors,person)){
     person.x=x;person.z=z;person.t=t;
   }else if(Math.hypot(player.x-x,player.z-z)>.78){person.direction*=-1;}
   person.yaw=Math.atan2((person.bx-person.ax)*person.direction,-(person.bz-person.az)*person.direction);
 }
}
export function locationName(x,z){
 if(x>30)return '東側トイレ';if(z< -12)return '北側トイレ';if(x< -24)return '西側トイレ';
 if(z< -3)return '北ギャラリー';if(x>12)return '東ウイング';if(x< -12)return '西ウイング';
 if(z<12)return '中央アトリウム';if(x>9)return 'ロッカーコーナー';return '南エントランス';
}
// Navigation distance to the usable cubicle (not a misleading through-wall line).
export function distanceToToilet(x,z){
 const seat=targets.find(t=>t.id==='seat'),step=.75,start=[Math.floor(x/step),Math.floor(z/step)],goal=[Math.floor(seat.x/step),Math.floor((seat.z+.75)/step)];
 const key=(a,b)=>`${a},${b}`;const queue=[[...start,0]],seen=new Set([key(...start)]);
 const openDoors=doors.map(d=>({...d,open:!d.locked}));
 for(let head=0;head<queue.length;head++){
   const [cx,cz,dist]=queue[head];if(cx===goal[0]&&cz===goal[1])return Math.round(dist*step);
   for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]){
     const nx=cx+dx,nz=cz+dz,k=key(nx,nz);if(seen.has(k))continue;seen.add(k);
     if(canStand((nx+.5)*step,(nz+.5)*step,.20,openDoors))queue.push([nx,nz,dist+1]);
   }
 }
 return null;
}

// A deterministic title/default state; gameplay resets randomize only EASY.
resetCubicles();
