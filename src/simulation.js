export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function seededRandom(seed=Date.now()){
 let a=seed>>>0;return()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};
}
const STANDARD_BALANCE={initialUrge:28,baseRate:.25,moveRate:.09,runRate:1.14,firstWave:14,firstWaveRange:4,warning:3.2,waveDuration:4.6,waveDurationRange:1.2,waveInterval:18,waveIntervalRange:9,waveRate:2.75,bracedWaveRate:.14,movingBracedWaveRate:1.25,guardedRelief:4,relief:2,recoverMoving:9,recoverStill:12,bump: .65,bumpCooldown:2.2,eventRelief:5};
export const DIFFICULTY={
 easy:STANDARD_BALANCE,
 normal:STANDARD_BALANCE,
 hard:{...STANDARD_BALANCE,initialUrge:60,baseRate:.65,moveRate:.25,runRate:2.6,firstWave:5,firstWaveRange:1.5,warning:2.4,waveDuration:4,waveDurationRange:.5,waveInterval:5.5,waveIntervalRange:2.5,waveRate:7,bracedWaveRate:.26,movingBracedWaveRate:2.6,guardedRelief:1.2,relief:.5,recoverMoving:8,recoverStill:14,bump:3.5,bumpCooldown:1.25,eventRelief:2},
};
export class Simulation {
 constructor(random=Math.random){this.random=random;this.reset();}
 reset(difficulty=this.difficulty||'easy'){
   this.difficulty=Object.hasOwn(DIFFICULTY,difficulty)?difficulty:'easy';this.balance=DIFFICULTY[this.difficulty];const b=this.balance;
   this.time=0;this.urge=b.initialUrge;this.stamina=100;this.exhausted=false;this.clenching=false;this.running=false;
   this.wave='calm';this.waveRemaining=0;this.nextWave=b.firstWave+this.random()*b.firstWaveRange;this.wavesSurvived=0;
   this.nextEvent=30+this.random()*9;this.eventWarning=null;this.eventAt=0;this.reliefUntil=0;
   this.collisionCooldown=0;this.status='playing';this.messages=[];this.events=[];this.seating=0;
 }
 emit(type,data={}){this.events.push({type,...data});}
 drain(){const events=this.events;this.events=[];return events;}
 bump(){if(this.collisionCooldown<=0){this.urge=Math.min(100,this.urge+this.balance.bump);this.collisionCooldown=this.balance.bumpCooldown;this.emit('bump');}}
 tick(dt,input){
   if(this.status!=='playing')return;
   dt=Math.min(Math.max(dt,0),.1);this.time+=dt;this.collisionCooldown-=dt;const b=this.balance;
   const moving=!!input.moving;
   this.running=!!input.run&&moving&&!input.clench&&!this.seating;
   if(this.exhausted&&!input.clench&&this.stamina>=24){this.exhausted=false;this.emit('recovered');}
   this.clenching=!!input.clench&&!this.exhausted&&this.stamina>0;
   if(this.clenching){
     this.stamina=Math.max(0,this.stamina-dt*(this.wave==='active'?19:16));
     if(this.stamina<=0){this.exhausted=true;this.clenching=false;this.emit('exhausted');}
   }else this.stamina=Math.min(100,this.stamina+dt*(moving?b.recoverMoving:b.recoverStill));
   if(this.wave==='calm'&&this.time>=this.nextWave){this.wave='warning';this.waveRemaining=b.warning;this.emit('wave-warning');}
   if(this.wave!=='calm'){
     this.waveRemaining-=dt;
     if(this.waveRemaining<=0){
       if(this.wave==='warning'){this.wave='active';this.waveRemaining=b.waveDuration+this.random()*b.waveDurationRange;this.emit('wave-start');}
       else {this.wave='calm';this.wavesSurvived++;const relief=this.clenching&&!moving?b.guardedRelief:b.relief;this.urge=Math.max(0,this.urge-relief);this.nextWave=this.time+b.waveInterval+this.random()*b.waveIntervalRange;this.emit('wave-end');}
     }
   }
   let rate=b.baseRate+(moving?b.moveRate:0)+(this.running?b.runRate:0);
   if(this.time<this.reliefUntil)rate*=.15;
   if(this.clenching)rate*=.20;
   if(this.wave==='active')rate+=this.clenching?(moving?b.movingBracedWaveRate:b.bracedWaveRate):b.waveRate;
   this.urge=clamp(this.urge+rate*dt,0,100);
   // Random shocks always have a warning; they never overlap a wave.
   if(this.time>=this.nextEvent&&this.wave==='calm'&&!this.eventWarning){
     const events=['sneeze','rumble','relief','doubt'];this.eventWarning=events[Math.floor(this.random()*events.length)];
     this.eventAt=this.time+2.1;this.nextEvent=this.time+32+this.random()*13;this.emit('event-warning',{event:this.eventWarning});
   }
   if(this.eventWarning&&this.time>=this.eventAt&&this.wave==='calm'){
     const event=this.eventWarning;this.eventWarning=null;
     if(event==='relief'){this.urge=Math.max(0,this.urge-b.eventRelief);this.reliefUntil=this.time+4;}
     else this.urge=Math.min(100,this.urge+(this.clenching?event==='sneeze'?1.2:.7:event==='sneeze'?5:3));
     this.emit('event',{event});
   }
   if(this.urge>=100){this.status='lost';this.emit('lost');return;}
   if(this.seating>0){this.seating+=dt;if(this.seating>=2.1){this.status='won';this.emit('won');}}
 }
 sit(){if(this.status==='playing'&&!this.seating){this.seating=.001;this.emit('seating');}}
 result(){
   // A bounded score: 50 points for success, 30 for control, 20 for time.
   const success=this.status==='won';
   const control=((100-this.urge)*.65+this.stamina*.35)/100;
   const efficiency=clamp(1-this.time/210,0,1);
   return{success,time:this.time,urge:this.urge,stamina:this.stamina,waves:this.wavesSurvived,score:success?Math.round(50+30*control+20*efficiency):0};
 }
}
