// 从原始图标读取轮廓与色块，生成带厚度的点云。三维旋转、散开和聚拢由同一个进度驱动。
const dove=(()=>{
 const canvas=$('#flock'),src=$('#sourceMark'),PI=Math.PI;
 let gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true}),pen;
 let count=0,points=[],program,uniform={},born=performance.now(),opened=0,mode='in',fade=1,begin=1;
 let hx=0,hy=0,handTime=-5000,turn=0,pitch=0,targets=[],geometry=[];
 const clamp=t=>Math.max(0,Math.min(1,t));
 const palette=[[1,.155,.105],[.77,.047,.072],[1,.99,.936],[1,.884,.76],[.20,.054,.04],[1,.56,.18],[.76,.19,.052],[1,.81,.39]];
 const vert=`
 attribute vec3 position,color,energy,flight;
 uniform vec2 size,center,angles;
 uniform vec4 state;
 uniform float density;
 uniform vec2 goals[8];
 varying vec4 light;
 void main(){
  float t=state.x;float R=state.y;float u=state.z;float exitMode=state.w;
  float h=energy.x;float a=energy.y;float ip=energy.z;
  float c=cos(angles.x),s=sin(angles.x),cp=cos(angles.y),sp=sin(angles.y);
  vec3 v=position;
  v.xy+=vec2(sin(a+t*1.4),cos(h*21.+t*1.12))*.003;
  v=vec3(c*v.x+s*v.z,v.y,-s*v.x+c*v.z);
  v=vec3(v.x,cp*v.y-sp*v.z,sp*v.y+cp*v.z);
  float q=smoothstep(0.,1.,clamp((u-h*.20)/.80,0.,1.));
  vec3 cloud=flight;float spin=q*1.45+ip*.15;
  cloud.xy=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*cloud.xy;
  v+=cloud*q;
  float perspective=4.8/(4.8-v.z);
  vec2 xy=center+v.xy*R*perspective;
  float move=smoothstep(.13,1.,q)*exitMode;
  vec2 target=goals[int(ip)];
  xy=mix(xy,target+vec2(cos(a+t*2.),sin(a+t*2.))*(h+.2)*R*.38,move);
  float twinkle=.84+.16*sin(3.*t+a*17.);
  vec3 ink=mix(color,vec3(1.,.77,.32),q*.78);
  if(h>.94)ink=mix(ink,vec3(1.,.88,.51),.65);
  float alpha=twinkle*(1.-smoothstep(.72,1.,q))*(.82+.18*h);
  gl_PointSize=max(1.,density*R*(.0098+.0069*h)*perspective*(1.-q*.26));
  gl_Position=vec4(xy.x/size.x*2.-1.,1.-xy.y/size.y*2.,0.,1.);
  light=vec4(ink,alpha);
 }`;
 const frag=`precision mediump float;
 varying vec4 light;
 void main(){
  float dist=length(gl_PointCoord-.5);
  float a=light.a*(1.-smoothstep(.28,.51,dist));
  gl_FragColor=vec4(light.rgb*a,a);
 }`;
 function initGL(){
  if(!gl)return;
  program=gl.createProgram();
  for(const [type,code] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
   const s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
   gl.attachShader(program,s)
  }
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points),gl.STATIC_DRAW);
  ['position','color','energy','flight'].forEach((name,k)=>{
   const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,48,12*k)
  });
  for(const key of ['size','center','angles','state','density','goals[0]'])uniform[key]=gl.getUniformLocation(program,key);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0)
 }
 function particle(x,y,z,k){
  const h=Math.random(),a=Math.random()*PI*2,r=.7+Math.random()*2.8;
  points.push(x,y,z,...palette[k],h,a,Math.floor(Math.random()*8),Math.cos(a)*r,Math.sin(a)*r*.74,Math.random()*3.2-1.6)
 }
 function build(){
  if(count)return;
  const N=214,c=document.createElement('canvas');c.width=c.height=N;
  let data;
  try{
   const g=c.getContext('2d');g.drawImage(src,0,0,N,N);data=g.getImageData(0,0,N,N).data
  }catch{}
  const step=gl?1:1.29;
  for(let j=0;j<N;j+=step)for(let i=0;i<N;i+=step){
   const x=2*(i+Math.random()*step)/N-1,y=2*(j+Math.random()*step)/N-1,d=x*x+y*y;
   if(d>=1)continue;
   let k=0;
   if(data){
    const m=4*(Math.floor(j)*N+Math.floor(i)),[r,g,b]=[data[m],data[m+1],data[m+2]];
    if(data[m+3]<125)continue;
    k=b>r+52?(g>95?0:1):g>180?(b>r+15?3:2):r>150?(g>110?5:6):4;
    if(b>200&&g>200&&r>170)k=r>240?2:3
   }else{
    if((x*x+Math.min(0,y+.31)**2<.37**2&&y<.49)||((x*x+(y-.88)**2)<.47))k=2;
    if((Math.abs(x)-.29)**2+(y+.29)**2<.0026)k=4;
    if(x*x+(y+.2)**2<.04)k=5;
   }
   const z=Math.sqrt(1-d)*.34+(k>1?.042:0)+(Math.random()-.5)*.06;
   particle(x,y,z,k)
  }
  for(let j=0;j<1250;j++){
   const a=j*2.39996,r=1+Math.random()*.016;
   particle(r*Math.cos(a),r*Math.sin(a),Math.random()*.025,7)
  }
  count=points.length/12;
  try{initGL()}catch(e){
   console.warn('启用软件粒子渲染',e);
   const fresh=canvas.cloneNode();canvas.replaceWith(fresh);gl=null;pen=fresh.getContext('2d')
  }
  if(!gl&&!pen)pen=canvas.getContext('2d');
  if(!opened)born=performance.now()
 }
 if(src.complete)build();else{src.addEventListener('load',build);src.addEventListener('error',build)}
 function size(){
  if(geometry[0]===W&&geometry[1]===H&&geometry[2]===D)return;
  geometry=[W,H,D];const view=pen?.canvas||canvas;
  view.width=Math.ceil(W*D);view.height=Math.ceil(H*D);
  if(gl)gl.viewport(0,0,view.width,view.height);else pen.setTransform(D,0,0,D,0,0)
 }
 function goals(){
  targets=[];
  document.querySelectorAll('.doll').forEach(el=>{
   const r=el.getBoundingClientRect();targets.push(r.x+r.width/2,r.y+r.height/2)
  })
 }
 function software(t,x,y,r,exit){
  pen.clearRect(0,0,W,H);
  const co=Math.cos(turn),si=Math.sin(turn),cp=Math.cos(pitch),sp=Math.sin(pitch);
  for(let i=0;i<points.length;i+=gl?24:12){
   const h=points[i+6],a=points[i+7],k=points[i+8],p=clamp((fade-h*.20)/.8),q=p*p*(3-2*p);
   if(q>.99)continue;
   const vx=points[i]*co+points[i+2]*si,vz=-points[i]*si+points[i+2]*co;
   const vy=points[i+1]*cp-vz*sp;
   const f=4.8/(4.8-(points[i+1]*sp+vz*cp+points[i+11]*q));
   let xx=x+(vx+points[i+9]*q)*r*f,yy=y+(vy+points[i+10]*q)*r*f;
   if(exit){xx+=(targets[k*2]-xx)*q;yy+=(targets[k*2+1]-yy)*q}
   const w=r*(.012+h*.009)*f;
   pen.fillStyle=q>.4?'#ffda6e':('rgb('+Math.round(points[i+3]*255)+','+Math.round(points[i+4]*255)+','+Math.round(points[i+5]*255)+')');
   pen.globalAlpha=(.82+.14*Math.sin(t*3+a))*(1-q*q);pen.fillRect(xx-w/2,yy-w/2,w,w)
  }
  pen.globalAlpha=1
 }
 function clear(){
  if(gl)gl.clear(gl.COLOR_BUFFER_BIT);else if(pen)pen.clearRect(0,0,W,H)
 }
 function draw(now,page){
  const exit=mode==='out'&&page==='home';
  if(page!=='intro'&&!exit){if(mode!=='off'){clear();mode='off'}return}
  if(!count)return;
  const age=Math.max(0,now-(exit?opened:born));
  fade=motion.matches?(exit?1:0):exit?begin+(1-begin)*clamp(age/1300):1-clamp(age/1840);
  if(exit&&fade>=1){clear();mode='off';document.body.classList.remove('unfolding');return}
  size();
  const t=motion.matches?0:now/1000,hand=now-handTime<520?1:0;
  turn+=((Math.sin(t*.88)*.113+hx*hand*.24)-turn)*.135;
  pitch+=((Math.sin(t*.69)*.065+hy*hand*.16)-pitch)*.135;
  const compact=W/H<=1.2,r=Math.min(W*(compact?.286:.207),H*(compact?.203:.237)),x=W*.5,y=H*(compact?.413:.464)+Math.sin(t*1.35)*r*.015;
  if(gl){
   clear();gl.uniform2f(uniform.size,W,H);gl.uniform2f(uniform.center,x,y);
   gl.uniform2f(uniform.angles,turn,pitch);gl.uniform4f(uniform.state,t,r,fade,exit?1:0);
   gl.uniform1f(uniform.density,D);gl.uniform2fv(uniform['goals[0]'],exit?targets:zero);
   gl.drawArrays(gl.POINTS,0,count)
  }else software(t,x,y,r,exit)
 }
 const zero=new Float32Array(16);
 return {draw,gather(ms){born=ms;opened=0;mode='in';fade=1;handTime=-5000},
 release(ms){opened=ms;begin=Math.min(.36,fade);mode='out';goals()},
 steer(x,y,ms){hx=x-.5;hy=y-.5;handTime=ms},
 get count(){return count},get engine(){return gl?'WebGL':'Canvas'}
 }
})();
