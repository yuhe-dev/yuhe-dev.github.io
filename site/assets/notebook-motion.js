(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  const links = [...document.querySelectorAll('.top-nav a[href^="#"]')];
  const sections = links.map(link => document.getElementById(link.hash.slice(1)));
  const header = document.querySelector('.site-header');

  // 3C-1 Proportional Section Reading-Progress Track
  const readingTrack = document.getElementById('readingTrack');
  const trackSegs = readingTrack ? [...readingTrack.querySelectorAll('.track-seg')] : [];
  const trackActiveLabel = document.getElementById('trackActiveLabel');
  const trackPct = document.getElementById('trackPct');

  const trackZones = [
    { label: 'About', ids: ['about', 'interests-title'], fallbackWeight: 22 },
    { label: 'News', ids: ['news'], fallbackWeight: 14 },
    { label: 'Research', ids: ['research'], fallbackWeight: 44 },
    { label: 'Background', ids: ['education', 'experience', 'honors'], fallbackWeight: 20 }
  ];
  let zoneWeights = trackZones.map(z => z.fallbackWeight / 100);

  const measureZones = () => {
    if (!readingTrack) return;
    const heights = trackZones.map(zone => {
      if (zone.label === 'About') {
        const bio = document.getElementById('about');
        const opp = document.querySelector('.opportunity');
        const ints = document.querySelector('.interests-section');
        return (bio?.offsetHeight || 0) + (opp?.offsetHeight || 0) + (ints?.offsetHeight || 0);
      }
      return zone.ids.reduce((sum, id) => sum + (document.getElementById(id)?.offsetHeight || 0), 0);
    });
    const total = heights.reduce((a, b) => a + b, 0);
    if (total <= 0) return;
    const clamped = heights.map(h => Math.max(0.08, h / total));
    const normSum = clamped.reduce((a, b) => a + b, 0);
    zoneWeights = clamped.map(w => w / normSum);
    readingTrack.style.gridTemplateColumns = zoneWeights.map(w => `${(w * 100).toFixed(2)}fr`).join(' ');
  };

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
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    if (window.scrollY > 0 && ratio >= 0.995) {
      current = sections.length - 1;
    }
    links.forEach((link, index) => {
      if (index === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });

    // Update 3C-1 proportional reading-progress track
    if (readingTrack && trackSegs.length === zoneWeights.length) {
      let acc = 0;
      trackSegs.forEach((seg, i) => {
        const start = acc;
        const w = zoneWeights[i];
        acc += w;
        const local = Math.min(1, Math.max(0, (ratio - start) / w));
        const fill = seg.querySelector('.track-fill');
        if (fill) fill.style.width = `${local * 100}%`;
      });

      const activeZoneIndex = current === 0 ? 0 : current === 1 ? 1 : current === 2 ? 2 : 3;
      if (trackActiveLabel) trackActiveLabel.textContent = trackZones[activeZoneIndex]?.label || 'About';
      if (trackPct) trackPct.textContent = `${Math.round(ratio * 100)}%`;
    }
  };

  const scheduleUpdate = () => {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(updateScrollState);
  };

  trackSegs.forEach(seg => {
    seg.addEventListener('click', () => {
      const targetId = seg.dataset.target;
      const target = targetId && document.getElementById(targetId);
      if (target) target.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    });
  });

  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', () => {
    measureZones();
    scheduleUpdate();
  });
  window.addEventListener('pageshow', () => {
    measureZones();
    scheduleUpdate();
  });
  document.fonts?.ready.then(() => {
    measureZones();
    scheduleUpdate();
  });
  document.querySelectorAll('.news-archive').forEach(el => {
    el.addEventListener('toggle', () => {
      measureZones();
      scheduleUpdate();
    });
  });
  measureZones();
  updateScrollState();

  // =========================================================================
  // 3C-2: Semantic Lens Wordmark Sync + 3B: Per-Glyph 2D Variable-Font Field
  // =========================================================================
  const wordmark = document.getElementById('nameWordmark');
  const glyphs = wordmark ? [...wordmark.querySelectorAll('.glyph')] : [];

  const lensTrackColors = {
    default: 'var(--warm)',
    data: 'var(--pillar-data)',
    agents: 'var(--pillar-agents)',
    human: 'var(--pillar-human)'
  };

  // Baseline per-glyph variable axes for each semantic lens (used by 3B cursor field)
  const lensAxes = {
    default: [
      { w: 520, s: 15, o: 72 },
      { w: 400, s: 100, o: 72 },
      { w: 520, s: 15, o: 72 },
      { w: 400, s: 100, o: 72 }
    ],
    data: [
      { w: 620, s: 0, o: 144 },
      { w: 460, s: 0, o: 144 },
      { w: 620, s: 0, o: 144 },
      { w: 460, s: 0, o: 144 }
    ],
    agents: [
      { w: 380, s: 35, o: 72 },
      { w: 470, s: 55, o: 72 },
      { w: 580, s: 70, o: 72 },
      { w: 700, s: 90, o: 72 }
    ],
    human: [
      { w: 520, s: 100, o: 36 },
      { w: 440, s: 100, o: 36 },
      { w: 520, s: 100, o: 36 },
      { w: 440, s: 100, o: 36 }
    ]
  };

  let lockedLens = 'default';
  let activeLens = 'default';

  const setSemanticLens = (lens, lock = false) => {
    const normalized = lensAxes[lens] ? lens : 'default';
    if (lock) lockedLens = normalized;
    activeLens = normalized;
    if (wordmark) wordmark.dataset.lens = normalized;
    if (readingTrack) {
      readingTrack.style.setProperty('--track-color', lensTrackColors[normalized] || 'var(--warm)');
    }
  };

  // 3B: Continuous cursor proximity field over `Yu He` (built atop active 3C lens)
  if (wordmark && glyphs.length === 4) {
    const clearGlyphInline = () => {
      glyphs.forEach(g => {
        g.style.transition = '';
        g.style.fontVariationSettings = '';
        g.style.color = '';
      });
    };

    wordmark.addEventListener('mousemove', (e) => {
      if (reducedMotion.matches || !finePointer.matches) return;
      const baseSet = lensAxes[activeLens] || lensAxes.default;
      const accentColor = lensTrackColors[activeLens] || 'var(--warm)';

      glyphs.forEach((g, idx) => {
        const rect = g.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = e.clientX - cx;
        const dy = (e.clientY - cy) * 0.55;
        const dist = Math.hypot(dx, dy);
        const prox = Math.exp(-(dist * dist) / (2 * 54 * 54));

        const base = baseSet[idx];
        const w = Math.min(800, Math.round(base.w + prox * 230));
        const s = Math.min(100, Math.round(base.s + (100 - base.s) * prox));
        const o = Math.min(144, Math.round(base.o + prox * 48));

        g.style.transition = 'font-variation-settings 65ms linear, color 140ms ease';
        g.style.fontVariationSettings = `"SOFT" ${s}, "opsz" ${o}, "wght" ${w}`;
        g.style.color = prox > 0.56 ? accentColor : '';
      });
    });

    wordmark.addEventListener('mouseleave', clearGlyphInline);
  }

  // Hovering Research Interests columns or paper rows previews their semantic lens
  document.querySelectorAll('.interest-card[data-lens], #research .paper[data-lens]').forEach(item => {
    item.addEventListener('mouseenter', () => {
      if (!finePointer.matches) return;
      setSemanticLens(item.dataset.lens, false);
    });
    item.addEventListener('mouseleave', () => {
      setSemanticLens(lockedLens, false);
    });
  });

  // Progressive-enhancement research theme filter (also locks 3C-2 semantic lens)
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
    setSemanticLens(theme === 'all' ? 'default' : theme, true);
    measureZones();
    scheduleUpdate();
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
