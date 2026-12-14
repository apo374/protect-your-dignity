// Small, dependency-free WebGL renderer. All geometry and sign artwork are local.
const VERTEX = `
attribute vec3 aPosition; attribute vec3 aNormal; attribute vec3 aColor;
attribute vec2 aUV; attribute float aKind; attribute float aGlow;
uniform mat4 uProjection; uniform mat4 uView; uniform mat4 uModel;
varying vec3 vWorld; varying vec3 vNormal; varying vec3 vColor;
varying vec2 vUV; varying float vKind; varying float vGlow;
void main(){vec4 p=uModel*vec4(aPosition,1.);vWorld=p.xyz;vNormal=mat3(uModel)*aNormal;
vColor=aColor;vUV=aUV;vKind=aKind;vGlow=aGlow;gl_Position=uProjection*uView*p;}`;
const FRAGMENT = `
precision mediump float;
varying vec3 vWorld; varying vec3 vNormal; varying vec3 vColor;
varying vec2 vUV; varying float vKind; varying float vGlow;
uniform sampler2D uAtlas; uniform vec3 uEye; uniform float uTime;
uniform float uTension;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
 vec3 base=vColor;
 if(vKind>1.5&&vKind<2.5)base*=texture2D(uAtlas,vUV).rgb;
 if(vKind>.5&&vKind<1.5){
   vec2 tile=abs(fract(vWorld.xz/1.5)-.5);
   float grout=step(.489,max(tile.x,tile.y));
   base*=mix(.94+hash(floor(vWorld.xz*65.))*.08,.40,grout);
   float check=mod(floor(vWorld.x/1.5)+floor(vWorld.z/1.5),2.);
   base*=1.-check*.065;
 }
 if(vKind>2.5){vec2 t=abs(fract(vWorld.xz/1.5)-.5);base*=1.-step(.48,max(t.x,t.y))*.36;}
 vec3 n=normalize(vNormal);
 float diffuse=max(dot(n,normalize(vec3(-.35,.82,.45))),0.);
 float ceilingLight=.5+.5*cos(vWorld.z*.43)*cos(vWorld.x*.27);
 vec3 light=vec3(.23,.30,.27)+diffuse*vec3(.46,.43,.33)+ceilingLight*vec3(.12,.13,.10);
 // Warm pools of light and a cold, green emergency glow.
 float pool=1./(1.+.035*dot(vWorld.xz-vec2(0.,19.),vWorld.xz-vec2(0.,19.)));
 light+=pool*vec3(.17,.12,.055);
 base*=mix(light,vec3(1.0),vGlow);
 float distanceToEye=length(vWorld-uEye);
 float fog=1.-exp(-distanceToEye*distanceToEye*.00068);
 vec3 color=mix(base,vec3(.046,.080,.069),clamp(fog,0.,.94));
 color=pow(max(color,vec3(0.)),vec3(.91));
 color=mix(color,color*vec3(1.03,.94,.90),uTension*.13);
 gl_FragColor=vec4(color,1.);
}`;

export const identity = () => new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
export function modelMatrix(x=0,y=0,z=0,angle=0){
 const c=Math.cos(angle),s=Math.sin(angle);
 return new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,x,y,z,1]);
}
export function rgb(hex){return [(hex>>16&255)/255,(hex>>8&255)/255,(hex&255)/255];}

export class Geometry {
 constructor(){this.data=[];}
 vertex(p,n,c,uv=[0,0],kind=0,glow=0){this.data.push(...p,...n,...c,...uv,kind,glow);}
 quad(a,b,c,d,n,color,kind=0,glow=0,uv=[0,0,1,1]){
   if(typeof color==='number')color=rgb(color);
   const [u0,v0,u1,v1]=uv;
   this.vertex(a,n,color,[u0,v0],kind,glow);this.vertex(b,n,color,[u1,v0],kind,glow);this.vertex(c,n,color,[u1,v1],kind,glow);
   this.vertex(a,n,color,[u0,v0],kind,glow);this.vertex(c,n,color,[u1,v1],kind,glow);this.vertex(d,n,color,[u0,v1],kind,glow);
 }
 box(x,y,z,w,h,d,color,kind=0,glow=0){
   const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,f=z+d/2,k=z-d/2;
   this.quad([l,b,f],[r,b,f],[r,t,f],[l,t,f],[0,0,1],color,kind,glow);
   this.quad([r,b,k],[l,b,k],[l,t,k],[r,t,k],[0,0,-1],color,kind,glow);
   this.quad([r,b,f],[r,b,k],[r,t,k],[r,t,f],[1,0,0],color,kind,glow);
   this.quad([l,b,k],[l,b,f],[l,t,f],[l,t,k],[-1,0,0],color,kind,glow);
   this.quad([l,t,f],[r,t,f],[r,t,k],[l,t,k],[0,1,0],color,kind,glow);
   this.quad([l,b,k],[r,b,k],[r,b,f],[l,b,f],[0,-1,0],color,kind,glow);
 }
 cylinder(x,y,z,r,h,color,sides=10,topR=r){
   const c=typeof color==='number'?rgb(color):color;
   for(let i=0;i<sides;i++){
     const a=i/sides*Math.PI*2,b=(i+1)/sides*Math.PI*2;
     const p=[x+Math.sin(a)*r,y-h/2,z+Math.cos(a)*r],q=[x+Math.sin(b)*r,y-h/2,z+Math.cos(b)*r];
     const s=[x+Math.sin(a)*topR,y+h/2,z+Math.cos(a)*topR],t=[x+Math.sin(b)*topR,y+h/2,z+Math.cos(b)*topR];
     const n=[Math.sin((a+b)/2),.05,Math.cos((a+b)/2)];
     this.quad(p,q,t,s,n,c);
     this.vertex([x,y+h/2,z],[0,1,0],c);this.vertex(s,[0,1,0],c);this.vertex(t,[0,1,0],c);
   }
 }
 sign(x,y,z,w,h,yaw,uv,glow=.75){
   const c=Math.cos(yaw),s=Math.sin(yaw);
   const point=(px,py)=>[x+px*c,y+py,z-px*s];
   this.quad(point(-w/2,-h/2),point(w/2,-h/2),point(w/2,h/2),point(-w/2,h/2),[s,0,c],0xffffff,2,glow,uv);
 }
}

export class SignAtlas {
 constructor(){
   this.canvas=document.createElement('canvas');this.canvas.width=2048;this.canvas.height=2048;
   this.ctx=this.canvas.getContext('2d');this.count=0;this.cache=new Map();
   this.ctx.fillStyle='#15231d';this.ctx.fillRect(0,0,2048,2048);
 }
 add(title,subtitle='',style='green'){
   const key=[title,subtitle,style].join('|');if(this.cache.has(key))return this.cache.get(key);
   if(this.count>=64)throw new Error('Sign atlas is full');
   const x=(this.count%4)*512,y=Math.floor(this.count/4)*128;this.count++;
   const c=this.ctx;
   const palettes={green:['#17372d','#deedcb'],cream:['#d1c5a8','#263d32'],dark:['#17201c','#c7bda4'],red:['#442b24','#e7ba9e'],gold:['#26281e','#d6bd83']};
   const [bg,fg]=palettes[style]||palettes.green;
   c.fillStyle=bg;c.fillRect(x,y,512,128);c.fillStyle=fg;
   c.fillRect(x+13,y+15,3,98);c.textAlign='center';c.textBaseline='middle';
   c.font=`500 ${title.length>17?27:34}px "Hiragino Kaku Gothic ProN",sans-serif`;
   c.fillText(title,x+265,y+(subtitle?48:64),464);
   if(subtitle){c.globalAlpha=.72;c.font='17px monospace';c.fillText(subtitle,x+265,y+94,465);c.globalAlpha=1;}
   const uv=[x/2048,1-(y+128)/2048,(x+512)/2048,1-y/2048];this.cache.set(key,uv);return uv;
 }
}

export class Renderer {
 constructor(canvas){
   this.canvas=canvas;
   this.gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'high-performance',depth:true,preserveDrawingBuffer:false});
   if(!this.gl)throw new Error('WebGLに対応したブラウザで開いてください。ブラウザのハードウェアアクセラレーションもご確認ください。');
   const gl=this.gl;
   const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;};
   this.program=gl.createProgram();gl.attachShader(this.program,shader(gl.VERTEX_SHADER,VERTEX));gl.attachShader(this.program,shader(gl.FRAGMENT_SHADER,FRAGMENT));gl.linkProgram(this.program);
   if(!gl.getProgramParameter(this.program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(this.program));
   gl.useProgram(this.program);
   this.attrs=['aPosition','aNormal','aColor','aUV','aKind','aGlow'].map(n=>gl.getAttribLocation(this.program,n));
   this.uniforms={};for(const n of ['uProjection','uView','uModel','uAtlas','uEye','uTime','uTension'])this.uniforms[n]=gl.getUniformLocation(this.program,n);
   gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(.04,.07,.06,1);
   this.projection=identity();this.view=identity();this.eye=[0,1.65,28];this.quality='auto';this.ratio=1.35;
   this.width=0;this.height=0;this.drawCalls=0;this.triangles=0;
 }
 upload(geometry){const gl=this.gl;const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(geometry.data),gl.STATIC_DRAW);return{buffer,count:geometry.data.length/13,model:identity()};}
 setAtlas(atlas){
   const gl=this.gl;this.texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.texture);
   gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,atlas.canvas);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 }
 resize(){
   const w=this.canvas.clientWidth,h=this.canvas.clientHeight;
   const cap=this.quality==='low'?1:this.quality==='high'?1.8:this.ratio;
   const dpr=Math.min(devicePixelRatio||1,cap),pw=Math.round(w*dpr),ph=Math.round(h*dpr);
   if(pw===this.width&&ph===this.height)return;
   this.canvas.width=pw;this.canvas.height=ph;this.width=pw;this.height=ph;this.gl.viewport(0,0,pw,ph);
   const f=1/Math.tan(72*Math.PI/360),aspect=w/h,near=.07,far=95;
   this.projection=new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]);
 }
 camera(x,y,z,yaw,pitch){
   const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
   const r=[cy,0,sy],u=[-sy*sp,cp,cy*sp],f=[sy*cp,sp,-cy*cp];
   const dot=(a)=>a[0]*x+a[1]*y+a[2]*z;
   this.view=new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-dot(r),-dot(u),dot(f),1]);this.eye=[x,y,z];
 }
 render(meshes,time,tension=0){
   this.resize();const gl=this.gl;gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(this.program);
   const u=this.uniforms;gl.uniformMatrix4fv(u.uProjection,false,this.projection);gl.uniformMatrix4fv(u.uView,false,this.view);
   gl.uniform3fv(u.uEye,this.eye);gl.uniform1f(u.uTime,time);gl.uniform1f(u.uTension,tension);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.texture);gl.uniform1i(u.uAtlas,0);
   this.drawCalls=0;this.triangles=0;
   for(const mesh of meshes){
     gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffer);const sizes=[3,3,3,2,1,1];let offset=0;
     this.attrs.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,sizes[i],gl.FLOAT,false,52,offset*4);offset+=sizes[i];});
     gl.uniformMatrix4fv(u.uModel,false,mesh.model);gl.drawArrays(gl.TRIANGLES,0,mesh.count);this.drawCalls++;this.triangles+=mesh.count/3;
   }
 }
}
