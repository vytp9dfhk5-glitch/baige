const games=[
 {name:'左右拜年',moves:['向左','向右'],intro:'双手在胸前合拢，跟着鼓点向左、向右送出。',brief:'双手合拢，左右送福',gap:1500},
 {name:'烟花齐放',moves:['举左手','举右手','双手齐举'],intro:'跟着小羊举左手、举右手或双手齐举，举过肩后放下。',brief:'亮哪边举哪只手，两边亮就一起举',gap:2000},
 {name:'转头赏花',moves:['向左看','向右看'],intro:'正视前方，轻轻转头看花，再慢慢回正。肩膀保持朝前。',brief:'轻轻转头，每次回正',gap:3000}
];
const text=(s,v)=>{const el=$(s);if(el.textContent!==String(v))el.textContent=v};
let lastBrowse=0,page='intro',pageSince=0,id=0,game,selection=3,queue=[],toastTimer,lock=0,sign='',since=0,handX=null;
let thumbLatched=false;
let lastPose=0,poseValid=false,exitSince=0,poseAction=-1,previous=-1,neutral=0,demoOnly=false;
let notes=[],t0=0,score=0,chain=0,best=0,perfect=0,good=0,gradeTime=0,demoMotion=-1,lastTick=0;
let baseline=null,calibration=[],facing=null,centered=false,stableSince=0,centerSince=0;
const menu=[0,1,2,7,3,4,5,6].map(k=>({k,name:k===7?'神秘游戏':products[k][0]}));
const desc=['保险全流程服务','场景风险预警','保费智能定价','随机抽取一款体感游戏 · 每局 30 秒','保险智能推荐','用户画像分析','保险理赔预测','黑名单用户识别'];
$('#orbit').innerHTML=menu.map(({name},i)=>`<button class="sheep" data-i="${i}" style="--height:${(1-(Math.abs(i-3.5)/3.5)**2)*4.1}vh;--delay:-${i*1.38}s;--col:${(i%4)*100/3}%;--row:${i<4?0:100}%"><span class="doll"></span><strong>${name}</strong></button>`).join('');
const tips=$('#tips'),homeGuide=tips.innerHTML;
function guide(){
 tips.hidden=!['intro','home','detail'].includes(page);
 if(page==='intro'){
  tips.innerHTML=homeGuide;
  const p=tips.querySelectorAll('p');
  p[0].innerHTML='五指张开<small>展开粒子</small>';
  p[1].parentNode.querySelector('svg').innerHTML='<path d="M4 24H44M12 16L4 24L12 32M36 16L44 24L36 32"/>';
  p[1].innerHTML='移动手掌<small>选择小羊</small>';
  p[2].parentNode.querySelector('svg').innerHTML=new DOMParser().parseFromString(homeGuide,'text/html').querySelectorAll('svg')[1].innerHTML;
  p[2].innerHTML='捏合手指<small>打开内容</small>';
  return
 }
 if(page==='home'||page==='detail'){
 tips.innerHTML=homeGuide;
 if(matchMedia('(max-aspect-ratio:6/5)').matches)text('#tips small','上下左右选择');
 tips.querySelectorAll('small')[2].textContent=page==='home'?'收拢粒子':'返回选择页';
 if(page==='detail'){
 const copy=tips.querySelectorAll('p');
 copy[0].innerHTML='五指张开<small>移手切换内容</small>';
 copy[1].innerHTML='捏合手指<small>打开新选择</small>'
 }
 return
 }
}
function select(i,silent=false){
 if(i===selection&&!silent)return;
 selection=i;lastBrowse=performance.now();
 document.querySelectorAll('.sheep').forEach((el,k)=>{el.classList.toggle('lit',k===i);el.setAttribute('aria-pressed',String(i===k))});
 text('#enter',menu[i].name);text('#subtitle',desc[i]);
 if(!silent){music.ping(false);const b=$('.lit .doll').getBoundingClientRect();burst(b.x+b.width/2,b.y+b.height*.78,16)}
}
function message(msg){text('#toast',msg);clearTimeout(toastTimer);if(msg)toastTimer=setTimeout(()=>text('#toast',''),3400)}
function lost(){$('#palmProgress').style.setProperty('--held',0);sign='';handX=null;exitSince=stableSince=centerSince=0;poseValid=false;poseAction=previous=-1;neutral=0;centered=false;facing=null;$('#gestureProgress').style.setProperty('--hold','0%')}
function show(p){
 const prev=page;document.body.classList.remove('unfolding');page=p;pageSince=lastBrowse=performance.now();document.body.dataset.page=p;lock=pageSince+680;
 for(let el of document.querySelectorAll('main>section'))el.hidden=el.id!==p;
 $('#back').hidden=p==='intro'||p==='result';text('#back',p==='home'?'收拢粒子':'返回选择页');$('#back').title=['game','prepare','result'].includes(p)?'双腕交叉保持 1.2 秒也可返回':$('#back').textContent;message('');
 if(prev!=='prepare'||p!=='game'){lost();lastPose=0}
 demoMotion=-2;guide();
 if(p!=='game')music.stop();
 const model=v=>['prepare','game','result'].includes(v)?'pose':'hand';
 if(model(prev)!==model(p))vision.use(model(p));
 if(model(p)==='pose')text('#camera .camTitle span',id===2?'头部追踪':'上身追踪')
}
function home(){show('home');select(selection,true)}
function gather(){
 if(page!=='home')return;
 show('intro');dove.gather(pageSince);music.ping(false)
}
function unfold(x=null,y=.5){
 if(page!=='intro')return;
 home();
 if(x!==null){handX=x;select(Math.floor(palmPosition(x,y)),true)}
 lock=pageSince+125;
 document.body.classList.add('unfolding');
 dove.release(pageSince);music.ping()
}
function goBack(){if(page==='home')gather();else if(page!=='intro'&&page!=='result')home()}
$('#openFlock').onclick=()=>unfold();
function openSelection(){
 if(page!=='home')return;
 if(menu[selection].k===7){drawGame();return}
 const [title,desc,img]=products[menu[selection].k];text('article h2',title);text('article p',desc);
 $('article img').src='art/'+img;$('article img').alt=title+'介绍';show('detail');$('article').scrollTop=0
}
function palmPosition(x,y){
 const horizontal=Math.min(.9999,Math.max(0,(x-.18)/.64));
 if(!matchMedia('(max-aspect-ratio:6/5)').matches)return horizontal*8;
 const row=y<.45?0:y>.55?1:Number(selection>=4);
 return horizontal*4+4*row
}
function readHand(p,aspect,now){
 const dist=(a,b)=>Math.hypot((p[a].x-p[b].x)*aspect,p[a].y-p[b].y);
 const scale=dist(0,9);lastBrowse=now;
 if(scale<.045){lost();return '请靠近'}
 const fingers=[8,12,16,20].filter(i=>dist(i,0)>dist(i-2,0)*1.16).length;
 const pinch=dist(4,8)<scale*.39,thumb=fingers<=1&&p[4].y<p[3].y&&p[4].y<p[5].y-scale*.28&&p[4].y<p[0].y-scale*.8;
 const kind=thumb?'点赞':pinch?'捏合':fingers>=3?'张掌':'移动';
 if(!thumb)thumbLatched=false;
 if(kind!==sign){sign=kind;since=now}
 const hold=now-since,x=1-p[9].x;
 $('#gestureProgress').style.setProperty('--hold',(pinch?Math.min(100,hold/3.6):0)+'%');
 if(page==='intro'){
  const progress=kind==='张掌'?Math.min(1,hold/360):0;
  $('#palmProgress').style.setProperty('--held',progress);
  dove.steer(x,p[9].y,now);
  if(progress===1&&now>lock){unfold(x,p[9].y);return '已展开'}
  return kind
 }
 if(now>lock){
 if(thumb&&!thumbLatched&&hold>600&&page==='home'){thumbLatched=true;gather();return '已收拢'}
 if(thumb&&!thumbLatched&&hold>590&&page==='detail'){thumbLatched=true;home();return '已返回'}
 if(kind==='捏合'&&hold>360&&page==='home'&&!document.body.classList.contains('unfolding')){openSelection();return '已打开'}
 if(kind==='张掌'&&hold>100){
 handX=handX===null?x:.62*handX+.38*x;
 const pos=palmPosition(handX,p[9].y),i=Math.floor(pos);
 if(page==='home'&&(pos<selection-.12||pos>selection+1.12))select(i);
 if(page==='detail'&&hold>420&&i!==selection&&Math.abs(pos-selection-.5)>.74){home();select(i)}
 }}
 return kind
}
// 肩宽用于手臂归一化。头部方向使用鼻尖相对双耳中点的水平偏移，正向由倒计时校准。
const visible=q=>q&&q.visibility>=.52&&q.x>=0&&q.x<=1&&q.y>=0&&q.y<=1;
function classify(p,aspect){
 const [l,r,a,b]=[11,12,15,16].map(i=>p[i]);
 if(![l,r].every(visible))return null;
 const width=Math.abs(l.x-r.x)*aspect;
 if(width<.091||width>.76)return null;
 const wrists=[a,b].every(visible),center=1-(l.x+r.x)/2;
 const ax=(1-a.x-center)*aspect/width,bx=(1-b.x-center)*aspect/width;
 const ay=(l.y-a.y)/width,by=(r.y-b.y)/width;
 const crossed=wrists&&ax>bx+.2&&Math.min(ay,by)>-.79&&Math.abs(ay-by)<.55;
 const together=Math.hypot(ax-bx,ay-by)<.66&&Math.min(ay,by)>-1.05;
 const up=wrists&&!crossed&&ay>.13&&by>.13;
 let action=-1,yaw=null;
 if(id===0&&wrists&&together)action=(ax+bx)/2<-.29?0:(ax+bx)/2>.29?1:-1;
 if(id===1&&wrists&&!crossed){
  if(up)action=2;
  else if(ay>.13&&by<-.10)action=0;
  else if(by>.13&&ay<-.10)action=1;
 }
 if(id===2&&[p[0],p[7],p[8]].every(visible)){
 const earSpan=Math.abs(p[7].x-p[8].x);
 if(earSpan*aspect>width*.16)yaw=((p[7].x+p[8].x)*.5-p[0].x)/earSpan
 }
 return {action,up,crossed,wrists,yaw}
}
function readPose(p,aspect,now){
 if(page==='result')return '本局结束';
 const m=classify(p,aspect);
 if(!m){lost();return '请靠近'}
 if(m.crossed&&now>lock){
 exitSince=exitSince||now;
 if(now-exitSince>1200){home();return '已返回'}
 return '交叉返回'
 }
 exitSince=0;
 if(id===2&&(page==='prepare'||page==='game')){
 if(m.yaw===null){lost();return '请露脸'}
 facing=facing===null?m.yaw:.6*facing+.4*m.yaw;
 if(now<t0||baseline===null){
 if(calibration.length>48)calibration.shift();
 if(Math.abs(facing)<.24)calibration.push(facing);
 if(calibration.length>=8)baseline=calibration.slice(-32).sort((a,b)=>a-b)[Math.floor(Math.min(32,calibration.length)/2)]
 }
 if(baseline!==null){
 const d=facing-baseline;
 if(Math.abs(d)<.068){centerSince=centerSince||now;if(now-centerSince>180)centered=true}
 else centerSince=0;
 m.action=d<-.124?0:d>.124?1:-1
 }
 }else if(!m.wrists){lost();return '请露双腕'}
 poseValid=true;lastPose=now;
 if(page==='game'&&!demoOnly){
 if(m.action!==poseAction)stableSince=now;
 if(m.action<0){neutral=neutral||now;if(now-neutral>120)previous=-1}
 else{
 neutral=0;
 if(id===2){
 if(centered&&now-stableSince>130&&hit(m.action,now))centered=false
 }else if(previous!==m.action&&now-stableSince>=(id===1?120:60)){
 if(hit(m.action,now-55)||now-stableSince>530)previous=m.action
 }}
 }
 poseAction=m.action;
 return page==='game'&&id===2&&!centered&&m.action>=0?'请回正':m.up&&page!=='game'?'双手举起':m.action===-1?(id===2&&page==='game'?'正面':'已入镜'):game.moves[m.action]
}
function drawGame(){
 try{queue=JSON.parse(sessionStorage.getItem('springDeck')||'[]')}catch{}
 if(!queue.length){
 const old=id;queue=[0,1,2];
 for(let i=2;i>0;i--){const j=Math.floor(Math.random()*(i+1));[queue[i],queue[j]]=[queue[j],queue[i]]}
 let last=game?old:-1;try{last=Number(sessionStorage.getItem('springLast')??last)}catch{}
 if(queue[0]===last)queue.push(queue.shift())
 }
 id=queue.shift();game=games[id];try{sessionStorage.setItem('springDeck',JSON.stringify(queue));sessionStorage.setItem('springLast',id)}catch{}
 beginCountdown();
}
const COUNTDOWN_MS=3000;
let waitingForModel=false;
function beginCountdown(){
 baseline=null;calibration=[];show('prepare');
 waitingForModel=vision.preparing;
 t0=waitingForModel?Infinity:pageSince+COUNTDOWN_MS;
 if(!waitingForModel)music.begin(id,pageSince);burst(W/2,H*.43,56);
 text('#prepare h2',game.name);text('#prepare p',game.intro);
 countdown(pageSince);
}
function countdown(now){
 if(vision.preparing){
  if(!waitingForModel){waitingForModel=true;music.stop();t0=Infinity}
  text('#countin strong','3');
  $('#countArc').style.strokeDashoffset=String(1-vision.progress/100);
  avatar($('#prepare .demo'),-1);
  text('.readiness',vision.enabled?'动作识别准备中':'等待摄像头授权');
  return
 }
 if(waitingForModel){
  waitingForModel=false;t0=now+COUNTDOWN_MS;music.begin(id,now)
 }
 const remaining=t0-now;
 if(remaining<=0){start(now);return}
 music.tick();
 const number=Math.min(3,Math.ceil(remaining/1000));
 text('#countin strong',number);
 $('#countArc').style.strokeDashoffset=String(1-remaining/COUNTDOWN_MS);
 avatar($('#prepare .demo'),[[0,1,-1],[0,1,2],[-1,-1,-1]][id][3-number]);
 text('.readiness',!vision.enabled?'动作演示':id===2?'正视镜头，准备开始':'请让双肩和双手入镜');
}
// 六个独立动作帧，拜年方向由左右对称姿势示范。
function avatar(target,motion){
 if(motion===demoMotion&&target.dataset.game===String(id))return;
 demoMotion=motion;target.dataset.game=id;
 const single=id===1&&(motion===0||motion===1);
 const frame=motion<0?[2,0,0][id]:[[3,3],[0,0,1],[4,5]][id][motion];
 const image=document.createElement('div');image.className='model';
 if(single)image.classList.add('single');else image.style.backgroundPosition=((frame%3)*50)+'% '+(frame>2?100:0)+'%';
 if((id===0||single)&&motion===1)image.style.transform='scaleX(-1)';
 image.setAttribute('role','img');image.setAttribute('aria-label',motion<0?'准备动作':games[id].moves[motion]);
 target.replaceChildren(image)
}
function token(type){
 const art=[
 '<circle cx="16" cy="16" r="14" fill="#c22212" stroke="#ffc55a"/><text x="16" y="23" fill="#ffe897" font-size="21" font-family="brush,serif" text-anchor="middle">福</text>',
 '<g stroke="#b91216" stroke-width="2">'+repeat(10,j=>'<path transform="rotate('+j*36+' 16 16)" d="M16 3V10"/>')+'<circle cx="16" cy="16" r="3.5" fill="#df2719"/></g>',
 repeat(5,j=>'<ellipse cx="16" cy="8.5" rx="6" ry="7.5" fill="#da1f1f" transform="rotate('+j*72+' 16 16)"/>')+'<circle cx="16" cy="16" r="5" fill="#ffbd49"/>'
 ];
 return '<svg viewBox="0 0 32 32" aria-hidden="true">'+art[type]+'</svg>'
}

function flower(side){
 const bud=(x,y,r)=>'<g transform="translate('+x+' '+y+') scale('+r+')">'+repeat(5,i=>'<ellipse transform="rotate('+i*72+')" cy="-18" rx="14" ry="19" fill="url(#petal'+side+')" stroke="#ffb060" stroke-width="1"/>')+'<circle r="8" fill="#ffb12b"/>'+repeat(10,i=>'<g transform="rotate('+i*36+')"><path d="M0 0V-12" stroke="#ffe59e" stroke-width="1"/><circle cy="-12" r="1.7" fill="#fff5a6"/></g>')+'</g>';
 return '<svg class="blossom" viewBox="0 0 210 260"><defs><linearGradient id="petal'+side+'" x2="0" y2="1"><stop stop-color="#fff5c3"/><stop offset=".46" stop-color="#ffaf75"/><stop offset="1" stop-color="#ef221a"/></linearGradient></defs><g transform="'+(side?'translate(210 0) scale(-1 1)':'')+'"><path d="M-25 243Q55 229 102 140L135 88M-8 234Q40 188 42 129L30 65M76 183L143 168L182 136" stroke="#be702d" stroke-width="6"/><path d="M41 147L12 109M142 168L182 172M134 90L167 52M129 97L108 38" stroke="#dda33d" stroke-width="2"/>'+bud(135,85,1.26)+bud(41,121,.75)+bud(114,167,.62)+bud(166,49,.37)+bud(32,64,.28)+bud(180,141,.36)+bud(55,195,.45)+'</g></svg>'
}
// 每三个目标各出现一次左、右、双手，组间避免连续同动作。
function liftSequence(length){
 const out=[];
 while(out.length<length){
 const group=[0,1,2];
 for(let n=2;n>0;n--){const i=Math.floor(Math.random()*(n+1));[group[n],group[i]]=[group[i],group[n]]}
 if(group[0]===out.at(-1))group.push(group.shift());
 out.push(...group)
 }
 return out.slice(0,length)
}
function start(now){
 if(page!=='prepare'||now<t0)return;
 demoOnly=!vision.enabled;
 show('game');score=chain=best=perfect=good=gradeTime=0;
 document.body.dataset.mode=id;
 text('#board h2',game.name);text('#board p',game.brief);text('#grade','');text('#score',demoOnly?'演示':0);text('#combo','');text('#timer',30);
 $('#lanes').innerHTML=game.moves.slice(0,2).map((m,i)=>`<div class="track" data-side="${i}"><span class="target">${m}</span></div>`).join('');
 if(id===2)document.querySelectorAll('.track').forEach((el,k)=>el.insertAdjacentHTML('beforeend',flower(k)));
 const first=Math.floor(Math.random()*2),count=Math.floor(29000/game.gap);
 const pattern=id===1?liftSequence(count):Array.from({length:count},(_,i)=>(i+first)%2);
 notes=pattern.map((side,i)=>{
  // 齐举只建一个计分目标，在两条轨道分别显示。
  const markers=(side===2?[0,1]:[side]).map(track=>{
   const el=document.createElement('div');el.className='note';el.innerHTML=token(id)+game.moves[side];el.hidden=true;
   $('.track[data-side="'+track+'"]').append(el);return el
  });
  return {side,at:(i+1)*game.gap,markers,done:false}
 });
 play(now)
}
function hit(side,now){
 if(page!=='game'||demoOnly)return false;
 const dt=now-t0;
 if(dt<0||dt>=30000)return false;
 const range=[420,540,970][id],n=notes.find(q=>!q.done&&q.side===side&&Math.abs(q.at-dt)<=range);
 if(!n)return false;
 const exact=id!==2&&Math.abs(dt-n.at)<=210;
 n.done=true;n.markers.forEach(el=>el.hidden=true);chain++;best=Math.max(best,chain);
 if(exact)perfect++;else good++;
 const pts=exact||id===2?100:60;score+=pts;gradeTime=now;
 if(id===1)salute(now,side);
 text('#score',score);text('#grade',(exact?'完美':'命中')+' +'+pts);text('#combo',chain>1?chain+' 连击':'');music.ping(exact||id===2);
 for(const marker of n.markers){const track=marker.parentNode;track.classList.add('flash');setTimeout(()=>track.classList.remove('flash'),320);
 const r=track.querySelector('.target').getBoundingClientRect();burst(r.x+r.width/2,r.y+r.height/2,40)}return true
}
function play(now){
 const dt=now-t0;
 if(dt>=30000){finish();return}
 music.tick();
 text('#timer',Math.min(30,Math.ceil(30-dt/1000)));
 $('#progress').style.transform='scaleX('+Math.min(1,1-dt/30000)+')';
 if(now-gradeTime>800)text('#grade','');
 const lead=[720,920,1380][id],duration=[1900,2200,2400][id];
 let next=-1;
 for(let n of notes){
 if(n.done)continue;
 const until=n.at-dt;
 if(until>duration)break;
 if(until< -[480,610,1000][id]){
 n.done=true;n.markers.forEach(el=>el.hidden=true);chain=0;
 if(!demoOnly){text('#grade',id===2?'慢慢回正':'错过');text('#combo','');gradeTime=now}continue
 }
 if(until<=lead)next=n.side;
 for(const el of n.markers){el.hidden=false;el.style.top=(76-Math.max(id===2?0:-.22,until/duration)*82)+'%'}
 if(demoOnly&&id===1&&until<=0&&!n.shown){salute(now,n.side);n.shown=true}
 }
 if(id===1)document.querySelectorAll('.track').forEach((el,k)=>el.classList.toggle('litBeat',next===k||next===2));
 if(id===2)document.querySelectorAll('.track').forEach((el,k)=>el.classList.toggle('bloom',next===k));
 avatar($('#coach .demo'),next);
 const lostPose=!poseValid||now-lastPose>700;
 
 const pause=id===2?(dt<1300?'看向前方':'慢慢回正'):id===1?(dt<1000?'准备举手':'放下手'):'双手合拢';
 text('#cue',dt<0?'':exitSince?'交叉保持…':next>=0?game.moves[next]:pause);
 text('#hint',demoOnly?'':!vision.enabled?'':lostPose?(id===2?'请让头部与双肩入镜':'请让双肩和双手同时入镜'):id===2?(dt<0||baseline===null?'正视镜头，校准方向':'看向亮起的花朵 · 小幅转头即可'): '音符落入金圈时做动作')
}
const RESULT_MS=8000;
const wishes=[
 '动一动，松一松，辛苦啦~',
 '分数是游戏的，轻松是你的~~',
 '活动开就好，别太累哦~~',
 '肩颈松一松，心情放个假~',
 '小游戏结束，喝口水歇一歇吧~'
];
function finish(){
 if(page!=='game')return;
 show('result');burst(W*.39,H*.4,90);burst(W*.61,H*.4,90);music.ping();
 text('#result .kicker',demoOnly?'新春挑战 · 演示结束':'新春挑战 · 本局成绩');
 text('#result h2',game.name);
 $('.final').hidden=demoOnly;
 text('.final strong',score);
 text('#result p',wishes[Math.floor(Math.random()*wishes.length)]);
 const stats=[['命中',(perfect+good)+' / '+notes.length],id===2?['命中率',Math.round(good/notes.length*100)+'%']:['完美',perfect],['最高连击',best]];
 $('.report').innerHTML=demoOnly?'':stats.map(([a,b])=>'<div><small>'+a+'</small>'+b+'</div>').join('');
 resultTick(0)
}
function resultTick(age){
 if(age>=RESULT_MS){home();return}
 text('#result .footnote',Math.ceil((RESULT_MS-age)/1000)+' 秒后返回选择页');
 $('#returnBar').style.transform='scaleX('+(1-age/RESULT_MS)+')'
}
function loop(now){
 requestAnimationFrame(loop);if(document.hidden)return;if(page!=='result')vision.run(now);
 let age=Math.max(0,now-pageSince);
 if(page==='prepare')countdown(Math.max(pageSince,now));
 else if(page==='game')play(now);
 else if(page==='result')resultTick(age);
 if(page==='detail'&&now-lastBrowse>90000)home();
 if(now-lastTick>=(vision.preparing?75:page==='intro'?32:24)){paint(now,page);dove.draw(now,page);lastTick=now}
}
document.addEventListener('pointerdown',music.unlock);
$('#camera').onclick=async()=>{await vision.toggle();if(demoOnly&&page==='game'&&vision.enabled)beginCountdown()};
$('#sound').onclick=music.toggle;
$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{message('当前浏览器不支持全屏')}};
$('#back').onclick=$('#closeDetail').onclick=goBack;
$('#enter').onclick=openSelection;
$('#orbit').onpointermove=e=>{const b=e.target.closest('button');if(b&&e.pointerType==='mouse')select(+b.dataset.i)};
$('#orbit').onclick=e=>{let b=e.target.closest('button');if(!b)return;select(+b.dataset.i);openSelection()};

document.addEventListener('keydown',e=>{if(e.key==='Escape')goBack()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(page==='prepare'||page==='game'))home()});
addEventListener('resize',guide);guide();select(selection,true);requestAnimationFrame(loop)

