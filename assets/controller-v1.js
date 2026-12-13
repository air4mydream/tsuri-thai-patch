'use strict';
(()=>{
const guide=document.getElementById('pad-guide');
if(!guide)return;

const $=q=>guide.querySelector(q),all=q=>[...guide.querySelectorAll(q)];
const icons={
 reel:'M20 9a8 8 0 1 0-.4 7 M20 3v6h-6 M15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
 rod:'M3 21L16 5Q20 1 21 5V12Q21 15 18 13M7 18l2 2 2-2-2-2M4 16l3 3',
 lure:'M3 13Q11 2 19 9L21 6L20 14L17 12Q9 17 3 13ZM8 11h.3M10 15v3q3 5 5 0',
 plus:'M12 4v16M4 12h16',minus:'M4 12h16',menu:'M3 5h18M3 12h18M3 19h18',
 vibrate:'M8 4h8v16H8zM4 7q-3 5 0 10M20 7q3 5 0 10', cast:'M3 21L9 8Q13 1 21 5M11 12Q15 7 20 10M17 7l3 3-4 1',
 stop:'M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M10 9v6M14 9v6',fast:'M3 5l8 7-8 7zM13 5l8 7-8 7z',
 ok:'M4 12l5 5L20 6',back:'M9 5l-6 6 6 6M3 11h12q6 0 6 6v2'
};
const svg=(path,color='currentColor',w=22,sw=1.9)=>'<svg width="'+w+'" height="'+w+'" viewBox="0 0 24 24" stroke="'+color+'" stroke-width="'+sw+'" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
const names={pad:'ปุ่มทิศทาง',start:'START',select:'SELECT',A:'A',B:'B'};
const preference=matchMedia('(prefers-reduced-motion: reduce)');
let reduced=preference.matches;
let inView=false,frame=0;
let mode='cast',idx=0,playing=!reduced,items=[],duration=5200,epoch=performance.now(),lastTime=0,freeze=false;
const stages={
 menu:[
 ['menu','เลือกโหมด',['select'],'ที่หน้าไตเติ้ล กด SELECT เพื่อสลับระหว่าง START กับ CONTINUE'],
 ['fast','เริ่มเกม',['start'],'ที่หน้าไตเติ้ล เลือกเริ่มเกมแล้วกด START'],
 ['menu','เลือกตัวอักษร',['pad'],'เลื่อนเคอร์เซอร์ไปยังตัวอักษรที่ต้องการเมื่อใส่ชื่อทีมหรือรหัสผ่าน'],
 ['ok','ใส่ตัวอักษร',['A'],'กด A ใส่ตัวอักษรทีละตัว เมื่อตั้งชื่อทีมเสร็จ เลือก “จบ” แล้วกด A']],
 cast:[
 ['menu','เลือกจุดตกปลา',['pad'],'เลื่อนเรือบนแผนที่ไปยังบริเวณที่ต้องการตกปลา'],
 ['ok','เข้าจุดตกปลา',['start'],'กด START เมื่อเรืออยู่ตรงจุดที่ต้องการบนแผนที่'],
 ['lure','เปลี่ยนสายและเหยื่อ',['select'],'กด SELECT เพื่อเปิดรายการสายและเหยื่อ แล้วใช้ปุ่มทิศทางเลือก'],
 ['ok','ยืนยันอุปกรณ์',['A'],'กด A เปิดรายการและยืนยันตัวเลือก เมื่อเลือกครบแล้วกด SELECT เพื่อปิดเมนู'],
 ['rod','บังคับเรือ',['pad'],'ขยับเรือไปทางซ้ายหรือขวาระหว่างรอปลากินเหยื่อ',[3,1]],
 ['back','ย้ายจุดตกปลา',['start'],'กด START ขณะรอปลาเพื่อกลับแผนที่ หากเข้าจุดท่าเรือจะกลับไปชั่งปลา']],
 fight:[
 ['rod','ยกคันเบ็ด',['pad'],'เมื่อปลาติดเบ็ด กดลงเพื่อยกคันเบ็ด แล้วปล่อยเพื่อให้คันลดลง',[2]],
 ['reel','กรอสาย',['pad','B'],'กดลงพร้อมกับ B แล้วปล่อยทั้งสองปุ่ม ทำซ้ำเป็นช่วง ๆ ดูระยะสายที่มุมขวาบน',[2]],
 ['stop','ผ่อนแรง',['B'],'เมื่อเกจเริ่มเหลือง ให้พักการกรอและปล่อยปุ่มลง รอให้เกจกลับเป็นสีฟ้าก่อนดึงต่อ']]
};
function key(k){return '<kbd class="'+(k==='pad'?'thai':'')+'">'+names[k]+'</kbd>'}
function on(el,v){el.classList.toggle('on',v);el.setAttribute('aria-pressed',v)}
function draw(){
 items=stages[mode];
 all('.mode').forEach(e=>on(e,e.dataset.mode===mode));
 $('#list').innerHTML=items.map(([id,title,keys,how,dirs])=>'<button class="row"><span class="desc"><span class="icon">'+svg(icons[id])+'</span>'+title+'</span><span class="key">'+(dirs?'<kbd class="arrow" aria-label="'+dirs.map(i=>['ขึ้น','ขวา','ลง','ซ้าย'][i]).join(' หรือ ')+'">'+dirs.map(i=>'↑→↓←'[i]).join(' ')+'</kbd>'+(id==='reel'?' + '+key('B'):''):(id==='stop'?'ปล่อย ':id==='reel'?'รัว ':'')+keys.map(key).join(''))+'</span></button>').join('');
 all('.row').forEach((e,i)=>e.onclick=()=>choose(i));
 all('[data-key]').forEach(el=>{
  const key=el.dataset.key, valid=items.some(i=>i[2].includes(key));
  el.style.cursor=valid?'pointer':'default';el.setAttribute('tabindex',valid?'0':'-1');el.setAttribute('aria-disabled',!valid);
  el.onclick=()=>{let options=items.map((i,n)=>i[2].includes(key)?n:-1).filter(n=>n>=0);if(options.length)choose(options[(options.indexOf(idx)+1)%options.length])};
  el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.onclick()}};
 });
 mark();
}
function mark(){
 epoch=performance.now();freeze=false;
 const [id,title,keys,how]=items[idx];
 $('#counter').textContent=String(idx+1).padStart(2,'0')+' / '+String(items.length).padStart(2,'0');
 $('#what').textContent=title;$('#how').textContent=how;
 all('.row').forEach((e,i)=>on(e,i===idx));
 all('[data-key]').forEach(e=>e.classList.toggle('lit',keys.includes(e.dataset.key)));
 $('#auto').innerHTML=playing?svg('M8 5V19M16 5V19','currentColor',19,4)+'หยุดสาธิต':svg('M7 4L19 12L7 20Z','currentColor',19,2.5)+'เล่นสาธิต';
 motion(0);
 schedule();
}
function choose(n){playing=false;idx=(n+items.length)%items.length;mark()}
$('#auto').onclick=()=>{playing=!playing;mark();freeze=!playing;if(freeze){motion(0)}};
$('#back').onclick=()=>choose(idx-1);$('#next').onclick=()=>choose(idx+1);
all('.mode').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;idx=0;draw()});
const dir=[0,1,2,3].map(i=>$('.dir'+i));
function motion(t){
 const dirs=items[idx][4]||[0,1,2,3];
 const peak=items[idx][0]==='stop'?0:Math.max(0,Math.sin(t*Math.PI/(items[idx][0]==='reel'?245:640)));
 guide.style.setProperty('--phase',playing?Math.min(1,t/duration):0);
 dir.forEach((e,i)=>{e.style.filter=items[idx][2].includes('pad')&&dirs[(Math.floor(t/630)%dirs.length)]===i&& (mode!=='fight'||(items[idx][0]==='reel'?peak>.1||t===0:t%1600<900))?'brightness(2.6)':''});
 all('.lit .halo').forEach(e=>{e.style.strokeWidth=7+peak*2;e.style.strokeOpacity=1});
 all('.tap').forEach(e=>e.setAttribute('transform','translate(0 '+(e.closest('.lit')?peak*4:0)+')'));
}
function schedule(){
 if(!frame && guide.open && inView && !document.hidden && !freeze && (playing||!reduced)){
   frame=requestAnimationFrame(animate);
 }
}
function animate(now){
 frame=0;
 if(!guide.open||!inView||document.hidden||freeze)return;
 if(now-lastTime>30){
   if(playing&&now-epoch>=duration){idx=(idx+1)%items.length;mark()}
   const elapsed=Math.max(0,now-epoch);
   if(!reduced)motion(elapsed);
   if(!playing && elapsed>=duration){motion(0);return}
   lastTime=now;
 }
 schedule();
}
function resume(){if(guide.open&&inView&&!document.hidden){epoch=performance.now();schedule()}}
guide.addEventListener('toggle',resume);
document.addEventListener('visibilitychange',resume);
preference.addEventListener('change',e=>{reduced=e.matches;if(reduced)playing=false;mark()});
if('IntersectionObserver' in window){
 const observer=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;resume()});
 observer.observe($('.scene'));
}else{inView=true}
draw();
function openLinkedGuide(){
 if(location.hash==='#pad-guide')guide.open=true;
}
openLinkedGuide();
window.addEventListener('hashchange',openLinkedGuide);
})();
