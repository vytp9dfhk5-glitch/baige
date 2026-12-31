const $=s=>document.querySelector(s), repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
let W,H,D,sky=$('#sky').getContext('2d'),ctx=$('#particles').getContext('2d');
let shots=[],bursts=[],paper=[],lastLaunch=-1500,side=0,fireClock=[-1,-1];
const dots=Array.from({length:1280},()=>[Math.random()*6.283,Math.random()*2-1,Math.random(),Math.random()]);
const motion=matchMedia('(prefers-reduced-motion: reduce)');
function resize(){
 W=innerWidth;H=innerHeight;D=Math.min(devicePixelRatio,1.75);
 for(let c of [ctx,sky]){c.canvas.width=W*D;c.canvas.height=H*D;c.scale(D,D)}
 const c=sky;
 // 色纸纹理和脚下弧形舞台
 c.save();c.scale(W/1600,H/900);
 c.beginPath();c.moveTo(0,403);c.quadraticCurveTo(800,478,1600,403);c.lineTo(1600,900);c.lineTo(0,900);c.closePath();
 const g=c.createLinearGradient(0,408,0,900);g.addColorStop(0,'#ffab6652');g.addColorStop(.12,'#ff953434');g.addColorStop(.58,'#a4091b0a');g.addColorStop(1,'#60001944');c.fillStyle=g;c.fill();c.restore();
 c.fillStyle='#ffeac2';c.globalAlpha=.052;
 for(let j=0;j<32000;j++)c.fillRect(Math.random()*W,Math.random()*H,1,1);
 c.globalAlpha=1
}
window.addEventListener('resize',resize);resize();
function sparkle(c,x,y,size){
 c.beginPath();c.moveTo(x,y-size*1.3);c.quadraticCurveTo(x,y,x+size,y);c.quadraticCurveTo(x,y,x,y+size*1.3);c.quadraticCurveTo(x,y,x-size,y);c.quadraticCurveTo(x,y,x,y-size*1.3);c.fill()
}
function burst(x,y,n=64){for(let i=0;i<n;i++){const a=Math.random()*6.283,v=45+Math.random()*210;bursts.push([performance.now(),x,y,Math.cos(a)*v,Math.sin(a)*v])}}
function launch(t,x,y,r,win=false){
 const sparks=Array.from({length:90},(_,j)=>{
 const a=(j+Math.random()*.55)*Math.PI*2/90,v=r*(.4+Math.random()*.72);
 return [Math.cos(a)*v,Math.sin(a)*v,1.1+Math.random()*.86,Math.random()*5]
 });
 shots.push({t,x,y,r,sparks,win})
}
function salute(ms,side=2){
 for(let x of (side===2?[.105,.895]:[side===0?.105:.895]))launch(ms*.001,x*W,H*.225,Math.min(W*.1,H*.162),true)
}
function fireworks(c,t,p){
 const quiet=p==='game'||p==='prepare';
 if(!motion.matches&&!quiet&&t-lastLaunch>(p==='result'?.86:1.42)){
 const x=(side%2===0?.15:.73)+Math.random()*.12;side++;
 launch(t+(lastLaunch<0?.22:.67),x*W,(.14+Math.random()*.135)*H,Math.min(W*.132,H*.21)*(.69+Math.random()*.35));
 if(lastLaunch<0)launch(t+.11,W*.812,H*.184,Math.min(W*.12,H*.174));
 lastLaunch=t
 }
 c.save();c.lineCap='round';c.globalCompositeOperation='lighter';
 shots=shots.filter(({t:born,x,y,sparks,r,win})=>{
 const k=t-born;if(k>2.1||quiet&&!win)return false;
 c.save();c.translate(x,y);
 if(k<0){
 const h=H*.58*k*k,w=k*21;
 const trail=c.createLinearGradient(w,h,w-8,h+80);trail.addColorStop(0,'#ffdf9fa8');trail.addColorStop(1,'#ff650000');
 c.strokeStyle=trail;c.lineWidth=1.9;c.beginPath();c.moveTo(w,h);c.lineTo(w-8,h+80);c.stroke();c.fillStyle='#ffbd60';sparkle(c,w,h,3)
 }else{
 const f=1-Math.exp(-2.2*k),s=1-Math.exp(-2.2*Math.max(k-.17,0));
 c.strokeStyle='#ffe89c';c.fillStyle='#ffeb8c';
 for(let [vx,vy,life,z] of sparks){
 if(k>=life)continue;
 const alpha=Math.min(1,(life-k)*1.32)*(win?.89:.78);
 const px=vx*f,py=vy*f+r*.19*k*k;
 c.globalAlpha=alpha*.53;c.lineWidth=.6+z*.22;
 c.beginPath();c.moveTo(vx*s,vy*s+r*.19*(k-.11)**2);c.lineTo(px,py);c.stroke();
 c.globalAlpha=alpha*(.58+.39*Math.cos(24*k+z*6));c.beginPath();c.arc(px,py,1.15+z*.18,0,6.284);c.fill();
 if(z>4.72)sparkle(c,px,py,4)
 }
 if(k<.34){c.globalAlpha=.65*(1-k/.34);sparkle(c,0,0,10)}
 }
 c.restore();return true
 });
 c.restore()
}
function cracker(c,t,idx){
 const size=Math.min(W/1480,H/870),x=W*(idx?.938:.062),y=H*.177;
 const cycle=motion.matches?0:(t+idx*2.4)%7.4;
 const count=cycle<3.6?0:Math.min(10,Math.floor((cycle-3.6)*8));
 c.save();c.translate(x,y);c.scale(size,size);c.rotate((idx?-1:1)*(.24+Math.sin(t*2.15+idx)*.06));
 c.lineCap='round';c.lineWidth=3;c.strokeStyle='#f7a041';
 c.beginPath();c.moveTo(0,-17);c.lineTo(0,86-count*8);c.stroke();
 for(let i=0;i<10-count;i++){
 const sign=i%2===0?-1:1;
 c.save();c.translate(0,i*8);c.rotate(sign*.61);
 const fill=c.createLinearGradient(-8,0,8,0);
 fill.addColorStop(0,'#a70b18');fill.addColorStop(.45,'#ff6542');fill.addColorStop(.85,'#d4201a');fill.addColorStop(1,'#be0c0b');
 c.fillStyle=fill;c.beginPath();c.roundRect(-7,1,14,33,3);c.fill();
 c.fillStyle='#ffcf53';c.fillRect(-7,3,14,3.8);c.fillRect(-7,27,14,3.8);
 c.fillStyle='#ffe9ac';c.fillRect(-4,7,1.3,19);c.restore()
 }
 c.save();c.rotate(Math.PI*.25);c.fillStyle='#ffcb58';c.strokeStyle='#ff913d';c.lineWidth=1.7;
 c.beginPath();c.roundRect(-18,-18,36,36,6);c.fill();c.stroke();c.restore();
 c.fillStyle='#b51113';c.font='29px brush,serif';c.textAlign='center';c.fillText('福',0,10);
 if(fireClock[idx]!==count&&count>0&&!motion.matches){
 const q=c.getTransform().transformPoint(new DOMPoint(0,108-count*8));burst(q.x/D,q.y/D,9);
 for(let i=0;i<9;i++)paper.push([t,q.x/D,q.y/D,(Math.random()-.5)*184*size,-Math.random()*112*size,Math.random()*6])
 }
 fireClock[idx]=count;c.restore()
}
function paint(ms,p){
 const t=motion.matches?0:ms/1000,c=ctx;c.clearRect(0,0,W,H);
 fireworks(c,t,p);
 if((p==='home'||p==='intro')&&W/H>1.2){cracker(c,t,0);cracker(c,t,1)}
 c.save();c.fillStyle='#ffe394';
 for(let i=0;i<135;i++){let [a,y,b,d]=dots[i],x=a/6.283*W+Math.sin(t+b*48)*12,h=((y+1)*H+t*(8+b*14))%H;
 c.globalAlpha=(.32+.27*Math.sin(a*40+t*2))*(p==='game'?.16:1);
 if(i%8===0)sparkle(c,x,h,2+5*d);else if(i%6===0){c.save();c.translate(x,h);c.rotate(t+b*8);c.fillRect(-2,-4,5,9);c.restore()}else c.fillRect(x,h,d*3,d*3)}
 paper=paper.filter(([born,x,y,u,v,a])=>{
 const k=t-born;if(k>1.45||(p!=='home'&&p!=='intro'))return false;
 c.save();c.globalAlpha=1-k/1.45;c.translate(x+u*k,y+v*k+174*k*k);c.rotate(a+6*k);c.fillStyle=a<2?'#ee3231':'#ffe291';c.fillRect(-3,-4,6*Math.cos(5*k+a),9);c.restore();return true
 });
 if(p==='intro'){
  const compact=W/H<=1.2,r=Math.min(W*(compact?.286:.207),H*(compact?.203:.237));
  c.save();c.translate(W*.5,H*(compact?.413:.464));c.rotate(-.18+.032*Math.sin(t*.54));c.globalCompositeOperation='lighter';
  const span=Math.min(r*1.92,W*.458);
  for(let j=0;j<4;j++){
   c.beginPath();c.globalAlpha=j===1?.41:.15;c.strokeStyle='#ffbf53';c.lineWidth=j===1?1:.65;
   c.ellipse(0,0,span*(1-j*.029),r*(.39+j*.026),j*.041,0,Math.PI*2);c.stroke()
  }
  for(let i=0;i<dots.length;i++){
   const [a,y,b,h]=dots[i],q=a+.39*t,cs=Math.cos(q),sn=Math.sin(q);
   const x=span*(.95+y*h*.12)*cs,z=r*(.44+y*b*.25)*sn+x*(y*.045+.06);
   const size=.55+b*b*1.9;
   c.globalAlpha=.13+h*.68;c.fillStyle=i%4?'#ffac35':'#ffe49a';
   if(i%125===0)sparkle(c,x,z,5);else c.fillRect(x,z,size,size)
  }
  c.restore()
 }
 if(p==='home'){
 const el=document.querySelector('.lit .doll');
 if(el){
 const box=el.getBoundingClientRect(),r=box.width*.51;
 c.translate(box.x+box.width*.5,box.y+box.height*.56);
 const glow=c.createRadialGradient(0,0,r*.46,0,0,r*1.36);
 glow.addColorStop(0,'#ffd485aa');glow.addColorStop(.52,'#ffbb3c72');glow.addColorStop(1,'#ff913300');c.fillStyle=glow;c.globalAlpha=1;c.fillRect(-2*r,-2*r,r*4,r*4);
 c.rotate(-.15);c.fillStyle='#ffe688';
 for(let i=0;i<1160;i++){
 const [a,y,b,d]=dots[i],q=a+t*(.65+b*.13),x=r*(1.16+.28*d*y)*Math.cos(q),z=Math.sin(q),h=r*(.53+.4*y*b*b)*z+x*y*.07,sz=.52+1.45*b*b;
 c.globalAlpha=.15+.76*d;if(i%99===0)sparkle(c,x,h,6);else c.fillRect(x,h,sz,sz)
 }
 }}
 c.restore();c.fillStyle='#ffec8c';bursts=bursts.filter(([born,x,y,u,v])=>{let k=(ms-born)/1000;if(k>1)return false;c.globalAlpha=1-k;sparkle(c,x+u*k,y+v*k+180*k*k,5*(1-k));return true});c.globalAlpha=1
}
