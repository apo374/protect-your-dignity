// Coordinates are metres. Keeping navigation/collision data independent of graphics
// makes new stages possible without changing the simulation.
export const TILE=3;
export const SPAWN={x:0,z:28,yaw:0};
const rects=[[-9,9,12,33],[-12,12,-3,12],[12,30,3,9],[24,30,-12,9],[-12,30,-12,-3],[-24,-12,3,9],[-24,-18,-12,9],[-24,-12,-12,-6],[-30,-24,0,9],[-6,3,-21,-12],[30,39,-12,-3],[9,15,21,30]];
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
 // Restroom cubicle partitions, with a 1.5m entrance for each cubicle.
 {x:33,z:-10.3,w:.12,d:3.4,type:'partition'},
 {x:36,z:-10.3,w:.12,d:3.4,type:'partition'},
 {x:30.35,z:-8.55,w:.7,d:.12,type:'partition'},
 {x:33.35,z:-8.55,w:.7,d:.12,type:'partition'},
 {x:36.35,z:-8.55,w:.7,d:.12,type:'partition'},
 {x:31.5,z:-10.9,w:.8,d:1.1,type:'toilet'},
 {x:34.5,z:-10.9,w:.8,d:1.1,type:'toilet'},
 {x:37.5,z:-10.9,w:.8,d:1.1,type:'toilet'},
 {x:-4.5,z:-19.5,w:2.8,d:1.9,type:'occupied'},
 {x:-1.5,z:-19.5,w:2.8,d:1.9,type:'occupied'},
 {x:1.5,z:-19.5,w:2.8,d:1.9,type:'occupied'},
 {x:-3.8,z:22.7,w:2.85,d:.55,type:'kiosk'},
 {x:7.3,z:4.9,w:.2,d:1.8,type:'east-sign'},
 {x:-25.1,z:5.1,w:.5,d:3.8,type:'cleaning-barrier'},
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
 {id:'cleaning',x:-24.72,z:5.1,r:4,label:'西側トイレ',action:'調べる',text:'清掃中……だと……？ 北側にもトイレがあるらしい。',kind:'blocked'},
 {id:'full',x:-1.5,z:-17.4,r:4,label:'北側トイレ',action:'調べる',text:'全部、使用中。東側のトイレへ……頼む。',kind:'blocked'},
 {id:'locker',x:11,z:27.15,r:3.8,label:'青いピクトグラム',action:'調べる',text:'コインロッカー。今、預けたいのは荷物じゃない。',kind:'blocked'},
 {id:'broken',x:31.8,z:-8.45,r:2.25,label:'個室 01 / 故障中',action:'調べる',text:'故障中。隣だ。まだ、隣がある。',kind:'door'},
 {id:'occupied',x:34.8,z:-8.45,r:2.25,label:'個室 02 / 使用中',action:'調べる',text:'「入ってます」……どうか、ごゆっくり。',kind:'door'},
 {id:'available',x:37.8,z:-8.45,r:2.45,label:'個室 03 / 空室',action:'扉を開く',text:'空いてる……！ 便座まで、あと少し。',kind:'door'},
 {id:'seat',x:37.5,z:-10.5,r:1.65,label:'便座',action:'座る',text:'ここまで、よく耐えた。',kind:'seat'},
];
export function inBox(x,z,b,r=0){return Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r;}
export function canStand(x,z,r=.24,doorState=doors){
 for(const [dx,dz] of [[-r,-r],[-r,r],[r,-r],[r,r],[0,0]])if(!isFloor(x+dx,z+dz))return false;
 for(const b of obstacles)if(inBox(x,z,b,r))return false;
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
   if(obstacles.some(o=>o.type!=='toilet'&&inBox(x,z,o)))return false;
   if(doorState.some(d=>!d.open&&inBox(x,z,{x:d.x,z:d.z,w:d.w,d:.10})))return false;
 }
 return true;
}
export function locationName(x,z){
 if(x>30)return '東側トイレ';if(z< -12)return '北側トイレ';if(x< -24)return '西側トイレ';
 if(z< -3)return '北ギャラリー';if(x>12)return '東ウイング';if(x< -12)return '西ウイング';
 if(z<12)return '中央アトリウム';if(x>9)return 'ロッカーコーナー';return '南エントランス';
}
// Navigation distance to the usable cubicle (not a misleading through-wall line).
export function distanceToToilet(x,z){
 const step=.75,start=[Math.floor(x/step),Math.floor(z/step)],goal=[50,-13];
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
