// Keep the speed ratios between walking, running and bracing consistent.
export const MOVEMENT_SPEED={walk:3.375,run:5.325,clench:1.98};

export class Controls {
 constructor(root,settings){
   this.root=root;this.settings=settings;this.x=0;this.y=0;this.yaw=0;this.pitch=0;this.run=false;this.clench=false;this.enabled=false;this.keys=new Set();this.pointers=new Map();this.lookId=null;this.joyId=null;
   const joy=root.querySelector('#joystick'),knob=root.querySelector('#joystick-knob');
   const lookSurfaces=[root.querySelector('#look-zone'),root.querySelector('#world')];
   const capture=(e)=>{e.preventDefault();try{e.currentTarget.setPointerCapture(e.pointerId);}catch{}};
   joy.addEventListener('pointerdown',e=>{if(!this.enabled||this.joyId!==null)return;capture(e);this.joyId=e.pointerId;this.joyBounds=joy.getBoundingClientRect();this.updateJoy(e,knob);});
   joy.addEventListener('pointermove',e=>{if(e.pointerId===this.joyId)this.updateJoy(e,knob);});
   const endJoy=e=>{if(e.pointerId!==this.joyId)return;this.joyId=null;this.x=0;this.y=0;knob.style.transform='translate(-50%,-50%)';};
   for(const type of ['pointerup','pointercancel','lostpointercapture'])joy.addEventListener(type,endJoy);
   for(const zone of lookSurfaces){
   zone.addEventListener('pointerdown',e=>{if(!this.enabled||this.lookId!==null||(e.button!==undefined&&e.button!==0&&e.button!==2))return;capture(e);this.lookId=e.pointerId;this.lookX=e.clientX;this.lookY=e.clientY;});
   zone.addEventListener('pointermove',e=>{
     if(e.pointerId!==this.lookId)return;
     const scale=.0042*this.settings.sensitivity;
     this.yaw+=(e.clientX-this.lookX)*scale;this.pitch-=(e.clientY-this.lookY)*scale;
     this.lookX=e.clientX;this.lookY=e.clientY;
   });
   for(const type of ['pointerup','pointercancel','lostpointercapture'])zone.addEventListener(type,e=>{if(e.pointerId===this.lookId)this.lookId=null;});
   }
   for(const name of ['run','clench']){
     const button=root.querySelector('#'+name),ids=new Set();this.pointers.set(name,ids);
     button.addEventListener('pointerdown',e=>{if(!this.enabled)return;capture(e);ids.add(e.pointerId);this[name]=true;button.classList.add('held');});
     const release=e=>{ids.delete(e.pointerId);this[name]=ids.size>0;button.classList.toggle('held',this[name]);};
     for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,release);
   }
   window.addEventListener('keydown',e=>{
     if(!this.enabled||e.target.matches('input,select,textarea'))return;
     if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Space','KeyE'].includes(e.code)){e.preventDefault();this.keys.add(e.code);}
     if(e.code==='KeyE'&&!e.repeat)this.onInteract?.();
     if(e.code==='Escape')this.onPause?.();
   });
   window.addEventListener('keyup',e=>this.keys.delete(e.code));
   window.addEventListener('blur',()=>{this.clear();this.onBlur?.();});
   root.addEventListener('contextmenu',e=>e.preventDefault());
   root.addEventListener('selectstart',e=>e.preventDefault());
   window.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false});
 }
 updateJoy(e,knob){
   const b=this.joyBounds,r=b.width*.35;let dx=e.clientX-(b.left+b.width/2),dy=e.clientY-(b.top+b.height/2);const length=Math.hypot(dx,dy);if(length>r){dx*=r/length;dy*=r/length;}
   const dead=.10;this.x=Math.abs(dx/r)>dead?dx/r:0;this.y=Math.abs(dy/r)>dead?dy/r:0;
   knob.style.transform=`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`;
 }
 read(dt){
   let x=this.x+(this.keys.has('KeyD')?1:0)-(this.keys.has('KeyA')?1:0),y=this.y+(this.keys.has('KeyS')?1:0)-(this.keys.has('KeyW')?1:0);
   if(this.keys.has('ArrowUp'))this.pitch+=dt*.85;if(this.keys.has('ArrowDown'))this.pitch-=dt*.85;
   if(this.keys.has('ArrowLeft'))this.yaw-=dt*1.7;if(this.keys.has('ArrowRight'))this.yaw+=dt*1.7;
   const length=Math.hypot(x,y);if(length>1){x/=length;y/=length;}
   const run=this.run||this.keys.has('ShiftLeft')||this.keys.has('ShiftRight'),clench=this.clench||this.keys.has('Space');
   this.root.querySelector('#run').classList.toggle('held',run);
   this.root.querySelector('#clench').classList.toggle('held',clench);
   return{x,y,yaw:this.yaw,pitch:this.pitch,run,clench};
 }
 clear(){
   this.x=0;this.y=0;this.run=false;this.clench=false;this.keys.clear();this.lookId=null;this.joyId=null;
   for(const ids of this.pointers.values())ids.clear();
   this.root.querySelectorAll('.held').forEach(b=>b.classList.remove('held'));
   this.root.querySelector('#joystick-knob').style.transform='translate(-50%,-50%)';
 }
}
