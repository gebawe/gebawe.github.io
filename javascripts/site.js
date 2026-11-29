document.getElementById('yr').textContent=new Date().getFullYear();

/* nav scrolled state */
const nav=document.getElementById('nav');
addEventListener('scroll',()=>nav.classList.toggle('scrolled',scrollY>20));

/* mobile menu */
const menu=document.getElementById('menu'),tog=document.getElementById('navToggle');
tog.addEventListener('click',()=>menu.classList.toggle('open'));
menu.addEventListener('click',e=>{if(e.target.tagName==='A')menu.classList.remove('open')});

/* scroll-spy */
const navlinks=[...document.querySelectorAll('.nav-links a')];
const sections=navlinks.map(a=>document.querySelector(a.getAttribute('href')));
const spy=new IntersectionObserver(es=>{es.forEach(en=>{if(en.isIntersecting){
  const id='#'+en.target.id;navlinks.forEach(a=>a.classList.toggle('active',a.getAttribute('href')===id));
}})},{rootMargin:'-45% 0px -50% 0px'});
sections.forEach(s=>s&&spy.observe(s));

/* reveal on scroll */
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
if(!reduce){
  const ro=new IntersectionObserver(es=>{es.forEach(en=>{if(en.isIntersecting){en.target.classList.add('in');ro.unobserve(en.target)}})},{threshold:.12});
  document.querySelectorAll('.reveal').forEach(el=>{
    el.classList.add('reveal-pending');
    ro.observe(el);
  });
}

/* portfolio filter */
const grid=document.getElementById('grid');
document.getElementById('filters').addEventListener('click',e=>{
  const b=e.target.closest('.filter');if(!b)return;
  document.querySelectorAll('.filter').forEach(f=>f.classList.remove('active'));
  b.classList.add('active');const f=b.dataset.f;
  grid.querySelectorAll('.card').forEach(c=>{
    c.style.display=(f==='all'||c.dataset.cat.includes(f))?'':'none';
  });
});

/* click-to-load video (keeps initial page light) */
grid.addEventListener('click',e=>{
  const m=e.target.closest('.media[data-video]');if(!m||m.dataset.loaded)return;
  m.dataset.loaded=1;
  const v=document.createElement('video');
  v.src=m.dataset.video;v.controls=true;v.autoplay=true;v.playsInline=true;v.preload='auto';
  m.querySelectorAll('.playbtn,.det').forEach(x=>x.remove());
  m.appendChild(v);
});
/* render images that aren't videos */
grid.querySelectorAll('.media[data-img]').forEach(m=>{
  const img=document.createElement('img');img.src=m.dataset.img;img.alt='';m.prepend(img);
});

/* ---------- LiDAR / BEV sweep hero ---------- */
(function(){
  const cv=document.getElementById('lidar'),ctx=cv.getContext('2d');
  let W,H,cx,cy,pts=[],raf,ang=0,DPR=Math.min(devicePixelRatio||1,2);
  const C={cyan:'#3DD4C8',blue:'#5AA9FF',mag:'#C961DE',lime:'#9BE564',amber:'#FFC857'};
  const palette=[C.cyan,C.cyan,C.cyan,C.blue,C.lime,C.amber,C.mag];
  function size(){
    W=cv.clientWidth;H=cv.clientHeight;cv.width=W*DPR;cv.height=H*DPR;
    ctx.setTransform(DPR,0,0,DPR,0,0);
    cx=W*0.66;cy=H*0.5;seed();
  }
  function seed(){
    pts=[];const n=Math.min(220,Math.round(W*H/7000));
    const R=Math.max(W,H)*0.62;
    for(let i=0;i<n;i++){
      const a=Math.random()*Math.PI*2,r=Math.pow(Math.random(),.7)*R;
      pts.push({a,r,c:palette[(Math.random()*palette.length)|0],b:0});
    }
  }
  function ring(r){ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.strokeStyle='rgba(38,53,74,.55)';ctx.lineWidth=1;ctx.stroke();}
  function grid(){
    ctx.strokeStyle='rgba(30,42,58,.45)';ctx.lineWidth=1;const s=46;
    for(let x=(cx%s);x<W;x+=s){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
    for(let y=(cy%s);y<H;y+=s){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
  }
  function ego(){
    ctx.save();ctx.translate(cx,cy);
    ctx.fillStyle=C.cyan;ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(7,8);ctx.lineTo(0,4);ctx.lineTo(-7,8);ctx.closePath();ctx.fill();
    ctx.shadowColor=C.cyan;ctx.shadowBlur=14;ctx.fill();ctx.restore();
  }
  function frame(){
    ctx.clearRect(0,0,W,H);
    grid();
    const maxR=Math.max(W,H)*0.6;
    for(let i=1;i<=5;i++)ring(maxR*i/5);
    // sweep wedge
    const span=0.42;
    ctx.save();ctx.translate(cx,cy);ctx.rotate(ang);
    const grd=ctx.createLinearGradient(0,0,maxR,0);
    grd.addColorStop(0,'rgba(61,212,200,.18)');grd.addColorStop(1,'rgba(61,212,200,0)');
    ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,maxR,-span,0);ctx.closePath();ctx.fillStyle=grd;ctx.fill();
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(maxR*Math.cos(0),maxR*Math.sin(0));
    ctx.strokeStyle='rgba(61,212,200,.5)';ctx.lineWidth=1.5;ctx.stroke();
    ctx.restore();
    // points
    for(const p of pts){
      let d=(ang-p.a)%(Math.PI*2);if(d<0)d+=Math.PI*2;
      if(d<0.18)p.b=1;else p.b*=0.985;
      const x=cx+Math.cos(p.a)*p.r,y=cy+Math.sin(p.a)*p.r;
      const al=0.1+p.b*0.85;
      ctx.beginPath();ctx.arc(x,y,p.b>0.5?2.4:1.5,0,Math.PI*2);
      ctx.fillStyle=p.c;ctx.globalAlpha=al;ctx.fill();ctx.globalAlpha=1;
    }
    ego();
    ang+=0.0065;if(ang>Math.PI*2)ang-=Math.PI*2;
    raf=requestAnimationFrame(frame);
  }
  function staticFrame(){
    ctx.clearRect(0,0,W,H);grid();const maxR=Math.max(W,H)*0.6;
    for(let i=1;i<=5;i++)ring(maxR*i/5);
    for(const p of pts){const x=cx+Math.cos(p.a)*p.r,y=cy+Math.sin(p.a)*p.r;
      ctx.beginPath();ctx.arc(x,y,1.6,0,Math.PI*2);ctx.fillStyle=p.c;ctx.globalAlpha=.4;ctx.fill();ctx.globalAlpha=1;}
    ego();
  }
  size();addEventListener('resize',()=>{cancelAnimationFrame(raf);size();reduce?staticFrame():frame();});
  reduce?staticFrame():frame();
})();
