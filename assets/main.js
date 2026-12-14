/* =========================================================
   Green Powers — site behaviour v4
   GSAP + ScrollTrigger + SplitText + ScrambleText + DrawSVG + Lenis
   Everything degrades gracefully if the CDN libraries fail.
   ========================================================= */
(function(){
'use strict';
if('scrollRestoration' in history) history.scrollRestoration='manual';

var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
var hasG = typeof window.gsap !== 'undefined';
var $ = function(s,c){return (c||document).querySelector(s);};
var $$ = function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s));};

/* ---------------- page transition ---------------- */
function buildPT(){
  var pt=document.createElement('div');pt.className='pt cover';
  for(var i=0;i<6;i++) pt.appendChild(document.createElement('i'));
  document.body.appendChild(pt);return pt;
}
var pt = buildPT();
function ptIn(){
  if(!hasG||reduce){pt.classList.remove('cover');$$('i',pt).forEach(function(i){i.style.transform='scaleY(0)';});return;}
  gsap.set($$('i',pt),{scaleY:1,transformOrigin:'top'});
  pt.classList.remove('cover');
  gsap.to($$('i',pt),{scaleY:0,duration:.7,ease:'power3.inOut',stagger:.05,delay:.05});
}
function ptOut(href){
  if(!hasG||reduce){location.href=href;return;}
  gsap.set($$('i',pt),{transformOrigin:'bottom'});
  gsap.to($$('i',pt),{scaleY:1,duration:.5,ease:'power3.inOut',stagger:.04,onComplete:function(){location.href=href;}});
}
document.addEventListener('click',function(e){
  var a=e.target.closest('a');
  if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||a.target==='_blank'||a.hasAttribute('download'))return;
  var href=a.getAttribute('href');
  if(!href||href.charAt(0)==='#'||/^(mailto|tel|https?:|javascript)/i.test(href))return;
  if(href.indexOf('.html')===-1&&href!=='/'&&href!=='./')return;
  e.preventDefault();ptOut(href);
});
window.addEventListener('pageshow',function(e){if(e.persisted){$$('i',pt).forEach(function(i){i.style.transform='scaleY(0)';});}});

document.addEventListener('DOMContentLoaded',init);

function init(){
  window.scrollTo(0,0);
  var bg=document.createElement('div');bg.className='bp-grid';document.body.prepend(bg);

  /* ---------- smooth scroll ---------- */
  var lenis=null;
  if(hasG&&window.Lenis&&!reduce){
    lenis=new Lenis({duration:1.15,smoothWheel:true});
    if(window.ScrollTrigger){lenis.on('scroll',ScrollTrigger.update);}
    gsap.ticker.add(function(t){lenis.raf(t*1000);});
    gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach(function(a){a.addEventListener('click',function(e){var id=a.getAttribute('href');if(id.length>1&&$(id)){e.preventDefault();lenis.scrollTo(id,{offset:-70});}});});
  }
  window.__lenis=lenis;

  /* ---------- nav ---------- */
  var nav=$('#nav'),lastY=0;
  function onScroll(){
    var y=window.scrollY;
    if(nav){nav.classList.toggle('scrolled',y>20);nav.classList.toggle('hide',y>lastY&&y>400&&!document.body.classList.contains('drawer-open'));}
    lastY=y;
  }
  window.addEventListener('scroll',onScroll,{passive:true});onScroll();

  /* ---------- drawer ---------- */
  var burger=$('#burger'),drawer=$('#mobileDrawer');
  function setDrawer(open){
    drawer.classList.toggle('open',open);document.body.classList.toggle('drawer-open',open);
    burger&&burger.setAttribute('aria-expanded',open);
    if(lenis){open?lenis.stop():lenis.start();}
    document.documentElement.style.overflow=open?'hidden':'';
    if(open&&hasG&&!reduce){gsap.fromTo($$('.mobile-drawer>a, .drawer-subrow, .drawer-foot'),{y:40,opacity:0},{y:0,opacity:1,duration:.7,stagger:.05,ease:'power3.out',delay:.2});}
  }
  if(burger&&drawer){
    burger.addEventListener('click',function(){setDrawer(!drawer.classList.contains('open'));});
    var mc=$('.m-close',drawer);mc&&mc.addEventListener('click',function(){setDrawer(false);});
    document.addEventListener('keydown',function(e){if(e.key==='Escape')setDrawer(false);});
  }

  /* ---------- FAQ ---------- */
  $$('.faq-q').forEach(function(q){
    q.setAttribute('role','button');q.setAttribute('tabindex','0');
    var t=function(){var it=q.parentElement;it.classList.toggle('open');q.setAttribute('aria-expanded',it.classList.contains('open'));setTimeout(function(){window.ScrollTrigger&&ScrollTrigger.refresh();},550);};
    q.addEventListener('click',t);q.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();t();}});
  });

  /* ---------- map / city rows ---------- */
  var pins=$$('.map-pin');
  $$('.city-row').forEach(function(r,i){r.addEventListener('mouseenter',function(){$$('.city-row').forEach(function(x){x.classList.remove('active');});r.classList.add('active');pins.forEach(function(p,j){p.classList.toggle('active',i===j);});});});

  /* ---------- tilt ---------- */
  if(matchMedia('(hover:hover)').matches&&!reduce){
    $$('[data-tilt]').forEach(function(c){
      c.addEventListener('mousemove',function(e){var r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;c.style.transform='perspective(900px) rotateY('+(x*6)+'deg) rotateX('+(-y*6)+'deg)';});
      c.addEventListener('mouseleave',function(){c.style.transform='';});
    });
  }

  carousel();
  forms();
  /* fit footer wordmark exactly to container width */
  var fbw=$('.foot-big');
  if(fbw){fbw.innerHTML='<span class="fbi" style="display:inline-block">'+fbw.innerHTML+'</span>';var fbi=fbw.firstChild;
    var fit=function(){fbw.style.fontSize='100px';var w=fbw.clientWidth,iw=fbi.getBoundingClientRect().width;if(iw)fbw.style.fontSize=(100*w/iw*0.99).toFixed(1)+'px';};
    fit();window.addEventListener('resize',fit);window.addEventListener('load',fit);document.fonts&&document.fonts.ready.then(fit);window.__fitFoot=fit;}

  if(!hasG||!window.ScrollTrigger||reduce){fallbackReveal();counters(false);ptIn();return;}

  gsap.registerPlugin(ScrollTrigger);
  ['SplitText','ScrambleTextPlugin','DrawSVGPlugin','CustomEase'].forEach(function(p){if(window[p])gsap.registerPlugin(window[p]);});
  document.documentElement.classList.add('gsap-on');
  var ease=window.CustomEase?CustomEase.create('gp','0.19,1,0.22,1'):'expo.out';

  ptIn();

  /* ---------- hero blueprint draw ---------- */
  var hx=$('.hx');
  if(hx){
    var paths=$$('.hx-svg path, .hx-svg line, .hx-svg circle, .hx-svg rect',hx);
    if(window.DrawSVGPlugin){gsap.from(paths,{drawSVG:'0%',duration:2.4,ease:'power2.inOut',stagger:{each:.03,from:'center'},delay:.3});}
    else{gsap.from(paths,{opacity:0,duration:1.5,stagger:.02});}
    gsap.to('.hx-svg',{yPercent:18,ease:'none',scrollTrigger:{trigger:hx,start:'top top',end:'bottom top',scrub:true}});
    gsap.from('.hx-pill, .hx .lead, .hx .sub, .hx-actions, .scroll-cue, .hx-meta',{y:24,opacity:0,duration:1.2,ease:ease,stagger:.08,delay:.65});
  }

  /* ---------- split headlines ---------- */
  var heads=$$('.hx h1, .page-hero h1, .section-head h2, .statement h2, .cta-panel h2, .proc-step h2, .fp-head h2, .two-col h2');
  heads.forEach(function(h){
    if(!window.SplitText){gsap.from(h,{y:40,opacity:0,duration:1.1,ease:ease,scrollTrigger:{trigger:h,start:'top 88%'}});return;}
    var st=new SplitText(h,{type:'lines,words',linesClass:'split-line'});
    var inHero=h.closest('.hx,.page-hero');
    gsap.from(st.words,{yPercent:110,duration:1.15,ease:ease,stagger:.025,delay:inHero?.35:0,
      scrollTrigger:inHero?null:{trigger:h,start:'top 88%'}});
  });
  gsap.from('.page-hero .crumb, .page-hero .eyebrow, .page-hero .lead',{y:20,opacity:0,duration:1,ease:ease,stagger:.08,delay:.5});

  /* ---------- scramble mono labels ---------- */
  if(window.ScrambleTextPlugin){
    $$('.tag, .proc-step .n, .fp-card .num, .scroll-cue span, .imp .lbl, .c4 .k').forEach(function(el){
      var txt=el.textContent;
      ScrollTrigger.create({trigger:el,start:'top 92%',once:true,onEnter:function(){gsap.to(el,{duration:1,scrambleText:{text:txt,chars:'01<>/#GPW',speed:.5,revealDelay:.15}});}});
    });
  }

  /* ---------- reveal ---------- */
  $$('.reveal').forEach(function(el){
    gsap.fromTo(el,{y:40,opacity:0},{y:0,opacity:1,duration:1.2,ease:ease,scrollTrigger:{trigger:el,start:'top 90%'}});
  });
  $$('.reveal-stagger').forEach(function(g){
    gsap.fromTo($$('.rs-child',g),{y:50,opacity:0},{y:0,opacity:1,duration:1.1,ease:ease,stagger:.08,scrollTrigger:{trigger:g,start:'top 88%'}});
  });
  $$('.prod-photo img, .photo-banner img').forEach(function(img){
    gsap.fromTo(img,{scale:1.18},{scale:1,ease:'none',scrollTrigger:{trigger:img.parentElement,start:'top bottom',end:'bottom top',scrub:true}});
  });
  $$('.prod-photo, .photo-banner').forEach(function(f){
    gsap.fromTo(f,{clipPath:'inset(12% 12% 12% 12%)'},{clipPath:'inset(0% 0% 0% 0%)',duration:1.4,ease:ease,scrollTrigger:{trigger:f,start:'top 88%'}});
  });

  /* ---------- process (sticky steps) ---------- */
  var proc=$('.proc');
  if(proc){
    var imgs=$$('.proc-media img, .proc-media video',proc),cap=$('.proc-media .cap .ci',proc);
    var steps=$$('.proc-step',proc);
    steps.forEach(function(s,i){
      ScrollTrigger.create({trigger:s,start:'top 55%',end:'bottom 55%',onToggle:function(self){if(self.isActive){imgs.forEach(function(m,j){m.classList.toggle('on',i===j);if(m.tagName==='VIDEO'){i===j?m.play().catch(function(){}):m.pause();}});if(cap)cap.textContent='0'+(i+1)+' / 0'+steps.length;}}});
      gsap.fromTo($$('p, .n',s),{opacity:0,y:30},{opacity:1,y:0,duration:1,ease:ease,stagger:.1,scrollTrigger:{trigger:s,start:'top 65%'}});
    });
    var rail=$('.proc-rail i',proc);
    if(rail)gsap.to(rail,{height:'100%',ease:'none',scrollTrigger:{trigger:'.proc-steps',start:'top center',end:'bottom center',scrub:true}});
  }

  /* ---------- impact meters ---------- */
  $$('.imp .meter i').forEach(function(m){gsap.to(m,{width:m.dataset.w||'100%',duration:1.8,ease:ease,scrollTrigger:{trigger:m,start:'top 92%'}});});

  /* ---------- footer big word ---------- */
  var fb=$('.foot-big');
  if(fb&&window.SplitText){var sp=new SplitText(fb,{type:'chars',charsClass:'fbc'});gsap.from(sp.chars,{yPercent:100,opacity:0,duration:1.2,ease:ease,stagger:.03,scrollTrigger:{trigger:fb,start:'top 95%'}});window.__fitFoot&&window.__fitFoot();}

  counters(true);
  window.addEventListener('load',function(){ScrollTrigger.refresh();});
}

function fallbackReveal(){
  var els=$$('.reveal, .reveal-stagger');
  if(!('IntersectionObserver' in window)){els.forEach(function(e){e.classList.add('show');});return;}
  var io=new IntersectionObserver(function(en){en.forEach(function(x){if(x.isIntersecting){x.target.classList.add('show');$$('.rs-child',x.target).forEach(function(c,i){c.style.transitionDelay=(i*.08)+'s';});io.unobserve(x.target);}});},{threshold:.1});
  els.forEach(function(e){io.observe(e);});
  $$('.imp .meter i').forEach(function(m){m.style.width=m.dataset.w||'100%';});
  var proc=$('.proc');
  if(proc){var imgs=$$('.proc-media img',proc);var io2=new IntersectionObserver(function(en){en.forEach(function(x){if(x.isIntersecting){var i=$$('.proc-step',proc).indexOf(x.target);imgs.forEach(function(m,j){m.classList.toggle('on',i===j);});}});},{rootMargin:'-45% 0px -45% 0px'});$$('.proc-step',proc).forEach(function(s){io2.observe(s);});}
}

function counters(useGsap){
  $$('[data-count]').forEach(function(el){
    var target=+el.dataset.count,suf=el.dataset.suffix||'',pre=el.dataset.prefix||'';
    var run=function(){var o={v:0};
      if(useGsap){gsap.to(o,{v:target,duration:2,ease:'power3.out',onUpdate:function(){el.textContent=pre+Math.round(o.v).toLocaleString('en-IN')+suf;}});}
      else{el.textContent=pre+target.toLocaleString('en-IN')+suf;}};
    if(useGsap){ScrollTrigger.create({trigger:el,start:'top 92%',once:true,onEnter:run});}else run();
  });
}

/* ---------------- featured projects carousel ---------------- */
function carousel(){
  var root=$('.fp');if(!root)return;
  var track=$('.fp-track',root),cards=$$('.fp-card',root),dots=$$('.fp-nav [data-i]',root);
  var idx=0,timer=null,x=0;
  function offsetFor(i){var c=cards[i];return -(c.offsetLeft-(root.clientWidth-c.offsetWidth)/2);}
  function go(i,instant){
    idx=(i+cards.length)%cards.length;x=offsetFor(idx);
    cards.forEach(function(c,j){c.classList.toggle('on',j===idx);});
    dots.forEach(function(d,j){d.classList.toggle('on',j===idx);d.setAttribute('aria-pressed',j===idx);});
    if(hasG&&!instant){gsap.to(track,{x:x,duration:.9,ease:'expo.out'});}else{track.style.transform='translateX('+x+'px)';}
  }
  dots.forEach(function(d){d.addEventListener('click',function(){go(+d.dataset.i);restart();});});
  var prev=$('.fp-prev',root),next=$('.fp-next',root);
  prev&&prev.addEventListener('click',function(){go(idx-1);restart();});
  next&&next.addEventListener('click',function(){go(idx+1);restart();});
  root.addEventListener('keydown',function(e){if(e.key==='ArrowLeft'){go(idx-1);restart();}if(e.key==='ArrowRight'){go(idx+1);restart();}});
  cards.forEach(function(c,j){c.addEventListener('click',function(e){if(j!==idx){e.preventDefault();go(j);restart();}});});
  /* drag / swipe */
  var sx=0,dx=0,down=false;
  track.addEventListener('pointerdown',function(e){down=true;sx=e.clientX;dx=0;});
  window.addEventListener('pointermove',function(e){if(!down)return;dx=e.clientX-sx;track.style.transform='translateX('+(x+dx)+'px)';if(hasG)gsap.set(track,{x:x+dx});});
  window.addEventListener('pointerup',function(){if(!down)return;down=false;if(Math.abs(dx)>60){go(idx+(dx<0?1:-1));}else go(idx);restart();});
  function restart(){clearInterval(timer);if(!reduce)timer=setInterval(function(){go(idx+1);},6000);}
  window.addEventListener('resize',function(){go(idx,true);});
  go(0,true);restart();
  if('IntersectionObserver' in window){new IntersectionObserver(function(en){en.forEach(function(x){x.isIntersecting?restart():clearInterval(timer);});}).observe(root);}
}

/* ---------------- forms (AJAX → PHP backend) ---------------- */
function forms(){
  $$('form[data-ajax]').forEach(function(f){
    f.setAttribute('novalidate','');
    var msg=$('.form-msg',f),btn=$('button[type=submit]',f);
    f.addEventListener('input',function(e){if(e.target.classList.contains('invalid'))check(e.target);});
    f.addEventListener('submit',function(e){
      e.preventDefault();
      if(msg){msg.className='form-msg';msg.textContent='';}
      var ok=true;$$('input,textarea,select',f).forEach(function(el){if(!check(el))ok=false;});
      if(!ok){var first=$('.invalid',f);first&&first.focus();return;}
      btn.disabled=true;btn.classList.add('loading');
      var fd=new FormData(f);fd.append('_ts',f.dataset.ts||'');fd.append('_page',location.pathname);
      fetch(f.getAttribute('action'),{method:'POST',body:fd,headers:{'Accept':'application/json','X-Requested-With':'fetch'}})
        .then(function(r){return r.json().catch(function(){return {ok:false,message:'Unexpected server response.'};}).then(function(j){j.status=r.status;return j;});})
        .then(function(j){
          if(j.ok){
            if(f.classList.contains('gform')&&$('.form-done',f)){f.classList.add('sent');if(window.__lenis)window.__lenis.scrollTo(f,{offset:-120});}
            else if(msg){msg.className='form-msg ok';msg.textContent=j.message||'Thank you! Your submission has been received!';}
            f.reset();
          }else{
            if(j.errors){Object.keys(j.errors).forEach(function(k){var el=f.elements[k];if(el)setErr(el,j.errors[k]);});}
            if(msg){msg.className='form-msg bad';msg.textContent=j.message||'Oops! Something went wrong while submitting the form.';}
          }
        })
        .catch(function(){if(msg){msg.className='form-msg bad';msg.textContent='Oops! Something went wrong while submitting the form. Please check your connection or call +91 73059 80855.';}})
        .then(function(){btn.disabled=false;btn.classList.remove('loading');});
    });
    f.dataset.ts=Math.floor(Date.now()/1000);
    var again=$('.form-again',f);again&&again.addEventListener('click',function(){f.classList.remove('sent');});
  });
  function setErr(el,t){el.classList.add('invalid');var e=el.parentElement.querySelector('.err');if(!e){e=document.createElement('span');e.className='err';el.parentElement.appendChild(e);}e.textContent=t;}
  function clrErr(el){el.classList.remove('invalid');var e=el.parentElement.querySelector('.err');if(e)e.textContent='';}
  function check(el){
    if(!el.name||el.type==='hidden'||el.closest('.hp'))return true;
    var v=(el.type==='checkbox')?el.checked:el.value.trim();
    if(el.required&&!v){setErr(el,el.type==='checkbox'?'Please tick this box to continue.':'This field is required.');return false;}
    if(el.type==='email'&&v&&!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)){setErr(el,'Enter a valid email address.');return false;}
    if(el.type==='tel'&&v&&!/^[+\d][\d\s\-()]{7,17}$/.test(v)){setErr(el,'Enter a valid phone number.');return false;}
    clrErr(el);return true;
  }
}
})();
