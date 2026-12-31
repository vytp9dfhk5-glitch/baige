// 120 拍，所有音符与判定共用同一时间轴
const music=(()=>{
 let ac,bus,muted=false,next=0,start=0,mode=-1,base=0;
 function unlock(){
 if(!window.AudioContext)return;
 if(!ac){ac=new AudioContext();bus=ac.createGain();bus.gain.value=muted?0:.56;bus.connect(ac.destination)}
 if(ac.state==='suspended')ac.resume().catch(()=>{})
 }
 function tone(freq,time,len,vol,wave='sine',drop=1){
 if(!ac||muted||ac.state!=='running')return;
 time=Math.max(time,ac.currentTime);
 let note=ac.createOscillator(),env=ac.createGain();
 note.type=wave;note.frequency.setValueAtTime(freq,time);note.frequency.exponentialRampToValueAtTime(freq*drop,time+len*.8);
 env.gain.setValueAtTime(.0001,time);env.gain.linearRampToValueAtTime(vol,time+.008);env.gain.exponentialRampToValueAtTime(.0001,time+len);
 note.connect(env).connect(bus);note.start(time);note.stop(time+len+.02)
 }
 const hz=i=>440*2**((i-69)/12);
 function begin(id,epoch){mode=id;next=0;base=epoch;start=(ac?.currentTime||0)-(performance.now()-base)/1000}
 function tick(){
 if(mode<0||!ac||ac.state!=='running')return;
 let now=ac.currentTime,elapsed=(performance.now()-base)/1000;
 if(Math.abs(now-start-elapsed)>.06)start=now-elapsed;
 while(next<132&&next*.25<elapsed+.12){
 let n=next++-12,t=start+(n+12)*.25;
 if(t<now-.07)continue;
 if(n<0){if(n%4===0)tone(850,t,.13,.16);continue}
 if(n%2===0){tone(n%4===0?172:242,t,.25,.42,'sine',.31);tone(520,t,.078,.11,'triangle',.44)}
 if(n%4===3||n%8===2)tone(1260,t,.07,.055,'triangle',.65);
 let root=[48,53,45,43,48,45,50,43][(n>>3)%8];
 if(!(n%4))tone(hz(root),t,.55,.2,'triangle');
 const seq=[[0,2,4,2,3,5,4,1,2,4,6,5,4,1,3,2],[5,3,1,4,2,0,2,3,4,6,4,5,2,4,3,1],[0,3,2,4,5,2,6,4,3,5,2,1,4,3,1,2]][mode];
 if(n%8!==7&&n%8!==1){
 const f=hz([60,62,64,67,69,72,74,76][seq[n%16]+((n>>4)%2)]);
 tone(f,t,.34,.15,'triangle');tone(f*2,t,.25,.058);tone(f*3.003,t,.12,.02)
 }}
 }
 function ping(high=true){if(ac){tone(high?980:645,ac.currentTime,.26,.17);tone(high?1470:860,ac.currentTime+.058,.19,.085)}}
 function toggle(){unlock();muted=!muted;if(bus)bus.gain.value=muted?0:.56;$('#sound').classList.toggle('mute',muted);$('#sound').title=muted?'开启声音':'关闭声音';$('#sound').setAttribute('aria-label',$('#sound').title);ping()}
 return {unlock,begin,tick,ping,toggle,stop(){mode=-1}}
})();
