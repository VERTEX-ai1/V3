/* ============================================================
   DENSITY FREIGHT — Interaction & motion engine
   Requires (via CDN): gsap, ScrollTrigger, Lenis
   ============================================================ */
(() => {
  'use strict';

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined';

  if (hasGSAP && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  /* ---------------- Lenis smooth scroll ---------------- */
  let lenis = null;
  if (!reduce && typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({ duration: 1.1, lerp: 0.1, wheelMultiplier: 1, smoothWheel: true });
    if (hasGSAP && window.ScrollTrigger) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }
  // Anchor links via Lenis
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(el, { offset: -80 });
      else el.scrollIntoView({ behavior: 'smooth' });
    });
  });

  /* ---------------- Custom cursor ---------------- */
  if (fine && !reduce) {
    const dot = document.createElement('div');
    const ring = document.createElement('div');
    dot.className = 'cursor-dot';
    ring.className = 'cursor-ring';
    document.body.append(dot, ring);

    let mx = window.innerWidth / 2, my = window.innerHeight / 2;
    let rx = mx, ry = my;
    let ringScale = 1, targetScale = 1;

    window.addEventListener('mousemove', (e) => {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = `translate(${mx}px, ${my}px) translate(-50%, -50%)`;
    }, { passive: true });

    const loop = () => {
      rx += (mx - rx) * 0.18;
      ry += (my - ry) * 0.18;
      ringScale += (targetScale - ringScale) * 0.18;
      ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%) scale(${ringScale})`;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);

    const interactive = 'a, button, .svc-row, .person, input, textarea, select, summary, [data-cursor]';
    document.addEventListener('mouseover', (e) => {
      if (e.target.closest(interactive)) { targetScale = 1.6; ring.classList.add('is-active'); }
    });
    document.addEventListener('mouseout', (e) => {
      if (e.target.closest(interactive)) { targetScale = 1; ring.classList.remove('is-active'); }
    });
    document.addEventListener('mouseleave', () => { dot.classList.add('is-hidden'); ring.classList.add('is-hidden'); });
    document.addEventListener('mouseenter', () => { dot.classList.remove('is-hidden'); ring.classList.remove('is-hidden'); });
  }

  /* ---------------- Nav: scroll state + hide on scroll-down ---------------- */
  const nav = document.querySelector('.nav');
  if (nav) {
    let lastY = 0;
    const darkTop = document.body.classList.contains('on-dark-top');
    const onScroll = () => {
      const y = window.scrollY;
      nav.classList.toggle('is-scrolled', y > 40);
      // On pages with a dark hero, keep light nav text only while at the very
      // top; once the frosted bar appears, switch to dark ink so links stay legible.
      if (darkTop) nav.classList.toggle('on-dark', y <= 40);
      if (y > 400 && y > lastY) nav.classList.add('is-hidden');
      else nav.classList.remove('is-hidden');
      lastY = y;
    };
    if (lenis) lenis.on('scroll', onScroll);
    else window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------------- Mobile menu ---------------- */
  const toggle = document.querySelector('.nav-toggle');
  if (toggle) {
    toggle.addEventListener('click', () => {
      const open = document.body.classList.toggle('menu-open');
      toggle.setAttribute('aria-expanded', String(open));
      if (lenis) open ? lenis.stop() : lenis.start();
      document.body.style.overflow = open && !lenis ? 'hidden' : '';
    });
    document.querySelectorAll('.menu-links a').forEach((a) =>
      a.addEventListener('click', () => {
        document.body.classList.remove('menu-open');
        toggle.setAttribute('aria-expanded', 'false');
        if (lenis) lenis.start();
        document.body.style.overflow = '';
      })
    );
  }

  /* ---------------- GSAP choreography ---------------- */
  if (hasGSAP && window.ScrollTrigger && !reduce) {
    const ease = 'power3.out';

    // Generic reveals
    gsap.utils.toArray('[data-reveal]').forEach((el) => {
      const dir = el.getAttribute('data-reveal');
      const from = dir === 'up' ? { y: 40, opacity: 0 } : { opacity: 0 };
      gsap.fromTo(el, from, {
        y: 0, opacity: 1, duration: 0.9, ease,
        scrollTrigger: { trigger: el, start: 'top 85%' },
      });
    });

    // Staggered groups
    gsap.utils.toArray('[data-reveal-group]').forEach((group) => {
      const items = group.children;
      gsap.fromTo(items, { y: 40, opacity: 0 }, {
        y: 0, opacity: 1, duration: 0.8, ease, stagger: 0.08,
        scrollTrigger: { trigger: group, start: 'top 82%' },
      });
    });

    // Masked line reveal (hero / headings)
    gsap.utils.toArray('.reveal-line > span').forEach((span) => {
      gsap.fromTo(span, { yPercent: 110 }, {
        yPercent: 0, duration: 1, ease: 'power4.out',
        scrollTrigger: { trigger: span, start: 'top 92%' },
      });
    });

    // Hero load-in
    const heroTl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    if (document.querySelector('.hero')) {
      heroTl
        .fromTo('.hero__meta > *', { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.06 }, 0.15)
        .fromTo('.hero h1 .line', { yPercent: 110 }, { yPercent: 0, duration: 1.1, stagger: 0.09 }, 0.25)
        .fromTo('.hero__sub, .hero__cta, .hero__scroll', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.08 }, 0.6);
    }

    // Word-by-word statement scrub
    gsap.utils.toArray('.statement__text').forEach((block) => {
      const words = block.querySelectorAll('.word');
      gsap.fromTo(words, { opacity: 0.16 }, {
        opacity: 1, ease: 'none', stagger: 0.3,
        scrollTrigger: { trigger: block, start: 'top 78%', end: 'bottom 55%', scrub: true },
      });
    });

    // Parallax on elements
    gsap.utils.toArray('[data-parallax]').forEach((el) => {
      const amt = parseFloat(el.getAttribute('data-parallax')) || 12;
      gsap.to(el, {
        yPercent: -amt, ease: 'none',
        scrollTrigger: { trigger: el.closest('section') || el, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });

    // SVG route line draw — every lane in every map draws itself in on scroll
    gsap.utils.toArray('.route__map').forEach((map) => {
      map.querySelectorAll('.path-line').forEach((line, i) => {
        const len = line.getTotalLength();
        gsap.set(line, { strokeDasharray: len, strokeDashoffset: len });
        gsap.to(line, {
          strokeDashoffset: 0, ease: 'none',
          scrollTrigger: { trigger: map, start: `top ${80 - i * 2}%`, end: 'bottom 55%', scrub: 1 },
        });
      });
      gsap.utils.toArray(map.querySelectorAll('.node, .node-ring, .node-label, .node-pulse')).forEach((n, i) => {
        gsap.fromTo(n, { opacity: 0, scale: 0.5, transformOrigin: 'center' }, {
          opacity: 1, scale: 1, duration: 0.4,
          scrollTrigger: { trigger: map, start: `top ${72 - Math.min(i, 12) * 2}%` },
        });
      });
    });

    // CTA watermark drift
    gsap.utils.toArray('.cta-block__watermark').forEach((w) => {
      gsap.fromTo(w, { xPercent: -52 }, {
        xPercent: -48, ease: 'none',
        scrollTrigger: { trigger: w.closest('section'), start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });
  }

  // Reduced-motion / no-GSAP fallback: ensure everything is visible
  if (reduce || !hasGSAP) {
    document.querySelectorAll('[data-reveal], [data-reveal-group] > *, .reveal-line > span, .hero h1 .line, .statement__text .word')
      .forEach((el) => { el.style.opacity = '1'; el.style.transform = 'none'; });
    document.querySelectorAll('.route__map .path-line').forEach((rl) => { rl.style.strokeDashoffset = '0'; });
    document.querySelectorAll('.route__map .node, .route__map .node-ring, .route__map .node-label')
      .forEach((n) => { n.style.opacity = '1'; n.style.transform = 'none'; });
  }

  /* ---------------- Magnetic buttons ---------------- */
  if (fine && !reduce && hasGSAP) {
    document.querySelectorAll('[data-magnetic]').forEach((el) => {
      const strength = 0.35;
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * strength;
        const y = (e.clientY - r.top - r.height / 2) * strength;
        gsap.to(el, { x, y, duration: 0.6, ease: 'power3.out' });
      });
      el.addEventListener('mouseleave', () => gsap.to(el, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1, 0.4)' }));
    });
  }

  /* ---------------- FAQ disclosure animation ---------------- */
  document.querySelectorAll('.faq__item').forEach((item) => {
    const q = item.querySelector('.faq__q');
    const a = item.querySelector('.faq__a');
    if (!q || !a) return;
    q.addEventListener('click', (e) => {
      e.preventDefault();
      const isOpen = item.hasAttribute('open');
      if (isOpen) {
        if (!reduce && hasGSAP) gsap.to(a, { height: 0, duration: 0.4, ease: 'power2.inOut', onComplete: () => item.removeAttribute('open') });
        else item.removeAttribute('open');
      } else {
        item.setAttribute('open', '');
        if (!reduce && hasGSAP) {
          gsap.fromTo(a, { height: 0 }, { height: 'auto', duration: 0.45, ease: 'power2.out' });
        }
      }
    });
  });

  /* ---------------- Page-transition curtain ---------------- */
  // Entrance lift is CSS-driven (see .curtain animation). JS only covers on exit.
  const curtain = document.querySelector('.curtain');
  if (curtain && !reduce) {
    document.querySelectorAll('a[href]').forEach((a) => {
      const url = a.getAttribute('href');
      const isInternal = url && !url.startsWith('#') && !url.startsWith('http') && !url.startsWith('mailto:') && !url.startsWith('tel:') && a.target !== '_blank';
      if (!isInternal) return;
      a.addEventListener('click', (e) => {
        e.preventDefault();
        curtain.classList.remove('is-out');
        curtain.classList.add('is-in');
        setTimeout(() => { window.location.href = url; }, 560);
      });
    });
  }

  /* ---------------- Footer year ---------------- */
  const yr = document.querySelector('[data-year]');
  if (yr) yr.textContent = new Date().getFullYear();

  /* ---------------- Quote form -> mailto ---------------- */
  const form = document.querySelector('form[data-mailto]');
  if (form) {
    const status = form.querySelector('[data-form-status]');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      const to = form.getAttribute('data-mailto');
      const d = new FormData(form);
      const g = (k) => (d.get(k) || '').toString().trim();
      const subject = `Rate Request — ${g('origin') || '?'} to ${g('destination') || '?'}`;
      const lines = [
        'NEW RATE REQUEST — Density Freight Inc.',
        '',
        `Company:      ${g('company')}`,
        `Contact:      ${g('name')}`,
        `Email:        ${g('email')}`,
        `Phone:        ${g('phone')}`,
        '',
        `Origin:       ${g('origin')}`,
        `Destination:  ${g('destination')}`,
        `Equipment:    ${g('equipment')}`,
        `Weight:       ${g('weight')}`,
        `Pickup date:  ${g('date')}`,
        '',
        'Details:',
        g('details') || '(none)',
      ];
      const href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
      window.location.href = href;
      if (status) {
        status.hidden = false;
        status.textContent = 'Opening your email app with the request prefilled. If nothing happens, email info@densityfreight.ca directly.';
      }
    });
  }
})();
