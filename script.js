/* =========================================================================
   ELEMENT CULTURE — element-5 — script.js
   GSAP + ScrollTrigger + Lenis for smooth scroll, a pinned horizontal
   gallery, scroll-scrubbed text, split-character hero type, and a real
   custom cursor.
   ========================================================================= */

(() => {
  'use strict';

  gsap.registerPlugin(ScrollTrigger);
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isCoarsePointer = window.matchMedia('(hover: none), (pointer: coarse)').matches;

  /* ===================== SMOOTH SCROLL ===================== */
  let lenis = null;
  function initLenis() {
    if (typeof Lenis === 'undefined' || prefersReducedMotion) return;
    lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  function scrollToTarget(target) {
    if (lenis) { lenis.scrollTo(target, { offset: 0 }); return; }
    const el = typeof target === 'string' ? document.querySelector(target) : target;
    el?.scrollIntoView({ behavior: 'smooth' });
  }

  function initSmoothLinks() {
    document.querySelectorAll('[data-scroll], a[href^="#"]').forEach(link => {
      link.addEventListener('click', e => {
        const href = link.getAttribute('href');
        if (!href || !href.startsWith('#') || href === '#') return;
        e.preventDefault();
        scrollToTarget(href === '#top' ? 0 : href);
      });
    });
  }

  /* ===================== CUSTOM CURSOR ===================== */
  function initCursor() {
    const cursor = document.getElementById('cursor');
    const label = document.getElementById('cursorLabel');
    if (!cursor || isCoarsePointer) return;

    const pos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const mouse = { x: pos.x, y: pos.y };

    window.addEventListener('mousemove', e => {
      mouse.x = e.clientX; mouse.y = e.clientY;
      cursor.classList.remove('is-hidden');
    });
    document.addEventListener('mouseleave', () => cursor.classList.add('is-hidden'));

    gsap.ticker.add(() => {
      pos.x += (mouse.x - pos.x) * 0.18;
      pos.y += (mouse.y - pos.y) * 0.18;
      cursor.style.transform = `translate(${pos.x}px, ${pos.y}px) translate(-50%, -50%)`;
    });

    document.querySelectorAll('[data-cursor]').forEach(el => {
      el.addEventListener('mouseenter', () => {
        cursor.classList.add('is-media');
        label.textContent = el.dataset.cursor || 'View';
      });
      el.addEventListener('mouseleave', () => cursor.classList.remove('is-media'));
    });
  }

  /* ===================== NAV / MENU OVERLAY ===================== */
  function initNav() {
    const nav = document.getElementById('nav');
    if (nav) {
      const toggle = () => nav.classList.toggle('is-scrolled', window.scrollY > 12);
      toggle();
      window.addEventListener('scroll', toggle, { passive: true });
    }

    const btn = document.getElementById('menuBtn');
    const dropdown = document.getElementById('menuDropdown');
    if (!btn || !dropdown) return;

    function setOpen(open) {
      btn.setAttribute('aria-expanded', String(open));
      dropdown.classList.toggle('is-open', open);
    }

    btn.addEventListener('click', () => setOpen(btn.getAttribute('aria-expanded') !== 'true'));
    dropdown.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setOpen(false)));
    document.addEventListener('click', e => {
      if (btn.getAttribute('aria-expanded') === 'true' && !dropdown.contains(e.target) && !btn.contains(e.target)) {
        setOpen(false);
      }
    });
  }

  /* ===================== HERO SPLIT-TEXT REVEAL ===================== */
  function splitChars(el) {
    const text = el.textContent;
    el.innerHTML = '';
    text.split('').forEach(ch => {
      const span = document.createElement('span');
      span.className = 'char';
      span.textContent = ch === ' ' ? ' ' : ch;
      el.appendChild(span);
    });
    return el.querySelectorAll('.char');
  }

  function initHeroReveal() {
    const title = document.querySelector('.hero__title');
    if (!title) return;

    // preserve <br> line breaks while splitting each line's text into chars
    const lines = Array.from(title.childNodes).reduce((acc, node) => {
      if (node.nodeName === 'BR') { acc.push('BR'); return acc; }
      if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) acc.push(node.textContent.trim());
      return acc;
    }, []);
    title.innerHTML = lines.map(l => l === 'BR' ? '<br>' : `<span class="line">${l}</span>`).join('');
    title.querySelectorAll('.line').forEach(lineEl => splitChars(lineEl));
    const chars = title.querySelectorAll('.char');

    const tl = gsap.timeline({ delay: 0.3 });
    tl.to(chars, {
      y: 0, duration: 1, ease: 'power4.out', stagger: 0.018
    });

    gsap.to('.hero__bg', { scale: 1, duration: 2.4, ease: 'power2.out', delay: 0.1 });

    if (!prefersReducedMotion) {
      gsap.from('.hero__eyebrow, .hero__lede', {
        opacity: 0, y: 16, duration: 0.9, ease: 'power2.out', stagger: 0.1, delay: 0.6
      });
      gsap.from('.hero__actions', { opacity: 0, y: 16, duration: 0.9, ease: 'power2.out', delay: 0.9 });
    }
  }

  /* ===================== MANIFESTO — SCROLL-SCRUB TEXT ===================== */
  function initManifesto() {
    const el = document.querySelector('[data-scrub-text]');
    if (!el) return;

    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map(w => `<span class="word">${w}</span> `).join('');
    const wordEls = el.querySelectorAll('.word');

    if (prefersReducedMotion) {
      wordEls.forEach(w => w.classList.add('is-lit'));
      return;
    }

    ScrollTrigger.create({
      trigger: el.closest('.manifesto'),
      start: 'top 70%',
      end: 'bottom 40%',
      scrub: 0.5,
      onUpdate(self) {
        const litCount = Math.round(self.progress * wordEls.length);
        wordEls.forEach((w, i) => w.classList.toggle('is-lit', i < litCount));
      }
    });
  }

  /* ===================== SPACES — PINNED HORIZONTAL SCROLL ===================== */
  function initSpaces() {
    const pin = document.querySelector('.spaces__pin');
    const track = document.getElementById('spacesTrack');
    if (!pin || !track) return;

    function build() {
      ScrollTrigger.getById('spacesPin')?.kill();
      gsap.set(track, { x: 0 });
      const distance = track.scrollWidth - track.parentElement.clientWidth;
      if (distance <= 0) return;

      gsap.to(track, {
        x: -distance,
        ease: 'none',
        scrollTrigger: {
          id: 'spacesPin',
          trigger: pin,
          start: 'top top',
          end: () => `+=${distance + window.innerHeight}`,
          scrub: 0.6,
          pin: true,
          invalidateOnRefresh: true
        }
      });
    }

    build();
    window.addEventListener('resize', () => ScrollTrigger.refresh());
  }

  /* ===================== GENERIC REVEAL ===================== */
  function initReveal() {
    const els = document.querySelectorAll('[data-reveal]');
    if (!els.length) return;
    if (prefersReducedMotion) { els.forEach(el => el.classList.add('is-visible')); return; }

    els.forEach(el => {
      ScrollTrigger.create({
        trigger: el,
        start: 'top 88%',
        onEnter: () => el.classList.add('is-visible'),
        once: true
      });
    });
  }

  /* ===================== TEAM DATA =====================
     Real roster per the RM Productions studio handbook — double-check
     names/roles before this page goes live. */
  const TEAM = [
    { name: 'Ranjith Meleppat', role: 'Founder & Director', img: 'photo-1500648767791-00dcc994a43e' },
    { name: 'Karthika R Kumar', role: 'Chief Operating Officer', img: 'photo-1438761681033-6461ffad8d80' },
    { name: 'Sai Prakash', role: 'Head of Studio', img: 'photo-1507003211169-0a1dd7228f2d' },
    { name: 'Amala V S', role: 'Studio Manager', img: 'photo-1531123897727-8f129e1688ce' },
    { name: 'Sreejith', role: 'Recording Engineer', img: 'photo-1535713875002-d1d0cf377fde' },
    { name: 'Akshay Kakkoth', role: 'Recording Engineer (Freelance)', img: 'photo-1599566150163-29194dcaad36' },
    { name: 'Rahul', role: 'Head of Music Technology', img: 'photo-1494790108377-be9c29b29330' },
    { name: 'Vinod Ponnani', role: 'Podcast & Creative Media', img: 'photo-1544005313-94ddf0286df2' },
    { name: 'Karthika Nambiar', role: 'Accounts & Administration', img: 'photo-1500649297466-74794c70acfc' }
  ];

  function initTeamGrid() {
    const grid = document.getElementById('teamGrid');
    if (!grid) return;
    grid.innerHTML = TEAM.map(person => `
      <article class="t-card" data-reveal>
        <div class="t-card__photo">
          <img src="https://images.unsplash.com/${person.img}?w=500&h=650&fit=crop&q=80&auto=format" alt="${person.name}" loading="lazy">
        </div>
        <div class="t-card__name">${person.name}</div>
        <div class="t-card__role">${person.role}</div>
      </article>
    `).join('');
  }

  /* ===================== MOMENTS / GALLERY =====================
     A mix of the studio itself and the open community it hosts —
     street musicians, mentorship, kids, and multi-generational
     players — not just polished studio-gear photography, to reflect
     that this is a hub for anyone, not a showcase of equipment. */
  const MOMENTS = [
    { img: 'photo-1651694721718-7a72df522ae3', alt: 'A street band performing together, open to anyone who plays' },
    { img: 'photo-1643479669808-3312ff4e1f7f', alt: 'A band tracking live together in the studio' },
    { img: 'photo-1766509805884-f35e8d9089d4', alt: 'A performer at a small, intimate open mic night' },
    { img: 'photo-1769867303328-818dc70f87d6', alt: 'Production desk with MIDI controller' },
    { img: 'photo-1696522732406-065ef560da8c', alt: 'A mentor teaching piano to a young student' },
    { img: 'photo-1618609377864-68609b857e90', alt: 'Mixing console lit up during a session' },
    { img: 'photo-1445375011782-2384686778a0', alt: 'A group holding instruments together' },
    { img: 'photo-1604513843888-824303218a45', alt: 'Studio ensemble room' },
    { img: 'photo-1608869843129-3da551dcde5a', alt: 'A street performer playing a string instrument' },
    { img: 'photo-1514320291840-2e0a9bf2a9ae', alt: 'Live performance capture' },
    { img: 'photo-1502781252888-9143ba7f074e', alt: 'Kids playing music together informally' },
    { img: 'photo-1767474365536-ef81bfa24c8a', alt: 'Studio microphone close-up' },
    { img: 'photo-1552422535-c45813c61732', alt: 'Hands playing piano' },
    { img: 'photo-1764032760868-dced31a72fb4', alt: 'A woman singing at a small community venue' },
    { img: 'photo-1688039763740-9036cb5d566e', alt: 'Podcast mic with on-air light' },
    { img: 'photo-1573333744553-25f91be191d6', alt: 'Two generations playing piano together' },
    { img: 'photo-1551696785-927d4ac2d35b', alt: 'Orchestra with sheet music' },
    { img: 'photo-1653538532920-979f6bafde53', alt: 'Two people playing guitar together' },
    { img: 'photo-1559523161-0fc0d8b38a7a', alt: 'Two-person podcast interview setup' }
  ];

  function initMoments() {
    const grid = document.getElementById('momentsGrid');
    if (!grid) return;
    grid.innerHTML = MOMENTS.map(m => `
      <figure class="m-item" data-reveal data-cursor="View">
        <img src="https://images.unsplash.com/${m.img}?w=800&q=80&auto=format&fit=crop" alt="${m.alt}" loading="lazy">
      </figure>
    `).join('');
  }

  /* ===================== CONTACT FORM ===================== */
  function initContactForm() {
    const form = document.getElementById('contactForm');
    const toast = document.getElementById('toast');
    if (!form || !toast) return;

    let toastTimer;
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      form.reset();
      toast.classList.add('is-visible');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 3200);
    });
  }

  function init() {
    initLenis();
    initSmoothLinks();
    initCursor();
    initNav();
    initHeroReveal();
    initTeamGrid();
    initMoments();
    initContactForm();

    // sections built after DOM insertion need their reveal/scrub/pin
    // wiring set up only once the grids above have rendered
    initReveal();
    initManifesto();
    initSpaces();

    ScrollTrigger.refresh();
  }

  init();
})();
