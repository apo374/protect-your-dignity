import {STAGES} from './map.js';
const $=id=>document.getElementById(id);
const defaults={volume:.55,muted:false,sensitivity:1,motion:true,vibration:true,quality:'auto'};
export function loadSettings(){
 let value={};try{value=JSON.parse(localStorage.getItem('dignity.settings.v1')||'{}')||{};}catch{}
 const settings={...defaults};
 for(const key of ['muted','motion','vibration'])if(typeof value[key]==='boolean')settings[key]=value[key];
 for(const [key,min,max]of [['volume',0,1],['sensitivity',.4,2]])if(Number.isFinite(value[key]))settings[key]=Math.max(min,Math.min(max,value[key]));
 if(['auto','low','high'].includes(value.quality))settings.quality=value.quality;
 if(!('motion'in value)&&matchMedia('(prefers-reduced-motion: reduce)').matches)settings.motion=false;
 return settings;
}
export function saveSettings(settings){try{localStorage.setItem('dignity.settings.v1',JSON.stringify(settings));}catch{}}
export const formatTime=t=>`${String(Math.floor(t/60)).padStart(2,'0')}:${String(Math.floor(t%60)).padStart(2,'0')}`;
const recordKey=id=>id==='easy'?'dignity.record.v1':id==='hard'?'dignity.record.hard.v2':`dignity.record.${id}.v1`;
function loadRecord(id='easy'){
 try{const r=JSON.parse(localStorage.getItem(recordKey(id))||'null');if(r&&Number.isFinite(r.time)&&Number.isFinite(r.score)&&r.time>=0&&r.score>=0&&r.score<=100)return r;}catch{}
 return null;
}

export class UI {
 constructor(settings,onSetting){
   this.settings=settings;this.onSetting=onSetting;this.panelOpen=false;this.subtitleUntil=0;this.lastLines=new Map();this.stage=STAGES[0];this.record=loadRecord();this.recordStage=this.stage;
   this.els={};for(const id of ['urge-value','urge-bar','stamina-bar','stamina-value','location','timer','wave-warning','wave-label','wave-detail','wave-countdown','target-label','interact','interact-text','subtitle','objective','clench'])this.els[id]=$(id);
   document.querySelectorAll('[data-panel]').forEach(b=>b.addEventListener('click',()=>this.openPanel(b.dataset.panel)));
   $('close-panel').addEventListener('click',()=>this.closePanel());
   $('panel-overlay').addEventListener('click',e=>{if(e.target===$('panel-overlay'))this.closePanel();});
   document.addEventListener('keydown',e=>{
     if(!this.panelOpen)return;
     if(e.key==='Escape'){e.preventDefault();this.closePanel();}
     if(e.key==='Tab'){
       const focusables=[...$('panel').querySelectorAll('button,input,select')].filter(e=>!e.disabled);
       const first=focusables[0],last=focusables.at(-1);
       if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}
       else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
     }
   });
 }
 screen(name){
   for(const [id,key]of [['title-screen','title'],['stage-screen','stages'],['hud','play'],['result-screen','result']])$(id).classList.toggle('hidden',name!==key);
 }
 showStages(){
   for(const stage of STAGES){const record=loadRecord(stage.id);$(`stage-best-${stage.id}`).textContent=record?`BEST ${record.score}% / ${formatTime(record.time)}`:'生還記録なし';}
   this.screen('stages');$('stage-easy').focus();
 }
 setStage(stage){this.stage=stage;this.recordStage=stage;this.record=loadRecord(stage.id);$('stage-indicator').textContent=`${stage.level} · 1F`;
 }
 say(text,time,force=false,duration=4){
   if(!force&&time-(this.lastLines.get(text)??-100)<24)return false;
   if(!force&&time<this.subtitleUntil-1.2)return false;
   this.lastLines.set(text,time);this.subtitleUntil=time+duration;this.els.subtitle.textContent=`「${text}」`;this.els.subtitle.classList.add('visible');return true;
 }
 reset(){this.subtitleUntil=0;this.lastLines.clear();this.els.subtitle.classList.remove('visible');this.els.objective.style.opacity='1';this.els['target-label'].textContent='';document.body.classList.remove('critical','wave-active');}
 update(sim,location,target){
   const e=this.els,urge=Math.floor(sim.urge);e['urge-value'].innerHTML=`${urge}<span>%</span>`;e['urge-bar'].style.width=`${sim.urge}%`;
   const color=urge>=85?'#f5826b':urge>=65?'#eac783':'#d4ee99';e['urge-bar'].style.background=color;e['urge-value'].style.color=color;
   e['stamina-bar'].style.width=`${sim.stamina}%`;e['stamina-value'].textContent=`${Math.ceil(sim.stamina)}%`;
   e['stamina-bar'].style.background=sim.exhausted?'#e3aa8e':'#b6d4c4';e.clench.classList.toggle('exhausted',sim.exhausted);
   e.location.textContent=location;e.timer.textContent=formatTime(sim.time);
   const wave=sim.wave!=='calm';e['wave-warning'].classList.toggle('hidden',!wave);document.body.classList.toggle('wave-active',sim.wave==='active');
   if(wave){e['wave-label'].textContent=sim.wave==='warning'?'便意の波、接近。':'耐えろ。今が、正念場。';e['wave-countdown'].textContent=Math.max(0,sim.waveRemaining).toFixed(1);e['wave-detail'].textContent=sim.clenching?'穴をしめている / 耐久力に注意':sim.difficulty==='hard'&&sim.wave==='warning'?'予兆中は力を抜く。波が来たら静止して穴をしめる':'立ち止まって「穴をしめる」を長押し';}
   e.objective.style.opacity=wave||sim.time>10?'0':'1';
   e.interact.disabled=!target||sim.seating>0;e.interact.classList.toggle('available',!!target);
   e['interact-text'].textContent=target?.action||'調べる';e['target-label'].textContent=sim.seating?'着席中……':target?.label||'';
   if(sim.time>this.subtitleUntil)e.subtitle.classList.remove('visible');
   document.body.classList.toggle('critical',urge>=90);
 }
 openPanel(type){
   this.previousFocus=document.activeElement;this.panelOpen=true;this.panelType=type;
   const title=$('panel-title'),body=$('panel-body');
   if(type==='how'){
     $('panel-kicker').textContent='FIELD MANUAL';title.textContent='生き抜くために。';
     body.innerHTML=`<div class="manual-row"><b>移動</b><span>スマホは左のスティックで移動。PCはWASDキー。スワイプ、マウスのドラッグ、または矢印キーで見回す。</span></div><div class="manual-row"><b>走る</b><span>「走る」またはShiftを長押し。ただし、便意も急上昇する。</span></div><div class="manual-row"><b>穴をしめる</b><span>「穴をしめる」またはSpaceを長押し。耐久力が尽きたら指を離し、回復を待つ。</span></div><div class="manual-row"><b>調べる</b><span>照準を案内板や扉に向け、近くで「調べる」またはE。個室に入り、便座で「座る」と生還。</span></div><p><strong>腹が鳴ったら、波が来る。</strong><br>予兆は約2〜3秒。波が来たら立ち止まって穴をしめる。HARDは予兆中に耐久力を回復し、波が始まってから耐えるのが基本。</p><p class="panel-note">イヤホン推奨。排泄物の直接的な描写はありません。<br>PC：WASD 移動 / ドラッグ・矢印 視点 / Shift 走る / Space 穴をしめる / E 調べる / Esc 一時停止</p>`;
   }else if(type==='settings'){
     $('panel-kicker').textContent='PERSONAL CONFIGURATION';title.textContent='備えを、整える。';const s=this.settings;
     body.innerHTML=`<div class="setting"><label for="volume">音量 <output id="volume-out">${Math.round(s.volume*100)}%</output></label><input id="volume" type="range" min="0" max="100" step="1" value="${Math.round(s.volume*100)}"></div><div class="setting"><label>ミュート<input id="muted" type="checkbox" ${s.muted?'checked':''}></label></div><div class="setting"><label for="sensitivity">視点の感度 <output id="sensitivity-out">${s.sensitivity.toFixed(1)}</output></label><input id="sensitivity" type="range" min="0.4" max="2" step="0.1" value="${s.sensitivity}"></div><div class="setting"><label>画面の揺れ・歪み<input id="motion" type="checkbox" ${s.motion?'checked':''}></label></div><div class="setting"><label>振動（対応端末）<input id="vibration" type="checkbox" ${s.vibration?'checked':''}></label></div><div class="setting"><label>描画品質<select id="quality"><option value="auto">自動</option><option value="low">軽量</option><option value="high">高精細</option></select></label></div><p class="panel-note">音はスタート操作で有効になります。振動の利用可否は端末とブラウザにより異なります。</p>`;
     $('quality').value=s.quality;
     for(const key of ['volume','muted','sensitivity','motion','vibration','quality'])$(key).addEventListener('input',()=>{
       s[key]=['muted','motion','vibration'].includes(key)?$(key).checked:key==='quality'?$(key).value:Number($(key).value)/(key==='volume'?100:1);
       if(key==='volume')$('volume-out').textContent=`${Math.round(s.volume*100)}%`;
       if(key==='sensitivity')$('sensitivity-out').textContent=s.sensitivity.toFixed(1);
       saveSettings(s);this.onSetting(s);
     });
   }else if(type==='records'){
     $('panel-kicker').textContent='SURVIVOR ARCHIVE';title.textContent='守り抜いた証。';
     const r=loadRecord(this.recordStage.id);
     body.innerHTML=`<div class="record-tabs">${STAGES.map(s=>`<button id="record-stage-${s.id}" class="${s.id===this.recordStage.id?'selected':''}">${s.level}</button>`).join('')}</div><p>${this.recordStage.name}</p>`+(r?`<div class="manual-row"><b>保護率</b><strong>${r.score}%</strong></div><div class="manual-row"><b>所要時間</b><strong>${formatTime(r.time)}</strong></div><div class="manual-row"><b>便意</b><strong>${Math.round(r.urge)}%</strong></div><div class="manual-row"><b>耐久力</b><strong>${Math.round(r.stamina)}%</strong></div><p class="panel-note">ステージごとの最高記録。同率なら所要時間が短い記録を保存します。</p>`:`<p>生還記録は、まだありません。</p><p class="panel-note">その一歩が、人間としての歴史になる。<br>初めての生還をお待ちしています。</p>`);
     for(const stage of STAGES)$(`record-stage-${stage.id}`).onclick=()=>{this.recordStage=stage;this.openPanel('records');};
   }else{
     $('panel-kicker').textContent='BREATHING ROOM';title.textContent='いったん、深呼吸。';
     body.innerHTML='<p>時間と便意は止まっています。<br>準備ができたら、戦いに戻りましょう。</p><button class="primary" id="resume-game"><span>ゲームに戻る</span><span>↗</span></button><button class="text-button" id="pause-settings">設定</button><button class="text-button" id="quit-game">タイトルに戻る</button>';
     $('resume-game').onclick=()=>this.closePanel();$('pause-settings').onclick=()=>this.openPanel('settings');$('quit-game').onclick=()=>{this.onQuit?.();this.closePanel(false);};
   }
   $('panel-overlay').classList.remove('hidden');$('close-panel').focus();
 }
 closePanel(resume=true){if(!this.panelOpen)return;this.panelOpen=false;$('panel-overlay').classList.add('hidden');this.previousFocus?.focus?.();if(resume)this.onClosePanel?.();}
 showResult(result,distance){
   this.screen('result');const won=result.success;
   $('result-screen').classList.toggle('failed',!won);$('result-eyebrow').textContent=`${this.stage.level} / ${won?'DIGNITY PRESERVED':'DIGNITY LOST'}`;$('result-icon').textContent=won?'✧':'†';$('result-title').textContent=won?'生還。':'終焉。';
   $('result-message').textContent=won?'あなたは、人間としての尊厳を守り抜いた。':'あなたは尊厳を失いました。';
   $('result-distance').textContent=won?'世界は、こんなにも美しかった。':distance===null?'希望は、まだこのモールのどこかにあった。':distance<=1?'あと、一歩だった。':`あと、${distance}メートルだった。`;
   $('result-stats').innerHTML=[['クリアタイム',formatTime(result.time)],['到達時の便意',`${Math.round(result.urge)}%`],['残存肛門耐久力',`${Math.round(result.stamina)}%`],['耐え抜いた便意の波',`${result.waves} 回`],['尊厳保護率',`${result.score}%`]].map(([k,v],i)=>`<div><span>${!won&&i===0?'生存時間':!won&&i===1?'限界時の便意':k}</span><strong>${v}</strong></div>`).join('');
   let best=false;
   if(won&&(!this.record||result.score>this.record.score||(result.score===this.record.score&&result.time<this.record.time))){
     this.record={...result,stage:this.stage.id};best=true;try{localStorage.setItem(recordKey(this.stage.id),JSON.stringify(this.record));}catch{}
   }
   $('new-record').classList.toggle('hidden',!best);$('retry').focus();
 }
}
