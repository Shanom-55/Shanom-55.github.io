/* ============================================
   Shanom Portfolio — script.js
   Boba Pearl Canvas + Interactions + i18n
   ============================================ */

// ===== i18n Translation System =====
const i18n = {
  th: {
    nav_home: 'หน้าแรก',
    nav_about: 'เกี่ยวกับ',
    nav_works: 'ผลงาน',
    nav_follow: 'ติดตาม',
    hero_title_html: 'สวัสดีครับ, ผม <span class="highlight">Shanom</span>',
    hero_sub_html: 'ผมชอบทำเพลง<br /><em>I like making music</em>',
    hero_cta_works: 'ดูผลงาน',
    hero_cta_follow: 'ติดตาม',
    about_title: 'ผมคือใคร?',
    about_p1_html: 'สวัสดีครับ ผม <strong>Shanom</strong> เป็น Music Producer<br>ที่ชอบทำเพลงและทำ Motion Graphics',
    about_p2_html: 'ผมชอบทำเพลงสไตล์เกมเพลง(Rhythm Game) และเพลงแนวอื่นๆ<br>ที่ชอบทำหลักๆ ก็จะมี Artcore กับ Hardcore',
    about_p3: 'ตอนนี้กำลังสนใจการทำเพลง Vocaloid กับทำ Motion Graphics เพราะรู้สึกว่ามันสนุกดี',
    works_title: 'ผลงานที่ผ่านมา',
    works_loading: 'กำลังโหลดผลงาน...',
    works_empty: 'ยังไม่มีผลงาน',
    works_error: 'ไม่สามารถโหลดผลงานได้',
    follow_title: 'ติดตาม',
  },
  en: {
    nav_home: 'Home',
    nav_about: 'About',
    nav_works: 'Works',
    nav_follow: 'Follow',
    hero_title_html: 'Hi, I\'m <span class="highlight">Shanom</span>',
    hero_sub_html: 'I like making music',
    hero_cta_works: 'View Works',
    hero_cta_follow: 'Follow Me',
    about_title: 'Who am I?',
    about_p1_html: 'Hi, I\'m <strong>Shanom</strong>, a Music Producer<br>who makes music and Motion Graphics.',
    about_p2_html: 'I enjoy making rhythm game-style music and various other genres.<br>My main styles are Artcore and Hardcore',
    about_p3: 'Currently, I\'m interested in making Vocaloid music and Motion Graphics because I find it really fun!',
    works_title: 'Past Works',
    works_loading: 'Loading works...',
    works_empty: 'No works yet',
    works_error: 'Unable to load works',
    follow_title: 'Follow',
  }
};

let currentLang = localStorage.getItem('shanom_lang') || 'en';

function applyLanguage(lang) {
  currentLang = lang;
  localStorage.setItem('shanom_lang', lang);
  document.documentElement.lang = lang;

  const dict = i18n[lang];
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (dict[key] !== undefined) {
      if (key.endsWith('_html')) {
        el.innerHTML = dict[key];
      } else {
        el.textContent = dict[key];
      }
    }
  });

  // Update single language toggle button
  const toggleBtn = document.getElementById('langToggle');
  const label = document.getElementById('langLabel');
  if (label) label.textContent = lang.toUpperCase();
  if (toggleBtn) {
    toggleBtn.dataset.lang = lang;
    toggleBtn.setAttribute('aria-label', lang === 'th' ? 'Switch to English' : 'เปลี่ยนเป็นภาษาไทย');
  }

  window.dispatchEvent(new CustomEvent('shanom:langchange', { detail: lang }));
}

// Init language toggle (single-button TH <-> EN)
(function initLangToggle() {
  const toggleBtn = document.getElementById('langToggle');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      const next = currentLang === 'th' ? 'en' : 'th';
      applyLanguage(next);

      const label = document.getElementById('langLabel');
      const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (label && typeof gsap !== 'undefined' && !reduceMotion) {
        gsap.fromTo(label, { y: -5, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.22, ease: 'power2.out', overwrite: 'auto' });
      }
    });
  }

  // Apply saved language on load
  applyLanguage(currentLang);
})();

// ===== Boba Pearl Canvas Animation =====
(function initBobaCanvas() {
  const canvas = document.getElementById('bobaCanvas');
  const ctx = canvas.getContext('2d');

  let W, H;
  let pearls = [];
  let animId;

  const PEARL_COUNT = 38;
  const PEARL_COLORS = [
    'rgba(139, 94, 60, 0.55)',    // dark brown
    'rgba(196, 133, 90, 0.45)',   // mid brown
    'rgba(168, 213, 162, 0.5)',   // lime green
    'rgba(124, 201, 122, 0.4)',   // lime green bright
    'rgba(232, 196, 154, 0.45)',  // light brown/orange
    'rgba(240, 168, 112, 0.4)',   // orange soft
  ];

  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  class Pearl {
    constructor(isReset) {
      this.reset(isReset);
    }

    reset(offscreen = false) {
      const r = Math.random() * 18 + 8;
      this.r = r;
      this.x = Math.random() * W;
      this.y = offscreen ? -r - Math.random() * 300 : Math.random() * H;
      this.vy = Math.random() * 0.8 + 0.3;
      this.vx = (Math.random() - 0.5) * 0.3;
      this.color = PEARL_COLORS[Math.floor(Math.random() * PEARL_COLORS.length)];
      this.highlight = `rgba(255,255,255,${Math.random() * 0.35 + 0.15})`;
      this.opacity = Math.random() * 0.6 + 0.25;
      this.blur = Math.random() * 3 + 0.5;
      this.wobble = Math.random() * Math.PI * 2;
      this.wobbleSpeed = (Math.random() - 0.5) * 0.02;
      this.buildSprite();
    }

    // วาดไข่มุกลง offscreen canvas "ครั้งเดียว" (blur + gradient)
    // แล้วแต่ละเฟรมแค่ drawImage — ถูกกว่ารัน ctx.filter ทุกเฟรมมาก
    buildSprite() {
      const pad = Math.ceil(this.blur * 3) + 2;
      const R = this.r + pad;
      const size = Math.ceil(R * 2);
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const g = c.getContext('2d');
      const cx = R, cy = R;
      g.filter = 'blur(' + this.blur + 'px)';
      const grad = g.createRadialGradient(
        cx - this.r * 0.3, cy - this.r * 0.3, this.r * 0.05,
        cx, cy, this.r
      );
      grad.addColorStop(0, this.highlight);
      grad.addColorStop(0.45, this.color);
      grad.addColorStop(1, this.color.replace(/[\d.]+\)$/, '0.1)'));
      g.beginPath();
      g.arc(cx, cy, this.r, 0, Math.PI * 2);
      g.fillStyle = grad;
      g.fill();
      this.sprite = c;
      this.half = R;
    }

    update() {
      this.wobble += this.wobbleSpeed;
      this.x += this.vx + Math.sin(this.wobble) * 0.18;
      this.y += this.vy;

      if (this.y > H + this.r + 40) {
        this.reset(true);
      }
    }

    draw(ctx) {
      ctx.globalAlpha = this.opacity;
      ctx.drawImage(this.sprite, this.x - this.half, this.y - this.half);
      ctx.globalAlpha = 1;
    }
  }

  let running = true;

  function init() {
    pearls = [];
    for (let i = 0; i < PEARL_COUNT; i++) {
      pearls.push(new Pearl(false));
    }
  }

  function loop() {
    if (!running) return;
    ctx.clearRect(0, 0, W, H);
    for (const p of pearls) {
      p.update();
      p.draw(ctx);
    }
    animId = requestAnimationFrame(loop);
  }

  // หยุดวาดเมื่อแท็บถูกซ่อน (rAF ก็หยุดเอง แต่กัน loop ค้าง)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      running = false;
      cancelAnimationFrame(animId);
    } else if (!running) {
      running = true;
      loop();
    }
  });

  resize();
  init();
  loop();
  window.addEventListener('resize', () => { resize(); });
})();


// ===== Navbar Scroll Effect =====
(function initNavbar() {
  const nav = document.getElementById('navbar');

  window.addEventListener('scroll', () => {
    if (window.scrollY > 40) {
      nav.classList.add('scrolled');
    } else {
      nav.classList.remove('scrolled');
    }
  }, { passive: true });

  // Burger menu (mobile)
  const burger = document.getElementById('navBurger');
  const navLinks = document.querySelector('.nav-links');
  if (burger) {
    burger.addEventListener('click', () => {
      const open = navLinks.style.display === 'flex';
      navLinks.style.display = open ? 'none' : 'flex';
      navLinks.style.flexDirection = 'column';
      navLinks.style.position = 'absolute';
      navLinks.style.top = '70px';
      navLinks.style.right = '2rem';
      navLinks.style.background = 'rgba(253,250,246,0.98)';
      navLinks.style.padding = '1rem 1.5rem';
      navLinks.style.borderRadius = '16px';
      navLinks.style.boxShadow = '0 8px 30px rgba(196,133,90,0.15)';
      navLinks.style.border = '1.5px solid rgba(232,196,154,0.4)';
      navLinks.style.gap = '0.8rem';
    });
  }
})();

// ===== Works Dynamic Loading & Tab Switching =====
(async function initWorks() {
  const worksGrid = document.getElementById('worksGrid');
  const loader = document.getElementById('worksLoader');
  const tabBtns = document.querySelectorAll('.tab-btn');

  if (!worksGrid || !loader) return;

  try {
    // 1. Fetch works from Firestore
    const snapshot = await db.collection('works').get();
    const works = [];
    snapshot.forEach(doc => works.push({ id: doc.id, ...doc.data() }));

    works.sort((a, b) => {
      const orderA = a.orderIndex !== undefined ? a.orderIndex : 99999;
      const orderB = b.orderIndex !== undefined ? b.orderIndex : 99999;
      if (orderA !== orderB) return orderA - orderB;
      const timeA = a.createdAt && a.createdAt.toMillis ? a.createdAt.toMillis() : 0;
      const timeB = b.createdAt && b.createdAt.toMillis ? b.createdAt.toMillis() : 0;
      return timeB - timeA;
    });

    loader.style.display = 'none';

    if (works.length === 0) {
      worksGrid.innerHTML = `<div style="text-align: center; grid-column: 1/-1; color: var(--text-light); padding: 2rem;">${i18n[currentLang].works_empty}</div>`;
      return;
    }

    // 2. Render cards
    let html = '';
    works.forEach(work => {
      const typeClass = work.type === 'lyrics' ? 'lyrics-thumb' : 'music-thumb';
      const colorClass = work.colorVariant || '';

      let thumbContent = '';
      if (work.youtube) {
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=|shorts\/)([^#&?]*).*/;
        const ytMatch = work.youtube.match(regExp);
        const videoId = (ytMatch && ytMatch[2].length === 11) ? ytMatch[2] : null;

        if (videoId) {
          thumbContent = `
            <iframe loading="lazy" width="100%" height="100%" src="https://www.youtube.com/embed/${videoId}?rel=0" title="YouTube video player" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen style="position: absolute; top: 0; left: 0; width: 100%; height: 100%;"></iframe>
          `;
        }
      }

      if (!thumbContent) {
        if (work.type === 'music') {
          thumbContent = `
            <div class="music-wave">
              <span></span><span></span><span></span><span></span><span></span>
            </div>
            <div class="work-genre">${escHtml(work.genre)}</div>
          `;
        } else {
          // Mock preview for lyrics, you can add real lyrics to DB if needed
          thumbContent = `
            <div class="lyrics-preview">
              <span class="lyric-line active">"${escHtml(work.title)}"</span>
              <span class="lyric-line dim">"..."</span>
            </div>
          `;
        }
      }

      html += `
        <div class="work-card reveal" data-tab="${work.type}" style="display: ${work.type === 'music' ? '' : 'none'};">
          <div class="work-card-inner">
            <div class="work-thumb ${typeClass} ${colorClass}">
              ${thumbContent}
            </div>
          </div>
        </div>
      `;
    });

    worksGrid.innerHTML = html;

    // 3. Tab logic (GSAP stagger reveal on switch)
    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        tabBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const cards = document.querySelectorAll('.work-card');
        const visibleCards = [];
        cards.forEach(card => {
          if (card.dataset.tab === tab) {
            card.style.display = '';
            visibleCards.push(card);
          } else {
            card.style.display = 'none';
          }
        });

        if (typeof window.animateWorkCards === 'function') {
          window.animateWorkCards(visibleCards, true);
        }
      });
    });

    // 4. Bind Wave Hover & GSAP Card Hover
    const allCards = document.querySelectorAll('#worksGrid .work-card');
    allCards.forEach(card => {
      if (card.dataset.tab === 'music') {
        const spans = card.querySelectorAll('.music-wave span');
        card.addEventListener('mouseenter', () => {
          spans.forEach(s => s.style.animationDuration = '0.5s');
        });
        card.addEventListener('mouseleave', () => {
          spans.forEach(s => s.style.animationDuration = '');
        });
      }
      if (typeof window.bindCardHover === 'function') {
        window.bindCardHover(card);
      }
    });

    // 5. Reveal visible cards with GSAP ScrollTrigger.batch & refresh triggers
    const initialCards = [...allCards].filter(c => c.style.display !== 'none');
    if (typeof window.animateWorkCards === 'function') {
      window.animateWorkCards(initialCards, false);
    }

  } catch (err) {
    console.error("Error loading works:", err);
    loader.textContent = i18n[currentLang].works_error;
  }
})();

function escHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ===== GSAP Animations (Hero Timeline, ScrollTrigger, quickTo Parallax, Tab Stagger) =====
(function initGSAPAnimations() {
  const hasGSAP = typeof gsap !== 'undefined';
  const hasST = hasGSAP && typeof ScrollTrigger !== 'undefined';

  if (hasST) {
    gsap.registerPlugin(ScrollTrigger);
  }

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Smooth GSAP hover lift for work cards (avoids CSS transition vs GSAP conflicts)
  window.bindCardHover = (card) => {
    if (!hasGSAP || !card) return;
    card.addEventListener('mouseenter', () => {
      if (prefersReducedMotion()) return;
      gsap.to(card, { y: -6, scale: 1.01, duration: 0.28, ease: 'power2.out', overwrite: 'auto' });
    });
    card.addEventListener('mouseleave', () => {
      if (prefersReducedMotion()) return;
      gsap.to(card, { y: 0, scale: 1, duration: 0.28, ease: 'power2.out', overwrite: 'auto' });
    });
  };

  // Dynamic work cards reveal (initial load via ScrollTrigger.batch, tab switch via fromTo)
  window.animateWorkCards = (cards, isTabSwitch) => {
    const list = cards ? [...cards] : [];
    if (!list.length || !hasGSAP) return;

    if (prefersReducedMotion()) {
      gsap.set(list, { autoAlpha: 1, y: 0, scale: 1 });
      if (hasST) ScrollTrigger.refresh();
      return;
    }

    if (isTabSwitch) {
      gsap.fromTo(
        list,
        { autoAlpha: 0, y: 20, scale: 0.96 },
        {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          duration: 0.45,
          stagger: 0.06,
          ease: 'power2.out',
          overwrite: 'auto',
          clearProps: 'transform',
        }
      );
      if (hasST) ScrollTrigger.refresh();
      return;
    }

    if (hasST) {
      gsap.set(list, { autoAlpha: 0, y: 26, scale: 0.97 });
      ScrollTrigger.batch(list, {
        start: 'top 88%',
        once: true,
        onEnter: (batch) => {
          gsap.to(batch, {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            duration: 0.6,
            stagger: 0.08,
            ease: 'power3.out',
            overwrite: 'auto',
            clearProps: 'transform',
          });
        },
      });
      ScrollTrigger.refresh();
    } else {
      gsap.fromTo(
        list,
        { autoAlpha: 0, y: 24 },
        { autoAlpha: 1, y: 0, duration: 0.55, stagger: 0.08, ease: 'power3.out', clearProps: 'transform' }
      );
    }
  };

  // Run entrance timeline, ScrollTrigger reveals, and quickTo parallax once DOM + gimmicks.js are ready
  const setupMotion = () => {
    if (!hasGSAP) return;

    const mm = gsap.matchMedia();
    mm.add(
      {
        reduceMotion: '(prefers-reduced-motion: reduce)',
        finePointer: '(pointer: fine)',
      },
      (context) => {
        const { reduceMotion, finePointer } = context.conditions;
        if (reduceMotion) return;

        // 1. Hero Entrance Timeline
        const heroTl = gsap.timeline({
          defaults: { duration: 0.72, ease: 'power3.out' },
        });

        const heroTop = document.querySelectorAll('#hero .gx-hello');
        if (heroTop.length) {
          heroTl.from(heroTop, { autoAlpha: 0, y: 20 }, 0);
        }
        heroTl
          .from('#hero .hero-title', { autoAlpha: 0, y: 28 }, heroTop.length ? '-=0.45' : 0)
          .from('#hero .hero-sub', { autoAlpha: 0, y: 22 }, '-=0.5')
          .fromTo(
            '#hero .hero-cta a',
            { autoAlpha: 0, y: 18 },
            { autoAlpha: 1, y: 0, stagger: 0.1, clearProps: 'transform,opacity,visibility' },
            '-=0.48'
          )
          .from(
            '#hero .hero-visual',
            { autoAlpha: 0, scale: 0.9, y: 24, duration: 0.85, ease: 'back.out(1.4)' },
            '<0.15'
          );

        // 2. Hero Avatar Smooth Mouse Parallax (gsap.quickTo)
        const wrap = document.querySelector('.hero-avatar-wrap');
        let onMouseMove = null;
        if (wrap && finePointer) {
          const xTo = gsap.quickTo(wrap, 'x', { duration: 0.5, ease: 'power3.out' });
          const yTo = gsap.quickTo(wrap, 'y', { duration: 0.5, ease: 'power3.out' });

          onMouseMove = (e) => {
            const cx = window.innerWidth / 2;
            const cy = window.innerHeight / 2;
            const dx = (e.clientX - cx) / cx;
            const dy = (e.clientY - cy) / cy;
            xTo(dx * 12);
            yTo(dy * 9);
          };
          document.addEventListener('mousemove', onMouseMove, { passive: true });
        }

        // 3. ScrollTrigger Section Reveals (top-to-bottom order)
        if (hasST) {
          // About section
          const aboutTl = gsap.timeline({
            defaults: { duration: 0.65, ease: 'power3.out' },
            scrollTrigger: {
              trigger: '#about',
              start: 'top 82%',
              once: true,
            },
          });
          aboutTl
            .from('#about .section-title', { autoAlpha: 0, y: 24 })
            .from('#about .about-text p', { autoAlpha: 0, y: 22, stagger: 0.1 }, '-=0.4')
            .from('#about .about-slideshow', { autoAlpha: 0, y: 28, scale: 0.97, duration: 0.75 }, '<0.1');

          // Works header & tabs
          gsap.from('#works .section-title, #works .works-tabs', {
            autoAlpha: 0,
            y: 24,
            duration: 0.65,
            stagger: 0.1,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: '#works',
              start: 'top 82%',
              once: true,
            },
          });

          // Follow section
          const followTl = gsap.timeline({
            defaults: { duration: 0.65, ease: 'power3.out' },
            scrollTrigger: {
              trigger: '#follow',
              start: 'top 84%',
              once: true,
            },
          });
          followTl
            .from('#follow .section-title', {
              autoAlpha: 0,
              y: 24,
            })
            .from(
              '#follow .follow-card',
              { autoAlpha: 0, y: 28, scale: 0.95, stagger: 0.12, ease: 'back.out(1.4)', clearProps: 'transform' },
              '-=0.35'
            );
        }

        // Follow card hover lift via GSAP
        document.querySelectorAll('#follow .follow-card').forEach((card) => {
          card.addEventListener('mouseenter', () => {
            gsap.to(card, { y: -6, duration: 0.25, ease: 'power2.out', overwrite: 'auto' });
          });
          card.addEventListener('mouseleave', () => {
            gsap.to(card, { y: 0, duration: 0.25, ease: 'power2.out', overwrite: 'auto' });
          });
        });

        return () => {
          if (onMouseMove) {
            document.removeEventListener('mousemove', onMouseMove);
          }
        };
      }
    );
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupMotion, { once: true });
  } else {
    setTimeout(setupMotion, 0);
  }
})();

// ===== About Slideshow (GSAP directional transitions + swipe + pause on hover) =====
(function initAboutSlideshow() {
  const root = document.getElementById('aboutSlideshow');
  const slides = document.querySelectorAll('.slide');
  const dots = document.querySelectorAll('.dot');
  const prevBtn = root ? root.querySelector('.slide-prev') : null;
  const nextBtn = root ? root.querySelector('.slide-next') : null;
  if (!slides.length) return;

  const INTERVAL = 3500;
  let current = 0;
  let timer = null;
  let paused = false;

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function restartDotProgress(dot) {
    if (!dot) return;
    dot.classList.remove('active');
    void dot.offsetWidth;
    dot.classList.add('active');
  }

  function goTo(index, dir) {
    const nextIdx = (index + slides.length) % slides.length;
    if (nextIdx === current) return;

    const prevSlide = slides[current];
    const nextSlide = slides[nextIdx];
    const direction = dir || (nextIdx > current ? 1 : -1);

    dots[current].classList.remove('active');
    current = nextIdx;
    restartDotProgress(dots[current]);

    const useGSAP = typeof gsap !== 'undefined' && !prefersReducedMotion();
    if (useGSAP) {
      prevSlide.classList.remove('active');
      nextSlide.classList.add('active');

      gsap.killTweensOf([prevSlide, nextSlide]);
      gsap.set(prevSlide, { zIndex: 1 });
      gsap.set(nextSlide, { zIndex: 2 });

      gsap.to(prevSlide, {
        xPercent: direction * -18,
        autoAlpha: 0,
        scale: 0.96,
        duration: 0.55,
        ease: 'power3.inOut',
        onComplete: () => gsap.set(prevSlide, { xPercent: 0, scale: 1 }),
      });

      gsap.fromTo(
        nextSlide,
        { xPercent: direction * 18, autoAlpha: 0, scale: 1.03 },
        {
          xPercent: 0,
          autoAlpha: 1,
          scale: 1,
          duration: 0.55,
          ease: 'power3.out',
          clearProps: 'transform',
        }
      );
    } else {
      prevSlide.classList.remove('active');
      nextSlide.classList.add('active');
    }
  }

  function next() { goTo(current + 1, 1); }
  function prev() { goTo(current - 1, -1); }

  function startAuto() {
    clearInterval(timer);
    if (paused) return;
    timer = setInterval(next, INTERVAL);
  }

  dots.forEach(dot => {
    dot.addEventListener('click', () => {
      const target = parseInt(dot.dataset.dot, 10);
      goTo(target, target >= current ? 1 : -1);
      startAuto();
    });
  });

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      prev();
      startAuto();
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      next();
      startAuto();
    });
  }

  if (root) {
    root.addEventListener('mouseenter', () => {
      paused = true;
      clearInterval(timer);
    });
    root.addEventListener('mouseleave', () => {
      paused = false;
      restartDotProgress(dots[current]);
      startAuto();
    });

    // Touch swipe support
    let touchStartX = 0;
    root.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].clientX;
    }, { passive: true });
    root.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 40) {
        if (dx < 0) next();
        else prev();
        startAuto();
      }
    }, { passive: true });
  }

  startAuto();
})();
