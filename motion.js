/* Mahmoud Zain — motion layer for the homepage.

   The intro, a live clock, the surface-aware top bar, a custom cursor on
   precise pointers, Lenis smooth scrolling, and GSAP scenes: the hero figure
   leaning with the pointer, the skills cards drifting in 3D, the project cards
   straightening as they arrive.

   Decoration only. GSAP and Lenis ship in assets/vendor and every step checks
   that they arrived, so a blocked request leaves the plain page site.js already
   gives us. Reduced motion keeps the page awake (clock, top bar, a small lean
   under the pointer) but drops the intro, the smooth scrolling, the cursor and
   the scroll scenes. */

(function () {
  'use strict';

  var root = document.documentElement;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var calm = still.matches;

  var gsap = window.gsap;
  var ST = window.ScrollTrigger;
  var hasGsap = !!(gsap && ST);
  if (hasGsap) {
    try { gsap.registerPlugin(ST); } catch (e) { hasGsap = false; }
  }

  var precise = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- the intro ---------- */
  function runIntro() {
    var intro = document.getElementById('intro');
    if (!intro) return;
    var done = false;
    function finish() {
      if (done) return;
      done = true;
      intro.classList.add('is-done');
      root.style.removeProperty('overflow');
    }
    root.style.overflow = 'hidden';
    window.setTimeout(finish, 2500);
    window.addEventListener('wheel', finish, { passive: true, once: true });
    window.addEventListener('touchstart', finish, { passive: true, once: true });
    window.addEventListener('keydown', finish, { once: true });
    intro.addEventListener('click', finish);
    /* a stalled timer must never trap the page */
    window.setTimeout(finish, 4200);
  }

  /* ---------- the clock in the hero labels ---------- */
  function startClock() {
    var el = document.getElementById('clock');
    if (!el) return;
    function tick() {
      var d = new Date();
      var hh = d.getHours();
      var mm = d.getMinutes();
      el.textContent = (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm + ' local';
    }
    tick();
    window.setInterval(tick, 20000);
  }

  /* ---------- the top bar reads the surface under it ---------- */
  function startBar() {
    var bar = document.getElementById('bar');
    if (!bar) return;
    var sections = Array.prototype.slice.call(document.querySelectorAll('[data-surface]'));
    if (!sections.length) return;
    var ticking = false;
    function apply() {
      ticking = false;
      var probe = 64;
      var current = null;
      sections.forEach(function (sec) {
        var r = sec.getBoundingClientRect();
        if (r.top <= probe && r.bottom > probe) current = sec;
      });
      if (!current) {
        current = sections[0];
        sections.forEach(function (sec) {
          if (sec.getBoundingClientRect().top <= probe) current = sec;
        });
      }
      bar.classList.toggle('on-light', current.getAttribute('data-surface') === 'light');
    }
    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(apply);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    apply();
  }

  /* ---------- a small cursor on precise pointers ---------- */
  function startCursor() {
    if (!precise) return;
    var dot = document.createElement('div');
    dot.className = 'cursor';
    dot.setAttribute('aria-hidden', 'true');
    document.body.appendChild(dot);
    var x = 0, y = 0, tx = 0, ty = 0, raf = 0;
    function frame() {
      x += (tx - x) * 0.22;
      y += (ty - y) * 0.22;
      dot.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0) translate(-50%,-50%)';
      if (Math.abs(tx - x) > 0.4 || Math.abs(ty - y) > 0.4) {
        raf = window.requestAnimationFrame(frame);
      } else {
        raf = 0;
      }
    }
    window.addEventListener('pointermove', function (ev) {
      if (ev.pointerType === 'touch') return;
      tx = ev.clientX;
      ty = ev.clientY;
      if (!raf) raf = window.requestAnimationFrame(frame);
    }, { passive: true });
  }

  /* ---------- Lenis ---------- */
  function startLenis() {
    if (!window.Lenis || !hasGsap) return;
    var lenis;
    try {
      lenis = new window.Lenis({ duration: 1.05, smoothWheel: true });
    } catch (e) { return; }
    lenis.on('scroll', ST.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (ev) {
        var id = a.getAttribute('href');
        if (!id || id === '#') return;
        var target = document.querySelector(id);
        if (!target) return;
        ev.preventDefault();
        lenis.scrollTo(target, { offset: -70 });
      });
    });
  }

  /* ---------- the hero figure ---------- */
  function heroFigure() {
    var fig = document.querySelector('.hero-figure');
    var stage = document.querySelector('.hero-stage');
    var name = document.querySelector('.hero-name');
    if (!fig || !stage) return;

    /* calm mode keeps the lean, at a third of the travel, because it answers
       the pointer instead of moving on its own */
    var amp = calm ? 0.34 : 1;

    /* the lean goes on the picture, not the figure: GSAP owns the figure's own
       transform (the idle float and the scroll scrub) and would overwrite it */
    var leanEl = fig.querySelector('picture') || fig;

    if (precise) {
      var raf = 0;
      var rx = 0, ry = 0, curX = 0, curY = 0;   /* what is on screen */
      var tRx = 0, tRy = 0, tX = 0, tY = 0;     /* what the pointer asks for */
      function frame() {
        rx += (tRx - rx) * 0.14;
        ry += (tRy - ry) * 0.14;
        curX += (tX - curX) * 0.14;
        curY += (tY - curY) * 0.14;
        leanEl.style.transform = 'perspective(1000px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translate3d(' + curX.toFixed(1) + 'px,' + curY.toFixed(1) + 'px,0)';
        var moving = Math.abs(tRx - rx) > 0.02 || Math.abs(tRy - ry) > 0.02 ||
          Math.abs(tX - curX) > 0.08 || Math.abs(tY - curY) > 0.08;
        raf = moving ? window.requestAnimationFrame(frame) : 0;
      }
      function kick() { if (!raf) raf = window.requestAnimationFrame(frame); }
      stage.addEventListener('pointermove', function (ev) {
        if (ev.pointerType === 'touch') return;
        var r = stage.getBoundingClientRect();
        var nx = Math.max(-1, Math.min(1, (ev.clientX - (r.left + r.width / 2)) / (r.width / 2)));
        var ny = Math.max(-1, Math.min(1, (ev.clientY - (r.top + r.height / 2)) / (r.height / 2)));
        tRy = nx * 6 * amp;
        tRx = -ny * 4 * amp;
        tX = nx * 8 * amp;
        tY = ny * 5 * amp;
        kick();
      }, { passive: true });
      stage.addEventListener('pointerleave', function () {
        tRx = 0; tRy = 0; tX = 0; tY = 0;
        kick();
      });
    }

    /* the idle float, so it is alive without a pointer */
    if (hasGsap && !calm) {
      /* a short breath, not a hover: the shoes stay close to the ground line */
      gsap.to(fig, {
        y: -6,
        duration: 5.4,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1
      });
      gsap.to('.hero-labels .lab', {
        y: -6,
        duration: 3.4,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1,
        stagger: 0.25
      });
      if (name) {
        gsap.to(name, {
          scale: 1.06,
          scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6 }
        });
      }
      gsap.to(fig, {
        yPercent: -14,
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6 }
      });
    }
  }

  /* ---------- the skills cards drift in 3D ---------- */
  function skillsStack() {
    var cards = Array.prototype.slice.call(document.querySelectorAll('.stack .mini'));
    if (!cards.length) return;
    cards.forEach(function (card, i) {
      card.style.margin = '';
    });
    if (!hasGsap) return;
    gsap.set(cards, { xPercent: -50, yPercent: -50 });
    cards.forEach(function (card, i) {
      gsap.fromTo(card,
        { y: 40 + i * 18, rotate: (i % 2 ? 6 : -6) },
        {
          y: -40 - i * 14,
          rotate: (i % 2 ? -3 : 3),
          ease: 'none',
          scrollTrigger: {
            trigger: '.skills',
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.7
          }
        }
      );
    });
    if (precise) {
      var stack = document.querySelector('.stack');
      var raf = 0, rx = 0, ry = 0;
      function apply() {
        raf = 0;
        stack.style.transform = 'perspective(1200px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg)';
      }
      stack.addEventListener('pointermove', function (ev) {
        if (ev.pointerType === 'touch') return;
        var r = stack.getBoundingClientRect();
        ry = Math.max(-1, Math.min(1, (ev.clientX - (r.left + r.width / 2)) / (r.width / 2))) * 5;
        rx = -Math.max(-1, Math.min(1, (ev.clientY - (r.top + r.height / 2)) / (r.height / 2))) * 4;
        if (!raf) raf = window.requestAnimationFrame(apply);
      }, { passive: true });
      stack.addEventListener('pointerleave', function () {
        rx = 0; ry = 0;
        if (!raf) raf = window.requestAnimationFrame(apply);
      });
    }
  }

  /* ---------- the project cards straighten as they arrive ---------- */
  function workCards() {
    if (!hasGsap) return;
    var cards = Array.prototype.slice.call(document.querySelectorAll('.proj'));
    cards.forEach(function (card, i) {
      var from = i % 2 === 0 ? 5 : -5;
      gsap.fromTo(card,
        { rotateY: from, rotateX: 4, y: 26 },
        {
          rotateY: 0,
          rotateX: 0,
          y: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: card,
            start: 'top bottom-=10%',
            end: 'top center',
            scrub: 0.6
          }
        }
      );
    });
  }

  /* ---------- go ---------- */
  startClock();
  startBar();

  if (calm) {
    /* Reduced motion: nothing travels on its own, but the page is not dead.
       The clock ticks, the top bar still reads the surface under it, the
       counters site.js fills are already there, and the figure answers the
       pointer. The intro is skipped rather than played. */
    root.style.removeProperty('overflow');
    var introEl = document.getElementById('intro');
    if (introEl) introEl.classList.add('is-done');
    try { heroFigure(); } catch (e) {}
  } else {
    runIntro();
    startCursor();
    startLenis();
    try { heroFigure(); } catch (e) {}
    try { skillsStack(); } catch (e) {}
    try { workCards(); } catch (e) {}
    if (hasGsap) {
      window.addEventListener('load', function () { ST.refresh(); });
    }
  }
})();
