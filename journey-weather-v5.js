"use strict";
const stage=document.getElementById("stage"), clouds=document.getElementById("clouds"), mist=document.getElementById("mist");
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
let elapsed=0,last=0,paused=reduced,storm=true,fog=true,light=!reduced,footer=true,flashStart=-99,nextFlash=2.6,flashX=.57,lighting=0,gl,program,uniforms;
const vert=`attribute vec2 xy;void main(){gl_Position=vec4(xy,0.,1.);}`;
const frag=`precision mediump float;
uniform vec2 resolution; uniform float time; uniform float brightness; uniform float originX;
float hash(vec2 p){p=fract(p*vec2(.1031,.11369));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
float noise(vec2 p){vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.52; mat2 m=mat2(.80,-.60,.60,.80);for(int i=0;i<5;i++){s+=noise(p)*a;p=m*p*2.03+vec2(11.,7.);a*=.51;}return s;}
void main(){
 vec2 st=gl_FragCoord.xy/resolution;float aspect=resolution.x/resolution.y;
 vec2 p=vec2((st.x-.5)*aspect,st.y-.48);
 float tm=time*.055;
 vec2 flow=vec2(fbm(p*1.35+vec2(tm*.36,tm*.11)),fbm(p*1.35+vec2(7.-tm*.2,4.)));
 float rear=fbm(p*2.8+flow*1.5+vec2(-tm*.62,0.));
 float front=fbm(p*4.6+flow*2.2+vec2(-tm*.88,tm*.06));
 float wisps=fbm(p*8.1+vec2(-tm*1.2,tm*.15)+flow);
 float density=smoothstep(.27,.77,rear*.55+front*.45+(.48-st.y)*.15);
 float ridges=smoothstep(.26,.81,rear*.72+wisps*.28);
 float soft=smoothstep(.15,.85,front);
 vec3 base=mix(vec3(.037,.064,.105),vec3(.145,.183,.248),ridges);
 vec3 c=mix(base,vec3(.34,.39,.47),density*soft*.72);
 c*=.72+.38*(1.-st.y);
 float plume=exp(-pow((st.x-originX)*2.65,2.)-pow((st.y-.55)*2.8,2.));
 float lit=brightness*plume*(.14+(.85*density+.25*wisps));
 c+=vec3(.53,.66,.86)*lit;
 gl_FragColor=vec4(c,1.);
}`;
function makeShader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
try{gl=clouds.getContext("webgl",{alpha:false,antialias:false,preserveDrawingBuffer:false});
 if(!gl)throw Error("WebGL unavailable");program=gl.createProgram();gl.attachShader(program,makeShader(gl.VERTEX_SHADER,vert));gl.attachShader(program,makeShader(gl.FRAGMENT_SHADER,frag));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const loc=gl.getAttribLocation(program,"xy");gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);uniforms=Object.fromEntries(["resolution","time","brightness","originX"].map(k=>[k,gl.getUniformLocation(program,k)]));
}catch(e){gl=null;clouds.style.display="none";document.getElementById("status").textContent="Cloud image fallback · preview only";}
const ctx=mist.getContext("2d"),sprite=document.createElement("canvas");sprite.width=sprite.height=160;
const sp=sprite.getContext("2d");sp.clearRect(0,0,160,160);
// Soft, irregular overlapping wisps rather than discrete opaque circles.
for(let i=0;i<23;i++){const a=i*2.39996,r=(i%7)*4.2,x=80+Math.cos(a)*r,y=80+Math.sin(a)*r,sz=28+(i%6)*4;const g=sp.createRadialGradient(x,y,1,x,y,sz);g.addColorStop(0,"rgba(182,198,219,.10)");g.addColorStop(.4,"rgba(147,170,197,.052)");g.addColorStop(1,"rgba(110,139,171,0)");sp.fillStyle=g;sp.fillRect(x-sz,y-sz,sz*2,sz*2);}
let particles=[];
function seedFog(){particles=Array.from({length:34},(_,i)=>({offset:i*.97,life:15+Math.random()*12,x:Math.random()*1.25-.15,vel:.010+Math.random()*.018,size:.15+Math.random()*.24,tilt:Math.random()*Math.PI,amp:.035+Math.random()*.06}));}
seedFog();
function resize(){const rect=clouds.parentElement.getBoundingClientRect(),w=Math.max(1,rect.width),h=Math.max(1,rect.height),scale=Math.min(1,1100/w,800/h);clouds.width=Math.round(w*scale);clouds.height=Math.round(h*scale);mist.width=Math.round(w);mist.height=Math.round(h);if(gl)gl.viewport(0,0,clouds.width,clouds.height);}
new ResizeObserver(resize).observe(stage);resize();
function drawFog(t){const w=mist.width,h=mist.height;ctx.clearRect(0,0,w,h);if(!fog)return;
 for(const p of particles){let phase=((t+p.offset)%p.life)/p.life;const alpha=Math.sin(phase*Math.PI)*(.28+p.amp*1.4);let x=((p.x+t*p.vel+1.8)%1.45-.2)*w;let y=h*(.96-phase*.24)+Math.sin(t*.22+p.offset)*h*.024;let size=Math.min(w,1200)*p.size*(.76+phase*.7);ctx.save();ctx.translate(x,y);ctx.rotate(p.tilt+t*.026);ctx.globalAlpha=alpha;ctx.drawImage(sprite,-size*.8,-size*.38,size*1.6,size*.76);ctx.restore();}
}
function trigger(){if(!light||reduced)return;flashStart=elapsed;flashX=.24+Math.random()*.52;stage.style.setProperty("--light-x",(flashX*100)+"%");nextFlash=elapsed+8+Math.random()*5;}
function pulse(t){if(!light)return 0;let d=t-flashStart;if(d<0||d>.85)return 0;return .69*Math.exp(-Math.pow((d-.11)/.065,2))+.40*Math.exp(-Math.pow((d-.42)/.15,2));}
const lowerCloud=document.getElementById("lower-clouds"),lowerCtx=lowerCloud.getContext("2d");let lowerT=0;
function render(ts){if(!last)last=ts;const dt=Math.min(.08,Math.max(0,(ts-last)/1000));last=ts;if(!paused){elapsed+=dt;if(light&&elapsed>=nextFlash)trigger();}lighting=paused?0:pulse(elapsed);
 stage.style.setProperty("--flash",lighting.toFixed(3));
 if(gl&&storm){gl.uniform2f(uniforms.resolution,clouds.width,clouds.height);gl.uniform1f(uniforms.time,elapsed);gl.uniform1f(uniforms.brightness,lighting);gl.uniform1f(uniforms.originX,flashX);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 if(Number(document.documentElement.style.getPropertyValue('--landing-shell'))>.01 && ts-lowerT>85){
  if(lowerCloud.width!==clouds.width||lowerCloud.height!==clouds.height){lowerCloud.width=clouds.width;lowerCloud.height=clouds.height}
  lowerCtx.clearRect(0,0,lowerCloud.width,lowerCloud.height);lowerCtx.drawImage(clouds,0,0);lowerCloud.dataset.frame=String((Number(lowerCloud.dataset.frame)||0)+1);lowerT=ts;
 }
 }
 drawFog(elapsed);requestAnimationFrame(render);}
function control(id,state){document.getElementById(id).setAttribute("aria-pressed",String(state));}
function mode(){stage.classList.toggle("no-storm",!storm);stage.classList.toggle("no-fog",!fog);stage.classList.toggle("footer-mode",footer);stage.classList.toggle("paused",paused);control("storm",storm);control("fog",fog);control("light",light);control("place",footer);control("pause",paused);document.getElementById("pause").textContent=paused?"Play":"Pause";document.getElementById("flash").disabled=!light||paused||!storm;}
document.getElementById("storm").onclick=()=>{storm=!storm;mode()};document.getElementById("fog").onclick=()=>{fog=!fog;mode()};document.getElementById("light").onclick=()=>{light=!light;if(light)nextFlash=elapsed+1.4;mode()};document.getElementById("flash").onclick=()=>{if(elapsed-flashStart>1.3)trigger()};document.getElementById("place").onclick=()=>{footer=!footer;mode()};document.getElementById("pause").onclick=()=>{paused=!paused;mode()};
if(reduced){document.getElementById("light").disabled=true;document.getElementById("flash").disabled=true;}
mode();requestAnimationFrame(render);
