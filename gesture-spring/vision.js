// 手势与上身识别共用同一份运行库。下载发生在本机，摄像头画面不参与任何网络请求。
const vision=(()=>{
 const manifest={"vision_wasm_internal.wasm":{"parts":[["814a6bc73d4107152b1f",393216],["cd72a36267e2d67bca8f",393216],["de34a9060d8c5aea7638",393216],["8027fd5d5b8253148eba",393216],["3f3a94ca786ebe846186",393216],["4f0557125b22f4e389d2",393216],["bed1249d5019af1adb74",393216],["fda420062e4675b815b5",169192]],"size":9574032},"vision_wasm_nosimd_internal.wasm":{"parts":[["2ef5224af80db2f4b9de",393216],["ef6a0bef721d226762dd",393216],["c2737e78b67cbae0ce6d",393216],["cd99b6d43b0ee7fd27e8",393216],["40a7bbe0b289723f979c",393216],["aebe0c8721a18e5c2d47",393216],["feecda260c8f10cdfc93",393216],["a3f839bfdbb01c7e5d44",164899]],"size":9448638},"hand.task":{"parts":[["b4869d187583f71c1d21",393216],["70c9188197ba4d47db2b",393216],["a2c5fb69a5889d73b02b",393216],["eea21a906454e065f5f4",393216],["9b43fd2fcc8276149abe",393216],["cd392f11d617751b3868",393216],["dd70d3a9e64f60963d58",393216],["74bfd1ecfbcb3ac4fddd",393216],["1f0c83213d66bddaefa9",393216],["05e3abb9d3c5afe8004c",393216],["b94aa4e3b430b986fd59",393216],["1b96bc53ef60edf79ea9",393216],["1adc69906b90d2c06957",393216],["7ad1e3e46d7ee0a3ed72",393216],["4426396de3e6630ca133",291121]],"size":7819105},"pose.task":{"parts":[["52a46dfef1d8741e7b09",393216],["fcfd3a753d7542c58315",393216],["8490b682ecba94026646",393216],["cbe64e4217335966d0da",393216],["872e2de6836f2827075e",393216],["f040267717af8522d9f4",393216],["4156b9bd48c71b25cdc7",393216],["e7f7fce001d295f2d50d",393216],["cddafb168429a1fc3e19",393216],["a187ddbd9ad360d0ba32",393216],["a6f7c0a180b8ae5fe758",393216],["8bf4e54bb15e31255911",393216],["6144f010c76d19e5683b",252444]],"size":5777746}};
 const embedded=typeof offlineData!=='undefined';
 const useParts=!embedded&&typeof DecompressionStream!=='undefined'&&typeof ReadableStream!=='undefined';
 let stream=null,requesting=false,mode='hand',detector=null,seq=0,lastTime=0,frame=-1;
 let models={},libPromise,runtimePromise,wasmName='',wasmURL,attempt=0,cache;
 const video=$('#feed'),overlay=$('#tracking'),pen=overlay.getContext('2d');
 const status=t=>{if($('#state').textContent!==t)$('#state').textContent=t};
 const pending=new Map(),received=new Map(),complete=new Map();
 const delay=ms=>new Promise(r=>setTimeout(r,ms));
 const loader=()=>libPromise??=(embedded?import(urlFor('vision_bundle.mjs','text/javascript')):import('./vision/vision_bundle.mjs?rev=fast1')).catch(err=>{libPromise=null;throw err});
 const urlForPart=k=>new URL('vision/data/'+k+'.bin',document.baseURI).href;
 function cacheHandle(){
  if(!cache)cache=Promise.resolve().then(()=>window.caches.open('baige-gesture-spring-assets-v1')).catch(()=>null);
  return cache
 }
 function progress(){
  if(embedded||!useParts||!wasmName)return 0;
  let all=0,got=0;
  for(const name of [wasmName,mode+'.task']){
   for(const [key,size] of manifest[name].parts){all+=size;got+=Math.min(size,received.get(key)||0)}
  }
  return Math.min(99,Math.floor(got*100/all))
 }
 function update(){
  if(!stream||detector)return;
  const pct=progress();
  status(pct>=99||embedded?'初始化':pct?'加载 '+pct+'%':'准备中');
  $('#camera').style.setProperty('--loaded',pct+'%')
 }
 async function attemptPart(key,size){
  const url=urlForPart(key),store=await cacheHandle();
  if(store){
   const hit=await store.match(url).catch(()=>null);
   if(hit){const data=await hit.arrayBuffer();if(data.byteLength===size){received.set(key,size);update();return data}}
  }
  for(let pass=0;pass<3;pass++){
   const ac=new AbortController();let timer;
   const reset=()=>{clearTimeout(timer);timer=setTimeout(()=>ac.abort(),12000)};
   try{
    reset();
    const res=await fetch(url,{signal:ac.signal,cache:pass?'reload':'force-cache'});
    if(!res.ok)throw Error('资源请求 '+res.status);
    const reader=res.body.getReader(),buf=new Uint8Array(size);
    let offset=0;
    while(true){
     const {done,value}=await reader.read();if(done)break;
     reset();buf.set(value,offset);offset+=value.length;received.set(key,offset);update()
    }
    if(offset!==size)throw Error('资源不完整');
    if(store)store.put(url,new Response(buf.slice())).catch(()=>{});
    return buf.buffer
   }catch(e){
    received.delete(key);if(pass===2)throw e;
    await delay(350*(pass+1))
   }finally{clearTimeout(timer)}
  }
 }
 function part(key,size){
  if(!pending.has(key))pending.set(key,attemptPart(key,size).catch(err=>{pending.delete(key);throw err}));
  return pending.get(key)
 }
 async function assemble(name){
  if(embedded)return bufferFor(name);
  if(!useParts){
   const res=await fetch('./vision/'+name,{cache:'force-cache'});
   if(!res.ok)throw Error('资源请求 '+res.status);
   return new Uint8Array(await res.arrayBuffer())
  }
  const {parts,size}=manifest[name],buffers=new Array(parts.length);
  let index=0;
  async function worker(){
   while(index<parts.length){const i=index++;buffers[i]=await part(...parts[i])}
  }
  await Promise.all(Array.from({length:name.endsWith('.wasm')?3:4},worker));
  const raw=new Blob(buffers).stream().pipeThrough(new DecompressionStream('gzip'));
  const bytes=new Uint8Array(await new Response(raw).arrayBuffer());
  if(bytes.length!==size)throw Error('识别文件不完整');
  return bytes
 }
 function binary(name){
  if(!complete.has(name))complete.set(name,assemble(name).catch(err=>{complete.delete(name);throw err}));
  return complete.get(name)
 }
 async function wasmRuntime(){
  const lib=await loader();
  const paths=await lib.FilesetResolver.forVisionTasks('./vision');
  wasmName=paths.wasmBinaryPath.split('/').pop();
  const raw=await binary(wasmName);
  wasmURL??=URL.createObjectURL(new Blob([raw],{type:'application/wasm'}));
  return {wasmLoaderPath:embedded?urlFor(paths.wasmLoaderPath.split('/').pop(),'text/javascript'):paths.wasmLoaderPath,wasmBinaryPath:wasmURL}
 }
 function runtime(){return runtimePromise??=wasmRuntime().catch(err=>{runtimePromise=null;throw err})}
 function prepare(kind){return Promise.all([loader(),runtime(),binary(kind+'.task')])}
 let initQueue=Promise.resolve();
 async function load(kind){
  const [lib,paths,data]=await prepare(kind);
  const options={baseOptions:{modelAssetBuffer:data.slice(),delegate:'CPU'},runningMode:'VIDEO'};
  const build=()=>kind==='hand'?lib.HandLandmarker.createFromOptions(paths,{...options,numHands:1,minHandDetectionConfidence:.56,minTrackingConfidence:.5}):
    lib.PoseLandmarker.createFromOptions(paths,{...options,numPoses:1,minPoseDetectionConfidence:.54,minTrackingConfidence:.5});
  const job=initQueue.then(build,build);initQueue=job.catch(()=>{});
  return job
 }
 function prime(){
  if(embedded||navigator.connection?.saveData||document.hidden)return;
  prepare('hand').catch(()=>{})
 }
 function primePose(){
  if(!embedded&&stream)prepare('pose').catch(()=>{})
 }
 if(!embedded)window.addEventListener('load',()=>setTimeout(prime,250),{once:true});
 function clean(){pen.clearRect(0,0,overlay.width,overlay.height)}
 async function use(kind){
  mode=kind;detector=null;const ticket=++seq;clean();frame=-1;
  $('#camera .camTitle span').textContent=kind==='hand'?'手势追踪':id===2?'头部追踪':'上身追踪';
  if(!stream)return;
  $('#camera').classList.add('loading');update();
  try{
   models[kind]??=load(kind);const model=await models[kind];
   if(seq!==ticket||!stream)return;
   detector=model;$('#camera').classList.remove('loading');status('等待入镜');
   if(kind==='hand')primePose()
  }catch(e){
   delete models[kind];
   if(seq!==ticket)return;
   console.warn('识别加载失败',e);
   stop();status('加载失败');$('#permission span').textContent='重新加载';
   message('识别加载失败，请点击摄像头重试')
  }
 }
 function stop(){
  ++attempt;++seq;requesting=false;detector=null;clean();
  if(stream)stream.getTracks().forEach(t=>t.stop());
  stream=null;video.srcObject=null;$('#camera').classList.remove('live','loading');$('#permission').hidden=false;
  $('#permission span').textContent='开启摄像头';$('#camera').title='开启摄像头 · 画面仅用于本机识别';status('未开启');lost()
 }
 async function toggle(){
  if(requesting||stream){stop();return}
  if(!navigator.mediaDevices?.getUserMedia){message('当前浏览器不支持摄像头，请用系统浏览器打开');return}
  const token=++attempt;
  requesting=true;$('#permission span').textContent='等待授权';status('连接中');
  prepare(mode).catch(()=>{});
  try{
   const input=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:960},height:{ideal:540}}});
   if(token!==attempt){input.getTracks().forEach(t=>t.stop());return}
   stream=input;const track=stream.getVideoTracks()[0];
   track.onended=()=>{if(stream?.getVideoTracks()[0]===track){stop();message('摄像头已断开')}};
   video.srcObject=stream;
   $('#permission').hidden=true;$('#camera').classList.add('live');$('#camera').title='点击关闭摄像头';
   use(mode);await video.play()
  }catch(e){
   if(token!==attempt)return;
   stop();status(e.name==='NotAllowedError'?'未授权':'未连接');message(e.name==='NotAllowedError'?'请在浏览器中允许摄像头':'未连接到摄像头，请检查设备后重试')
  }finally{if(token===attempt)requesting=false}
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
 return {toggle,use,run,stop,get preparing(){return requesting||!!stream&&!detector},get progress(){return progress()},get enabled(){return !!stream},get ready(){return !!detector},load}
})();
window.addEventListener('pagehide',vision.stop)
