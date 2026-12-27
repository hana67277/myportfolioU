import './style.css';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
const framesManifest = await fetch('/assets/frames.json').then(r => r.json());

gsap.registerPlugin(ScrollTrigger);
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const WALL = '#FBBD21';
const frames = framesManifest.frames;
const asset = (url) => url;

async function loadImage(src) {
  const image = new Image(); image.src = src;
  if (image.decode) await image.decode(); else await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;});
  return image;
}

class GazeCanvas {
  constructor(canvas, zoom=1) {
    this.canvas=canvas; this.ctx=canvas.getContext('2d',{alpha:false}); this.zoom=zoom;
    this.images=[]; this.center=null; this.target=0; this.current=0; this.lastDraw=-1; this.facePoint={x:.5,y:.34}; this.lastPointer=0; this.auto=true; this.autoTime=0; this.ready=false;
    this.resize=()=>this.setSize(); window.addEventListener('resize',this.resize); this.setSize();
  }
  async init(){
    const all=await Promise.all(frames.map(async f=>({meta:f,img:await loadImage(f.file)})));
    this.images=all; this.center=await loadImage(framesManifest.center); this.angleLookup=Array.from({length:720},(_,i)=>this.closest(i*.5)); this.ready=true; this.draw();
  }
  setSize(){const dpr=Math.min(devicePixelRatio||1,2);this.w=this.canvas.clientWidth||innerWidth;this.h=this.canvas.clientHeight||innerHeight;this.canvas.width=Math.round(this.w*dpr);this.canvas.height=Math.round(this.h*dpr);this.ctx.setTransform(dpr,0,0,dpr,0,0);this.draw();}
  point(){if(this.zoom===1){const scale=this.h/267;const imageW=358*scale;const left=(this.w-imageW)/2+Math.min(90,this.w*.06);return{x:left+179*scale,y:90*scale};}return{x:this.w*.5,y:this.h*.36};}
  setPointer(x,y){this.lastPointer=performance.now();this.auto=false;const p=this.point();const dx=x-p.x,dy=y-p.y;const dist=Math.hypot(dx/this.w,dy/this.h);if(dist<.12){this.centerMode=true;return;}this.centerMode=false;this.target=(Math.atan2(dy,dx)*180/Math.PI+360)%360;}
  setScrollDown(on){if(on){this.centerMode=false;this.target=90;}}
  closest(angle){let best=this.images[0],delta=999;for(const f of this.images){if(f.meta.angle===null)continue;let d=Math.abs(((f.meta.angle-angle+540)%360)-180);if(d<delta){delta=d;best=f;}}return best;}
  lookup(angle){return this.angleLookup?.[Math.round((((angle%360)+360)%360)*2)%720]||this.closest(angle);}
  draw(){if(!this.ready)return;const c=this.ctx,w=this.w,h=this.h;c.fillStyle=WALL;c.fillRect(0,0,w,h);const image=this.zoom===1?null:null;const p=this.point();let selected=this.center;
    if(!this.centerMode){const f=this.lookup(this.current);selected=f?.img||this.center;}
    const naturalW=selected.width,naturalH=selected.height;
    if(this.zoom===1){const scale=h/267;const dw=naturalW*scale,dh=naturalH*scale;const x=(w-dw)/2+Math.min(90,w*.06);c.drawImage(selected,x,0,dw,dh);}else{const s=Math.max(w/naturalW,h/naturalH)*1.75;const dw=naturalW*s,dh=naturalH*s;c.save();c.beginPath();c.arc(w/2,h/2,Math.min(w,h)/2,0,Math.PI*2);c.clip();c.drawImage(selected,(w-dw)/2,(h-dh)*.32,dw,dh);c.restore();}
  }
  tick(dt=1/60){if(!this.ready)return null;if(this.auto&&this.lastPointer===0){this.autoTime+=dt;this.target=(270+Math.sin(this.autoTime*.32)*150+360)%360;}let diff=((this.target-this.current+540)%360)-180;diff*=.16;const max=420*dt;diff=Math.max(-max,Math.min(max,diff));this.current=(this.current+diff+360)%360;const frame=this.centerMode?null:this.lookup(this.current);this.draw();return frame?.meta.sourceFrame??'center';}
  destroy(){window.removeEventListener('resize',this.resize);}
}

const heroCanvas=new GazeCanvas(document.querySelector('.hero-avatar'));
const contactCanvas=new GazeCanvas(document.querySelector('.contact-avatar'),1.7);
await Promise.all([heroCanvas.init(),contactCanvas.init()]);

// Mouse gaze: both canvases use the same target and draw exactly one fully opaque still per tick.
let pointer={x:innerWidth*.5,y:innerHeight*.35};
window.addEventListener('pointermove',e=>{pointer={x:e.clientX,y:e.clientY};heroCanvas.setPointer(e.clientX,e.clientY);const rect=document.querySelector('.contact-avatar').getBoundingClientRect();contactCanvas.setPointer((e.clientX-rect.left)/rect.width*contactCanvas.w,(e.clientY-rect.top)/rect.height*contactCanvas.h);});

// Deterministic 60fps movement test; logged once so frame stepping can be inspected in DevTools.
function runTrackingTest(){const saved={current:heroCanvas.current,target:heroCanvas.target,centerMode:heroCanvas.centerMode,auto:heroCanvas.auto};heroCanvas.current=0;heroCanvas.target=180;heroCanvas.centerMode=false;heroCanvas.auto=false;const rows=[];for(let i=0;i<60;i++){const frame=heroCanvas.tick(1/60);rows.push({tick:i,frame});}heroCanvas.current=saved.current;heroCanvas.target=saved.target;heroCanvas.centerMode=saved.centerMode;heroCanvas.auto=saved.auto;heroCanvas.draw();console.info('[Hana gaze test] 60 calls to render tick at exactly 1/60s, 180° turn:',rows.map(r=>r.frame).join(' → '));return rows;}
window.runTrackingTest=runTrackingTest;runTrackingTest();

let lenis;
if(!reduced){lenis=new Lenis({duration:1.15,smoothWheel:true,wheelMultiplier:.85});lenis.on('scroll',ScrollTrigger.update);gsap.ticker.add(t=>lenis.raf(t*1000));gsap.ticker.lagSmoothing(0);}

if(!reduced){
  gsap.from('.hero-copy > *',{y:35,opacity:0,duration:1,stagger:.12,ease:'power3.out',delay:.2});
  gsap.from('.nav-pill',{y:-20,opacity:0,duration:.8,ease:'power3.out'});
  gsap.to('.about',{y:0,scrollTrigger:{trigger:'.about',start:'top bottom',end:'top top',scrub:true}});
  const words=gsap.utils.toArray('.statement span');
  ScrollTrigger.create({trigger:'.about-pin',start:'top top+=8%',end:'bottom bottom',pin:true,scrub:true,onUpdate:self=>{words.forEach((word,i)=>word.classList.toggle('is-lit',self.progress>(i+0.25)/words.length));}});
  gsap.utils.toArray('.skill-track').forEach((el,i)=>gsap.to(el,{x:i%2===0?'12vw':'-12vw',ease:'none',scrollTrigger:{trigger:'.skills',start:'top bottom',end:'bottom top',scrub:1}}));
  const rail=document.querySelector('.project-rail');
  const railDistance=()=>Math.max(0,rail.scrollWidth-innerWidth*.84);
  gsap.to(rail,{x:()=>-railDistance(),ease:'none',scrollTrigger:{trigger:'.work',start:'top top',end:()=>`+=${railDistance()+innerWidth*.65}`,pin:'.work-sticky',scrub:1,invalidateOnRefresh:true}});
  gsap.to('.work-progress b',{width:'100%',ease:'none',scrollTrigger:{trigger:'.work',start:'top top',end:'bottom bottom',scrub:true}});
  gsap.to('.timeline-line i',{height:'100%',ease:'none',scrollTrigger:{trigger:'.timeline',start:'top 70%',end:'bottom 60%',scrub:true}});
  gsap.from('.timeline-row',{x:45,opacity:0,stagger:.18,duration:.8,ease:'power3.out',scrollTrigger:{trigger:'.timeline',start:'top 75%'}});
  gsap.from('.contact-avatar-wrap',{scale:.55,opacity:0,duration:1.1,ease:'elastic.out(1,.65)',scrollTrigger:{trigger:'.contact',start:'top 60%'}});
  ScrollTrigger.create({trigger:'.hero',start:'top top',end:'bottom top',onUpdate:self=>heroCanvas.setScrollDown(self.progress>.08)});
}else{
  document.querySelectorAll('.statement span').forEach(w=>w.classList.add('is-lit'));
  document.querySelectorAll('.timeline-row').forEach(r=>{r.style.opacity=1;r.style.transform='none';});
}

// Custom cursor: light on the yellow wall, dark over cream sections.
const dot=document.querySelector('.cursor-dot'),ring=document.querySelector('.cursor-ring');let mx=innerWidth/2,my=innerHeight/2,rx=mx,ry=my;
window.addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY;});
function cursorLoop(){rx+=(mx-rx)*.22;ry+=(my-ry)*.22;dot.style.left=mx+'px';dot.style.top=my+'px';ring.style.left=rx+'px';ring.style.top=ry+'px';const under=document.elementFromPoint(mx,my);const cream=under?.closest('.section-cream');dot.style.background=cream?'#2A1C15':'#fff';ring.style.borderColor=cream?'rgba(42,28,21,.8)':'rgba(255,255,255,.9)';requestAnimationFrame(cursorLoop);}if(!reduced)cursorLoop();
document.querySelectorAll('a,.button').forEach(a=>{a.addEventListener('mouseenter',()=>ring.classList.add('is-link'));a.addEventListener('mouseleave',()=>ring.classList.remove('is-link'));});

// Render loop uses a fixed simulation step and paints one opaque image each tick.
let last=performance.now(),acc=0;const STEP=1/60;function loop(now){const elapsed=Math.min((now-last)/1000,.1);last=now;acc+=elapsed;while(acc>=STEP){heroCanvas.tick(STEP);contactCanvas.target=heroCanvas.target;contactCanvas.centerMode=heroCanvas.centerMode;contactCanvas.current=heroCanvas.current;contactCanvas.tick(STEP);acc-=STEP;}requestAnimationFrame(loop);}requestAnimationFrame(loop);
window.addEventListener('load',()=>ScrollTrigger.refresh());
