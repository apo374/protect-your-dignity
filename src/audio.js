// Original sounds synthesized with Web Audio: no recordings or external assets.
export class Sound {
 constructor(){this.ctx=null;this.volume=.55;this.muted=false;this.running=false;this.lastStep=0;this.lastHeart=0;this.lastBreath=0;this.lastGurgle=0;this.lastPad=0;this.musicTimers=[];}
 async unlock(){
   if(!this.ctx){
     const Context=window.AudioContext||window.webkitAudioContext;if(!Context)return;
     this.ctx=new Context();this.master=this.ctx.createGain();this.master.connect(this.ctx.destination);
     this.master.gain.value=this.muted?0:this.volume;
     const n=this.ctx.sampleRate*2;this.noiseBuffer=this.ctx.createBuffer(1,n,this.ctx.sampleRate);
     const data=this.noiseBuffer.getChannelData(0);let last=0;
     for(let i=0;i<n;i++){last=(last+Math.random()*2-1)*.49;data[i]=last;}
   }
   try{await this.ctx.resume();}catch{ /* Silent play remains possible on restricted browsers. */ }
 }
 set(volume,muted){this.volume=volume;this.muted=muted;if(this.ctx)this.master.gain.setTargetAtTime(muted?0:volume,this.ctx.currentTime,.05);}
 tone(freq,duration=.2,gain=.1,type='sine',endFreq=freq,delay=0){
   if(!this.ctx||this.ctx.state!=='running')return;
   const c=this.ctx,t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(8,endFreq),t+duration);
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+Math.min(.035,duration*.15));g.gain.exponentialRampToValueAtTime(.0001,t+duration);
   o.connect(g);g.connect(this.master);o.start(t);o.stop(t+duration+.03);
 }
 noise(duration=.2,gain=.1,frequency=450,type='lowpass',delay=0){
   if(!this.ctx||this.ctx.state!=='running')return;
   const c=this.ctx,t=c.currentTime+delay,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this.noiseBuffer;f.type=type;f.frequency.value=frequency;f.Q.value=type==='bandpass'?1.8:.6;
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
   s.connect(f);f.connect(g);g.connect(this.master);s.start(t,Math.random()*.6,duration);s.stop(t+duration+.02);
 }
 gurgle(strong=false){for(let i=0;i<4;i++)this.tone(65+Math.random()*40,.38,strong?.15:.08,'sine',24+Math.random()*20,i*.14);this.noise(.8,strong?.14:.07,180,'bandpass');}
 footstep(run=false){this.noise(.13,run?.16:.10,550);this.tone(run?82:68,.10,.055,'sine',35);}
 door(){this.noise(.25,.13,1700);this.tone(165,.48,.06,'triangle',77);this.tone(420,.06,.08,'sine',200,.45);}
 sneeze(){this.noise(.4,.22,2500,'bandpass');this.noise(.19,.12,900,'lowpass',.22);}
 bump(){this.tone(62,.17,.10,'sine',28);this.noise(.12,.07,230);}
 update(sim,moving,dt){
   if(!this.running||!this.ctx||this.ctx.state!=='running')return;
   const t=sim.time;
   if(moving&&t-this.lastStep>(sim.running?.27:.47)){this.lastStep=t;this.footstep(sim.running);}
   if(sim.urge>65&&t-this.lastHeart>(sim.urge>90?.43:.72)){
     this.lastHeart=t;this.tone(53,.12,.13,'sine',33);this.tone(48,.14,.09,'sine',28,.15);
   }
   if(sim.urge>48&&t-this.lastBreath>(sim.urge>85?1.3:2.3)){
     this.lastBreath=t;this.noise(.8,.025+(sim.urge-48)*.0011,850,'bandpass');
   }
   if(sim.urge>30&&t-this.lastGurgle>16){this.lastGurgle=t;this.gurgle();}
   if(t-this.lastPad>3.5){
     this.lastPad=t;this.noise(3,.024,420,'lowpass');this.tone(55,4,.018,'sine',55);this.tone(82.4,3.8,.012,'triangle',82.4);
     if(sim.urge>55)this.tone(58.27,3.5,.018,'sine',58.27);
     // Hollow fragments of the mall's after-hours music.
     this.tone([220,261.63,293.66,196][Math.floor(t/3.5)%4],2,.009,'sine');
   }
 }
 reset(){this.lastStep=0;this.lastHeart=0;this.lastBreath=0;this.lastGurgle=0;this.lastPad=-4;this.running=true;this.stopMusic();}
 stopMusic(){for(const t of this.musicTimers)clearTimeout(t);this.musicTimers=[];}
 finish(won){
   this.running=false;this.stopMusic();
   const chords=won?[[261.63,329.63,392],[196,293.66,392],[220,329.63,440],[174.61,261.63,349.23],[261.63,329.63,392,523.25]]:[[220,261.63,329.63],[196,246.94,293.66],[164.81,220,261.63],[146.83,174.61,220]];
   chords.forEach((notes,i)=>{
     const timer=setTimeout(()=>{notes.forEach((f,j)=>{this.tone(f,won?3.8:3,.052,won?'triangle':'sine',f,j*.065);this.tone(f/2,3,.027,'sine');});},i*(won?1300:1600));this.musicTimers.push(timer);
   });
 }
 async pause(){this.running=false;if(this.ctx?.state==='running')try{await this.ctx.suspend();}catch{}}
 async resume(){await this.unlock();this.running=true;}
}
