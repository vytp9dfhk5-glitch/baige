// 仅本地推理。首页使用手指关节，挑战时只运行姿态模型。
const vision=(()=>{
 let stream=null,requesting=false,mode='hand',detector=null,seq=0,lastTime=0,frame=-1;
 let models={},runtime,lib;
 const video=$('#feed'),overlay=$('#tracking'),pen=overlay.getContext('2d');
 const status=t=>$('#state').textContent=t;
 async function load(kind){
 if(!lib)lib=await import('./vision/vision_bundle.mjs');
 if(!runtime)runtime=await lib.FilesetResolver.forVisionTasks('./vision');
 const options={baseOptions:{modelAssetPath:'./vision/'+kind+'.task',delegate:'CPU'},runningMode:'VIDEO'};
 return kind==='hand'?lib.HandLandmarker.createFromOptions(runtime,{...options,numHands:1,minHandDetectionConfidence:.56,minTrackingConfidence:.5}):
 lib.PoseLandmarker.createFromOptions(runtime,{...options,numPoses:1,minPoseDetectionConfidence:.54,minTrackingConfidence:.5})
 }
 function clean(){
 pen.clearRect(0,0,overlay.width,overlay.height);
 }
 async function use(kind){
 mode=kind;detector=null;const ticket=++seq;clean();frame=-1;
 $('#camera .camTitle span').textContent=kind==='hand'?'手势追踪':id===2?'头部追踪':'上身追踪';
 if(!stream)return;
 status('加载中');
 try{
 models[kind]??=load(kind);let model=await models[kind];
 if(seq===ticket){detector=model;status('等待入镜')}
 }catch(e){delete models[kind];runtime=null;if(seq===ticket){stop();message('识别模型加载失败，请用离线单文件重新打开')}}
 }
 function stop(){
 ++seq;detector=null;clean();if(stream)stream.getTracks().forEach(t=>t.stop());
 stream=null;video.srcObject=null;$('#camera').classList.remove('live');$('#permission').hidden=false;
 $('#permission span').textContent='开启摄像头';$('#camera').title='开启摄像头 · 画面仅用于本机识别';status('未开启');lost()
 }
 async function toggle(){
 if(requesting)return;
 if(stream){stop();return}
 if(!navigator.mediaDevices?.getUserMedia){message('摄像头需要本机地址或安全连接，请用谷歌浏览器打开离线单文件');return}
 requesting=true;$('#permission span').textContent='等待授权';status('连接中');
 try{
 stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:960},height:{ideal:540}}});
 const track=stream.getVideoTracks()[0];
 track.onended=()=>{if(stream?.getVideoTracks()[0]===track){stop();message('摄像头已断开')}};
 video.srcObject=stream;await video.play();
 $('#permission').hidden=true;$('#camera').classList.add('live');$('#camera').title='点击关闭摄像头';use(mode);
 }catch(e){stop();status('未连接');message(e.name==='NotAllowedError'?'请在浏览器中允许摄像头':'未连接到摄像头，请检查设备后重试')}
 finally{requesting=false}
 }
 function draw(p,edges){
 const w=video.videoWidth,h=video.videoHeight;
 if(overlay.width!==w||overlay.height!==h){overlay.width=w;overlay.height=h;overlay.style.objectFit='contain'}
 pen.strokeStyle='#ffcb51';pen.lineWidth=w*.004;pen.lineCap='round';pen.fillStyle='#fff5c2';
 for(let [a,b] of edges){
 if([p[a],p[b]].some(q=>q.visibility<.42))continue;
 pen.beginPath();pen.moveTo((1-p[a].x)*w,p[a].y*h);pen.lineTo((1-p[b].x)*w,p[b].y*h);pen.stroke();
 for(let i of [a,b]){pen.beginPath();pen.arc((1-p[i].x)*w,p[i].y*h,w*.007,0,Math.PI*2);pen.fill()}
 }}
 const handEdges=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
 const bodyEdges=[[11,12],[11,13],[13,15],[12,14],[14,16]];
 function run(now){
 if(!detector||video.readyState<2||now-lastTime<44||video.currentTime===frame)return;
 lastTime=now;frame=video.currentTime;
 let points;
 try{points=detector.detectForVideo(video,now).landmarks[0]}catch(e){delete models[mode];stop();message('识别中断，请重新开启摄像头');return}
 clean();if(!points){status('等待入镜');lost();return}
 draw(points,mode==='hand'?handEdges:id===2?[...bodyEdges,[7,0],[0,8]]:bodyEdges);
 const aspect=video.videoWidth/video.videoHeight;
 status(mode==='hand'?readHand(points,aspect,now):readPose(points,aspect,now))
 }
 return {toggle,use,run,stop,get enabled(){return !!stream},get ready(){return !!detector},load}
})();
window.addEventListener('pagehide',vision.stop)
