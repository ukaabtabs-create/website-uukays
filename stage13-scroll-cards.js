/* UKAABTABS® — Stage 13 scroll-linked visual cards */
(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) return;

  const targets = [
    ...document.querySelectorAll('.page-home .about-images img'),
    ...document.querySelectorAll('.page-home .works-mosaic .work-box'),
    ...document.querySelectorAll('.page-home .news-track .news-card')
  ];
  if (!targets.length) return;

  let scheduled = false;
  const update = () => {
    const height = Math.max(window.innerHeight, 1);
    targets.forEach((element) => {
      const rect = element.getBoundingClientRect();
      const start = height * 0.92;
      const end = height * 0.24;
      const progress = Math.max(0, Math.min(1, (start - rect.top) / (start - end)));
      element.style.setProperty('--card-scroll-progress', progress.toFixed(3));
      element.classList.toggle('is-scroll-card-active', progress > 0.15 && progress < 1);
    });
    scheduled = false;
  };
  const requestUpdate = () => {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(update);
  };

  update();
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate, { passive: true });
})();
