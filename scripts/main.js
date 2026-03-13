/* ============================================================
   VOID STUDIO — MAIN SCRIPTS
   Char split · Nav · Scroll reveals · Mobile nav · Form · Cursor
   ============================================================ */

'use strict';

// ============================================================
// REDUCED MOTION CHECK
// ============================================================

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ============================================================
// CHAR SPLIT — Hero headline animation
// ============================================================

function initCharSplit() {
  const el = document.querySelector('.js-char-split');
  if (!el) return;

  const text = el.textContent.trim();
  el.textContent = '';
  el.classList.add('chars-split');

  const baseDelay = 0.4; // seconds

  [...text].forEach((char, i) => {
    const span = document.createElement('span');
    span.classList.add('char');
    span.textContent = char === ' ' ? '\u00A0' : char;
    span.setAttribute('aria-hidden', 'true');

    if (!prefersReducedMotion) {
      span.style.animationDelay = `${baseDelay + i * 0.05}s`;
    } else {
      span.style.opacity = '1';
      span.style.transform = 'none';
    }

    el.appendChild(span);
  });
}

// ============================================================
// NAV — Scroll state
// ============================================================

function initNavScroll() {
  const nav      = document.getElementById('main-nav');
  const sentinel = document.getElementById('nav-sentinel');
  if (!nav || !sentinel) return;

  const observer = new IntersectionObserver(
    ([entry]) => {
      nav.classList.toggle('nav--scrolled', !entry.isIntersecting);
    },
    { threshold: 0 }
  );

  observer.observe(sentinel);
}

// ============================================================
// ACTIVE NAV LINKS — Highlight current section
// ============================================================

function initActiveNav() {
  const sections  = document.querySelectorAll('section[id]');
  const navLinks  = document.querySelectorAll('.nav__link');

  if (!sections.length || !navLinks.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;

        navLinks.forEach(link => {
          const isActive = link.getAttribute('href') === `#${entry.target.id}`;
          link.setAttribute('aria-current', isActive ? 'true' : 'false');
        });
      });
    },
    {
      rootMargin: `-${getNavHeight()}px 0px -60% 0px`,
      threshold: 0,
    }
  );

  sections.forEach(section => observer.observe(section));
}

function getNavHeight() {
  const nav = document.getElementById('main-nav');
  return nav ? nav.offsetHeight : 72;
}

// ============================================================
// SCROLL REVEALS
// ============================================================

function initScrollReveals() {
  // Single elements with data-reveal
  const revealEls = document.querySelectorAll('[data-reveal]');
  if (revealEls.length) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );

    revealEls.forEach(el => revealObserver.observe(el));
  }

  // Staggered children groups
  const staggerEls = document.querySelectorAll('[data-reveal-stagger]');
  if (staggerEls.length) {
    const staggerObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;

          const children = [...entry.target.children];
          children.forEach((child, i) => {
            child.style.setProperty('--stagger-index', i);
          });
          entry.target.classList.add('is-visible');
          staggerObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.1 }
    );

    staggerEls.forEach(el => staggerObserver.observe(el));
  }
}

// ============================================================
// MOBILE NAV
// ============================================================

function initMobileNav() {
  const hamburger  = document.querySelector('.nav__hamburger');
  const mobileMenu = document.getElementById('mobile-menu');
  const mobileLinks = document.querySelectorAll('.mobile-menu__link, .mobile-menu__cta');

  if (!hamburger || !mobileMenu) return;

  function openMenu() {
    hamburger.setAttribute('aria-expanded', 'true');
    hamburger.setAttribute('aria-label', 'Menü schließen');
    mobileMenu.classList.add('is-open');
    mobileMenu.removeAttribute('aria-hidden');
    document.body.style.overflow = 'hidden';

    // Focus first link
    const firstLink = mobileMenu.querySelector('a');
    if (firstLink) firstLink.focus();
  }

  function closeMenu() {
    hamburger.setAttribute('aria-expanded', 'false');
    hamburger.setAttribute('aria-label', 'Menü öffnen');
    mobileMenu.classList.remove('is-open');
    mobileMenu.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  hamburger.addEventListener('click', () => {
    const isOpen = hamburger.getAttribute('aria-expanded') === 'true';
    isOpen ? closeMenu() : openMenu();
  });

  // Close on nav link click
  mobileLinks.forEach(link => {
    link.addEventListener('click', closeMenu);
  });

  // Close on Escape
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && hamburger.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      hamburger.focus();
    }
  });

  // Close on outside click
  document.addEventListener('click', e => {
    const isMenuOpen = hamburger.getAttribute('aria-expanded') === 'true';
    if (isMenuOpen && !mobileMenu.contains(e.target) && !hamburger.contains(e.target)) {
      closeMenu();
    }
  });
}

// ============================================================
// SMOOTH SCROLL — with nav height offset
// ============================================================

function initSmoothScroll() {
  document.addEventListener('click', e => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;

    const targetId = link.getAttribute('href');
    if (targetId === '#') return;

    const target = document.querySelector(targetId);
    if (!target) return;

    e.preventDefault();

    const offset = getNavHeight();
    const top    = target.getBoundingClientRect().top + window.scrollY - offset;

    window.scrollTo({
      top,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });

    // Update URL without triggering scroll jump
    history.pushState(null, '', targetId);
  });
}

// ============================================================
// CONTACT FORM
// ============================================================

function initContactForm() {
  const form   = document.querySelector('.contact-form');
  const status = document.getElementById('form-status');
  if (!form || !status) return;

  // Live validation on blur
  const inputs = form.querySelectorAll('[required]');
  inputs.forEach(input => {
    input.addEventListener('blur', () => validateField(input));
    input.addEventListener('input', () => {
      if (input.classList.contains('is-invalid')) validateField(input);
    });
  });

  function validateField(field) {
    removeError(field);
    let valid = true;

    if (!field.value.trim()) {
      showError(field, 'Dieses Feld ist erforderlich.');
      valid = false;
    } else if (field.type === 'email' && !isValidEmail(field.value)) {
      showError(field, 'Bitte geben Sie eine gültige E-Mail-Adresse ein.');
      valid = false;
    }

    return valid;
  }

  function showError(field, message) {
    field.classList.add('is-invalid');
    field.setAttribute('aria-invalid', 'true');

    // Don't duplicate error messages
    if (field.parentNode.querySelector('.form-error')) return;

    const errorEl = document.createElement('span');
    errorEl.classList.add('form-error');
    errorEl.setAttribute('role', 'alert');
    errorEl.textContent = message;
    field.parentNode.appendChild(errorEl);
  }

  function removeError(field) {
    field.classList.remove('is-invalid');
    field.removeAttribute('aria-invalid');
    const errorEl = field.parentNode.querySelector('.form-error');
    if (errorEl) errorEl.remove();
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  // Form submit
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Validate all required fields
    let isValid = true;
    inputs.forEach(input => {
      if (!validateField(input)) isValid = false;
    });

    if (!isValid) return;

    // Loading state
    const submitBtn = form.querySelector('.form-submit');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Wird gesendet…';
    submitBtn.setAttribute('aria-busy', 'true');

    // Simulate async submission (replace with real endpoint)
    try {
      await simulateSubmit();
      status.textContent = 'Nachricht gesendet! Wir melden uns bald bei Ihnen.';
      status.className   = 'form-status is-success';
      form.reset();
    } catch {
      status.textContent = 'Es ist ein Fehler aufgetreten. Bitte versuchen Sie es erneut oder schreiben Sie uns direkt.';
      status.className   = 'form-status is-error';
    } finally {
      submitBtn.textContent = originalText;
      submitBtn.removeAttribute('aria-busy');
    }
  });

  function simulateSubmit() {
    return new Promise((resolve) => setTimeout(resolve, 1200));
  }
}

// ============================================================
// CUSTOM CURSOR
// ============================================================

function initCursor() {
  // Only on pointer-fine devices (no touch)
  if (!window.matchMedia('(pointer: fine)').matches) return;
  if (prefersReducedMotion) return;

  const cursor = document.createElement('div');
  cursor.classList.add('cursor');
  cursor.innerHTML = '<div class="cursor__dot"></div><div class="cursor__ring"></div>';
  document.body.appendChild(cursor);

  let mouseX = -100, mouseY = -100;
  let ringX  = -100, ringY  = -100;
  let rafId  = null;

  document.addEventListener('mousemove', e => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

  // Smooth ring follow with lerp
  function animateCursor() {
    const lerp = 0.12;
    ringX += (mouseX - ringX) * lerp;
    ringY += (mouseY - ringY) * lerp;

    cursor.querySelector('.cursor__dot').style.transform
      = `translate(${mouseX}px, ${mouseY}px) translate(-50%, -50%)`;

    cursor.querySelector('.cursor__ring').style.transform
      = `translate(${ringX}px, ${ringY}px) translate(-50%, -50%)`;

    rafId = requestAnimationFrame(animateCursor);
  }

  animateCursor();

  // Hover state on interactive elements
  const hoverEls = document.querySelectorAll('a, button, [role="button"], input, textarea, select');
  hoverEls.forEach(el => {
    el.addEventListener('mouseenter', () => cursor.classList.add('cursor--hover'));
    el.addEventListener('mouseleave', () => cursor.classList.remove('cursor--hover'));
  });

  // Hide when leaving window
  document.addEventListener('mouseleave', () => {
    cursor.style.opacity = '0';
  });

  document.addEventListener('mouseenter', () => {
    cursor.style.opacity = '1';
  });
}

// ============================================================
// WEBGL SHADER — Hero background
// ============================================================

function initWebGLShader() {
  const canvas = document.getElementById('hero-canvas');
  if (!canvas || typeof THREE === 'undefined') return;

  let animId = null;

  const scene    = new THREE.Scene();
  const camera   = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000);

  const uniforms = {
    resolution: { value: new THREE.Vector2(canvas.offsetWidth, canvas.offsetHeight) },
    time:        { value: 0.0 },
    xScale:      { value: 1.0 },
    yScale:      { value: 0.5 },
    distortion:  { value: 0.05 },
  };

  const vertexShader = `
    attribute vec3 position;
    void main() {
      gl_Position = vec4(position, 1.0);
    }
  `;

  const fragmentShader = `
    precision highp float;
    uniform vec2  resolution;
    uniform float time;
    uniform float xScale;
    uniform float yScale;
    uniform float distortion;

    void main() {
      vec2  p = (gl_FragCoord.xy * 2.0 - resolution) / min(resolution.x, resolution.y);
      float d = length(p) * distortion;

      float rx = p.x * (1.0 + d);
      float gx = p.x;
      float bx = p.x * (1.0 - d);

      float r = 0.05 / abs(p.y + sin((rx + time) * xScale) * yScale);
      float g = 0.05 / abs(p.y + sin((gx + time) * xScale) * yScale);
      float b = 0.05 / abs(p.y + sin((bx + time) * xScale) * yScale);

      gl_FragColor = vec4(r, g, b, 1.0);
    }
  `;

  const positions = new Float32Array([
    -1, -1, 0,
     1, -1, 0,
    -1,  1, 0,
     1, -1, 0,
    -1,  1, 0,
     1,  1, 0,
  ]);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const material = new THREE.RawShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
  });

  const mesh = new THREE.Mesh(geometry, material);
  scene.add(mesh);

  function resize() {
    const hero = document.getElementById('hero');
    const w = hero ? hero.offsetWidth  : window.innerWidth;
    const h = hero ? hero.offsetHeight : window.innerHeight;
    renderer.setSize(w, h, false);
    uniforms.resolution.value.set(w, h);
  }

  resize();
  window.addEventListener('resize', resize);

  function animate() {
    uniforms.time.value += 0.01;
    renderer.render(scene, camera);
    animId = requestAnimationFrame(animate);
  }

  animate();

  window.addEventListener('beforeunload', () => {
    if (animId) cancelAnimationFrame(animId);
    geometry.dispose();
    material.dispose();
    renderer.dispose();
  });
}

// ============================================================
// INIT
// ============================================================

function init() {
  initWebGLShader();
  initCharSplit();
  initNavScroll();
  initActiveNav();
  initScrollReveals();
  initMobileNav();
  initSmoothScroll();
  initContactForm();
  initCursor();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
