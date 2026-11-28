(() => {
  const links = [...document.querySelectorAll('.top-nav a[href^="#"]')];
  const sections = links.map(link => document.getElementById(link.hash.slice(1)));
  const header = document.querySelector('.site-header');
  let scheduled = false;

  const updateScrollState = () => {
    scheduled = false;
    const headerHeight = header?.getBoundingClientRect().height || 60;
    header?.classList.toggle('is-scrolled', window.scrollY > 8);

    const readingLine = headerHeight + 56;
    let current = 0;
    sections.forEach((section, index) => {
      if (section && section.getBoundingClientRect().top <= readingLine) current = index;
    });
    if (window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) {
      current = sections.length - 1;
    }
    links.forEach((link, index) => {
      if (index === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  };

  const scheduleUpdate = () => {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(updateScrollState);
  };

  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate);
  window.addEventListener('pageshow', scheduleUpdate);
  document.fonts?.ready.then(scheduleUpdate);
  updateScrollState();

  // Progressive-enhancement research theme filter
  const filterGroup = document.querySelector('.research-filters');
  const filterButtons = [...document.querySelectorAll('.filter-btn')];
  const papers = [...document.querySelectorAll('#research .paper')];

  const applyFilter = (theme) => {
    filterButtons.forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.filter === theme));
    });
    papers.forEach(paper => {
      const themes = (paper.dataset.themes || '').split(/\s+/);
      paper.hidden = theme !== 'all' && !themes.includes(theme);
    });
  };

  if (filterGroup && filterButtons.length && papers.length) {
    filterGroup.hidden = false;
    filterButtons.forEach(btn => {
      btn.addEventListener('click', () => applyFilter(btn.dataset.filter || 'all'));
    });
  }

  // Jumping from a Research Interests chip ensures the paper is visible and briefly highlighted
  document.querySelectorAll('a[data-paper-jump]').forEach(link => {
    link.addEventListener('click', () => {
      const targetId = link.dataset.paperJump;
      const target = targetId && document.getElementById(targetId);
      if (!target) return;
      if (target.hidden) applyFilter('all');
      target.classList.remove('is-highlighted');
      void target.offsetWidth;
      target.classList.add('is-highlighted');
      window.setTimeout(() => target.classList.remove('is-highlighted'), 1400);
    });
  });
})();
