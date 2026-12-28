(() => {
'use strict';
const stage=document.querySelector('#stage'), canvas=document.querySelector('#sea-motion'), button=document.querySelector('#sea-toggle'), intensity=document.querySelector('#sea-strength');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let strength=Number(intensity.value)/100, enabled=!reduced, t=0, last=0, gl, program, tex, uniforms, needsDraw=true;
function setEnabled(value){enabled=value;button.setAttribute('aria-pressed',String(value));canvas.hidden=!value;needsDraw=true;}
button.onclick=()=>setEnabled(!enabled);
intensity.oninput=()=>{strength=Number(intensity.value)/100;needsDraw=true;};
setEnabled(enabled);
try {
gl=canvas.getContext('webgl',{alpha:false,antialias:false});
if(!gl)throw new Error('WebGL unavailable');
const vertex='attribute vec2 pos;void main(){gl_Position=vec4(pos,0.,1.);}';
const fragment=`precision highp float;
uniform sampler2D art; uniform vec2 size; uniform vec2 view; uniform float time; uniform float strength;
void main(){
 vec2 v=gl_FragCoord.xy/size;
 vec2 p=vec2(v.x,v.y*.30);
 float a=view.x/view.y; float ia=3360./1440.;
 vec2 fit=vec2(min(1.,a/ia),min(1.,ia/a));
 vec2 uv=vec2(.5+(p.x-.5)*fit.x,p.y*fit.y);
 float depth=clamp(1.-uv.y/.23,0.,1.);
 float shore=smoothstep(.0,.38,depth);
 float waveA=sin(uv.y*105.+uv.x*11.-time*1.20);
 float waveB=sin(uv.y*184.-uv.x*17.-time*1.53);
 float waveC=sin(uv.y*57.+uv.x*23.+time*.96);
 float amount=shore*(.38+.62*depth)*smoothstep(.0,.024,uv.y);
 float gain=mix(.65,4.5,strength);
 vec2 bend=vec2((waveA*.004+waveC*.002)*amount*gain,(waveA*.0026+waveB*.0011)*amount*gain);
 vec3 rgb=texture2D(art,clamp(uv+bend,vec2(.001),vec2(.999))).rgb;
 float shimmer=(waveA*.055+waveB*.022)*amount*gain;
 rgb*=1.+shimmer;
 // A rolling surface catches small broken highlights. No full-screen movement.
 float crest=smoothstep(.44,.94,waveA*.5+waveB*.27+waveC*.23);
 float breakup=.50+.50*sin(uv.x*89.+uv.y*16.+waveC*1.6+time*.36);
 rgb+=vec3(.048,.072,.091)*crest*breakup*amount*strength;
 gl_FragColor=vec4(rgb,1.);
}`;
function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const loc=gl.getAttribLocation(program,'pos');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
uniforms=Object.fromEntries(['art','size','view','time','strength'].map(k=>[k,gl.getUniformLocation(program,k)]));
tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
const image=new Image();image.onload=()=>{
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.uniform1i(uniforms.art,0);
 function resize(){const r=stage.getBoundingClientRect(), s=Math.min(1,1400/r.width);canvas.width=Math.max(1,Math.round(r.width*s));canvas.height=Math.max(1,Math.round(r.height*.30*s));gl.viewport(0,0,canvas.width,canvas.height);gl.uniform2f(uniforms.size,canvas.width,canvas.height);gl.uniform2f(uniforms.view,r.width,r.height);needsDraw=true;}
 new ResizeObserver(resize).observe(stage);resize();
 function frame(ts){if(!last)last=ts;const d=Math.min(.08,(ts-last)/1000);last=ts;const playing=enabled&&!stage.classList.contains('paused')&&!document.hidden&&!reduced;if(playing)t+=d;if(enabled&&(playing||needsDraw)){gl.uniform1f(uniforms.time,t);gl.uniform1f(uniforms.strength,strength);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);needsDraw=false;}requestAnimationFrame(frame);}
 canvas.dataset.ready='true';requestAnimationFrame(frame);
};image.onerror=()=>fallback();image.src='storm-sea.webp';
}catch(e){fallback();}
function fallback(){setEnabled(false);button.disabled=true;button.title='Sea movement unavailable; original artwork retained';}
})();
