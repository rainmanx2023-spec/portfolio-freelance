/* Hero fluid background, freelance site only. Minified WebGL: 3-layer FBM,
   two-stage domain warp, 12 fluted-glass stripes. Lazy start, pauses
   offscreen/hidden, DPR cap 1.5, reduced-motion static frame, no-WebGL
   fallback leaves the solid hero background. */
(function(){'use strict';
var F='precision highp float;uniform vec2 R;uniform float T;uniform vec3 C0,C1,C2,C3,C4;'
+'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}'
+'float n(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}'
+'float b4(vec2 p){float v=0.,a=.5;mat2 m=mat2(.8,.6,-.6,.8);for(int i=0;i<4;i++){v+=a*n(p);p=m*p*2.03;a*=.5;}return v;}'
+'float b5(vec2 p){float v=0.,a=.5;mat2 m=mat2(.8,.6,-.6,.8);for(int i=0;i<5;i++){v+=a*n(p);p=m*p*2.03;a*=.5;}return v;}'
+'vec3 fl(vec2 p,float g){vec2 q=vec2(b4(p+vec2(.011,.0047)*T),b4(p+vec2(5.2,1.3)+vec2(-.0073,.0091)*T));'
+'vec2 r=vec2(b4(p+2.2*q+vec2(1.7,9.2)+vec2(.0059,-.0037)*T),b4(p+2.2*q+vec2(8.3,2.8)+vec2(-.0041,-.0063)*T));'
+'float v=clamp(b5(p+2.4*r)*.62+b4(p*1.7+1.8*r+vec2(3.1,7.7)+vec2(.0031,.0023)*T)*.26+b4(p*3.4+2.6*q+vec2(9.4,.6)+vec2(-.0017,.0029)*T)*.12,0.,1.);'
+'vec3 c=mix(C0,C1,smoothstep(.08,.42,v));'
+'c=mix(c,C2,smoothstep(.38,.68,v));c=mix(c,C3,smoothstep(.64,.92,v));'
+'float w=clamp(pow(smoothstep(.47,.66,v)*smoothstep(.34,.6,r.x)*smoothstep(.38,.95,g),1.3)*1.6,0.,1.);'
+'return mix(c,C4,w*.45)+C4*w*.06;}'
+'void main(){vec2 u=gl_FragCoord.xy/R;float as=R.x/R.y;vec2 p=vec2(u.x*as,u.y)*2.1;'
+'float sx=u.x*mix(7.,12.,smoothstep(.5,1.2,as)),id=floor(sx),lx=fract(sx);'
+'float off=sin((lx-.5)*3.14159)*.055+(h(vec2(id,7.))-.5)*.012;'
+'float g=clamp(dot(u-.5,normalize(vec2(.82,.57)))*.5+.5,0.,1.);'
+'g*=.55+.45*smoothstep(.62,.12,distance(u,vec2(.7,.58)));vec3 c=fl(p+vec2(off*as,0.),g);'
+'c*=.9+.14*sin(lx*3.14159);c+=pow(abs(lx-.5)*2.,10.)*.035*smoothstep(.15,1.1,u.x*as);'
+'c*=mix(.55,1.05,g);'
+'c*=1.-mix(.68,.9,smoothstep(.5,1.2,as))*smoothstep(1.4,.12,u.x*as);'
+'c*=1.-.92*smoothstep(.6,.05,u.x*as)*smoothstep(.55,.95,u.y);'
+'c*=1.-.85*smoothstep(.62,.02,u.y);'
+'c+=(h(gl_FragCoord.xy+fract(T)*100.)-.5)*.016;'
+'gl_FragColor=vec4(c,1.);}';
var cv=document.getElementById('hero-fluid');if(!cv)return;
var hero=cv.parentElement,gl=null;
try{gl=cv.getContext('webgl',{antialias:false,alpha:false,depth:false,stencil:false})||cv.getContext('experimental-webgl');}catch(e){}
if(!gl){cv.remove();return;}
function sh(ty,s){var x=gl.createShader(ty);gl.shaderSource(x,s);gl.compileShader(x);return gl.getShaderParameter(x,gl.COMPILE_STATUS)?x:null;}
var vs=sh(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'),fs=sh(gl.FRAGMENT_SHADER,F);
if(!vs||!fs){cv.remove();return;}
var pr=gl.createProgram();gl.attachShader(pr,vs);gl.attachShader(pr,fs);gl.linkProgram(pr);
if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){cv.remove();return;}
gl.useProgram(pr);
var bf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bf);
gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
var loc=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
var uR=gl.getUniformLocation(pr,'R'),uT=gl.getUniformLocation(pr,'T');var cs=getComputedStyle(document.documentElement);function col(n,d){var s=(cs.getPropertyValue(n)||'').trim()||d;var m=s.match(/[0-9a-f]{6}/i);if(!m)return[0,0,0];var v=parseInt(m[0],16);return[((v>>16)&255)/255,((v>>8)&255)/255,(v&255)/255];}['C0','C1','C2','C3','C4'].forEach(function(n,i){var c=col('--fluid-'+['ink','deep','teal','bright','glow'][i],'#0A0F0E');gl.uniform3f(gl.getUniformLocation(pr,n),c[0],c[1],c[2]);});
var scale=1,ema=16,slow=0,run=false,raf=0,last=0,t0=0,paused=0,pstamp=0,ST=12;
function size(){var d=Math.min(devicePixelRatio||1,1.5)*scale,w=Math.round(hero.clientWidth*d),h=Math.round(hero.clientHeight*d);
if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;gl.viewport(0,0,w,h);}}
function draw(t){size();gl.uniform2f(uR,cv.width,cv.height);gl.uniform1f(uT,t);gl.drawArrays(gl.TRIANGLES,0,3);}
function frame(now){if(!run)return;raf=setTimeout(function(){requestAnimationFrame(frame);},17);
if(last){ema=ema*.92+(now-last)*.08;if(ema>42&&scale>.67){if(++slow>20){scale=Math.max(.67,scale-.17);slow=0;ema=16;}}else slow=0;}
if(now-last<33.4)return;last=now;draw((now-t0-paused)/1000);}
function start(){if(run)return;run=true;t0=performance.now()-ST*1000-paused;last=0;raf=requestAnimationFrame(frame);}
function stop(){if(!run)return;run=false;clearTimeout(raf);cancelAnimationFrame(raf);pstamp=performance.now();}
var reduced=matchMedia('(prefers-reduced-motion: reduce)'),visible=true;
var userPaused=false;
function apply(){if(reduced.matches){stop();draw(ST);}else if(userPaused){stop();}else if(visible&&!document.hidden){paused+=pstamp?performance.now()-pstamp:0;pstamp=0;start();}}
var idleT=0;
function armIdle(){clearTimeout(idleT);idleT=setTimeout(function(){stop();},8000);}
function wake(){if(reduced.matches||userPaused||!visible||document.hidden)return;if(!run){paused+=pstamp?performance.now()-pstamp:0;pstamp=0;start();}armIdle();}
addEventListener('pointermove',wake,{passive:true});
addEventListener('pointerdown',wake,{passive:true});
addEventListener('scroll',wake,{passive:true});
addEventListener('keydown',wake);
armIdle();
document.addEventListener('heropause',function(e){userPaused=!!e.detail;apply();});
new IntersectionObserver(function(e){visible=e[0].isIntersecting;if(visible)apply();else stop();},{threshold:0}).observe(hero);
document.addEventListener('visibilitychange',function(){if(document.hidden)stop();else apply();});
cv.addEventListener('webglcontextlost',function(e){e.preventDefault();stop();cv.remove();});
addEventListener('resize',function(){if(!run&&!reduced.matches)return;if(reduced.matches)draw(ST);});
if(reduced.addEventListener)reduced.addEventListener('change',apply);
function boot(){apply();}
if('requestIdleCallback'in window)requestIdleCallback(boot,{timeout:1500});else setTimeout(boot,60);
})();
