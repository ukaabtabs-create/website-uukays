/* UKAABTABS® — Stage 4 motion system */
(() => {
  const matches = query => typeof window.matchMedia === 'function' && window.matchMedia(query).matches;
  const requestFrame = typeof window.requestAnimationFrame === 'function'
    ? callback => window.requestAnimationFrame(callback)
    : callback => window.setTimeout(callback, 16);
  const cancelFrame = id => typeof window.cancelAnimationFrame === 'function'
    ? window.cancelAnimationFrame(id) : window.clearTimeout(id);
  const reduceMotion = matches('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  root.classList.add('motion-ready');

  // Reveal only elements that enter the viewport; content remains visible without JS.
  const revealTargets = [
    '.section-head', '.about-grid', '.featured-project-card',
    '.works-grid > *', '.gallery-grid > *', '.activity-grid > *',
    '.profile-content', '.content-grid', '.quote-card'
  ];
  const nodes = [...new Set(revealTargets.flatMap(selector => [...document.querySelectorAll(selector)]))];
  nodes.forEach((node, index) => {
    node.classList.add('motion-reveal');
    node.style.setProperty('--reveal-delay', `${Math.min(index % 4, 3) * 75}ms`);
  });

  if (reduceMotion || !('IntersectionObserver' in window)) {
    nodes.forEach(node => node.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries, instance) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      instance.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -48px 0px' });

  nodes.forEach(node => observer.observe(node));

  // Subtle hero parallax on pointer-capable devices only.
  const hero = document.querySelector('.upper-page .hero-bg');
  if (hero && !matches('(pointer: coarse)') && !reduceMotion) {
    let frame = 0;
    window.addEventListener('pointermove', event => {
      if (frame) cancelFrame(frame);
      frame = requestFrame(() => {
        const x = (event.clientX / window.innerWidth - 0.5) * 5;
        const y = (event.clientY / window.innerHeight - 0.5) * 5;
        hero.style.setProperty('--hero-shift-x', `${x}px`);
        hero.style.setProperty('--hero-shift-y', `${y}px`);
      });
    }, { passive: true });
  }

  // Keep the mobile menu button's accessibility state in sync with the existing menu script.
  const toggle = document.querySelector('.navbar-toggle');
  const nav = document.querySelector('.navbar-nav');
  if (toggle && nav) {
    const syncMenu = () => {
      const expanded = toggle.getAttribute('aria-expanded') === 'true';
      nav.setAttribute('aria-hidden', String(!expanded && window.innerWidth <= 900));
    };
    syncMenu();
    toggle.addEventListener('click', () => requestFrame(syncMenu));
    window.addEventListener('resize', syncMenu, { passive: true });
  }
})();
