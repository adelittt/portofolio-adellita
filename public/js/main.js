(function () {
  'use strict';

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 0. Cute Pastel Preloader & Animasi Masuk Halaman (Hero Entrance Choreography)
  const preloader = document.getElementById('page-preloader');

  function revealPage() {
    if (document.body.classList.contains('is-loaded')) return;
    if (preloader) {
      preloader.classList.add('is-hidden');
      preloader.setAttribute('aria-hidden', 'true');
    }
    document.body.classList.add('is-loaded');
  }

  if (prefersReducedMotion || !preloader) {
    revealPage();
  } else {
    const startTime = Date.now();
    const minDuration = 1350;
    const maxDuration = 2400;

    function finishPreloader() {
      const elapsed = Date.now() - startTime;
      const wait = Math.max(0, minDuration - elapsed);
      window.setTimeout(revealPage, wait);
    }

    if (document.readyState === 'complete') {
      finishPreloader();
    } else {
      window.addEventListener('load', finishPreloader, { once: true });
    }

    // Pengaman agar halaman selalu terbuka meski aset eksternal lambat
    window.setTimeout(revealPage, maxDuration);
  }

  // 1. Mode Gelap / Terang
  const themeToggle = document.getElementById('theme-toggle');
  const themeIcon = document.getElementById('theme-icon');

  function updateThemeIcon(theme) {
    if (themeIcon) {
      themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
    }
  }

  updateThemeIcon(document.documentElement.getAttribute('data-theme') || 'light');

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const nextTheme =
        document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', nextTheme);
      updateThemeIcon(nextTheme);
      try {
        localStorage.setItem('portfolio_theme', nextTheme);
      } catch {
        // Abaikan jika penyimpanan lokal dinonaktifkan browser
      }
    });
  }

  // 2. Menu Navigasi Mobile
  const navToggle = document.getElementById('nav-toggle');
  const navDrawer = document.getElementById('nav-mobile-drawer');

  if (navToggle && navDrawer) {
    navToggle.addEventListener('click', () => {
      const isOpen = navDrawer.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
    });

    navDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navDrawer.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // 3. Scroll Progress Bar, Navigasi Clean URL (Tanpa #) & Indikator Menu Aktif
  const scrollProgress = document.getElementById('scroll-progress');
  const navLinks = Array.from(document.querySelectorAll('.nav-group-right-links .nav-link, .nav-group-center .nav-link'));
  const SECTION_PATH_MAP = {
    '/': 'beranda',
    '/tentang': 'tentang',
    '/project': 'project',
    '/experience': 'experience',
    '/skills': 'skills',
    '/kontak': 'kontak',
  };
  const ID_TO_PATH = {
    beranda: '/',
    tentang: '/tentang',
    project: '/project',
    experience: '/experience',
    skills: '/skills',
    kontak: '/kontak',
  };
  const sections = ['beranda', 'tentang', 'project', 'experience', 'skills', 'kontak']
    .map((id) => document.getElementById(id))
    .filter(Boolean);
  const isHomePage = sections.length > 0;

  function scrollToSectionById(sectionId, instant) {
    if (!sectionId || sectionId === 'beranda') {
      window.scrollTo({ top: 0, behavior: instant || prefersReducedMotion ? 'auto' : 'smooth' });
      return;
    }
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: instant || prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
    }
  }

  if (isHomePage) {
    // Jika pengunjung datang lewat tautan lama /#project, bersihkan jadi /project
    if (window.location.hash) {
      const hashId = window.location.hash.replace(/^#/, '');
      if (ID_TO_PATH[hashId]) {
        window.history.replaceState(null, '', ID_TO_PATH[hashId]);
        scrollToSectionById(hashId, true);
      }
    } else if (SECTION_PATH_MAP[window.location.pathname] && window.location.pathname !== '/') {
      const initialId = SECTION_PATH_MAP[window.location.pathname];
      window.setTimeout(() => scrollToSectionById(initialId, false), 120);
    }

    // Intercept klik tautan bagian halaman agar smooth scroll dengan URL bersih (tanpa #)
    document.addEventListener('click', (event) => {
      const link = event.target.closest('a[href]');
      if (!link || link.target === '_blank' || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }

      let targetUrl;
      try {
        targetUrl = new URL(link.getAttribute('href'), window.location.origin);
      } catch {
        return;
      }

      if (targetUrl.origin !== window.location.origin) return;

      const mappedId = SECTION_PATH_MAP[targetUrl.pathname];
      if (!mappedId) return;

      event.preventDefault();
      const cleanPath = ID_TO_PATH[mappedId];
      if (window.location.pathname !== cleanPath || window.location.hash) {
        window.history.pushState(null, '', cleanPath);
      }
      scrollToSectionById(mappedId, false);
    });

    window.addEventListener('popstate', () => {
      const mappedId = SECTION_PATH_MAP[window.location.pathname];
      if (mappedId) {
        scrollToSectionById(mappedId, false);
      }
    });
  }

  function updateScrollUI() {
    const scrollTop = window.scrollY || 0;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;

    if (scrollProgress && docHeight > 0) {
      const pct = Math.min(100, Math.max(0, (scrollTop / docHeight) * 100));
      scrollProgress.style.width = `${pct.toFixed(1)}%`;
    }

    let activeId = 'beranda';
    for (const sec of sections) {
      if (scrollTop >= sec.offsetTop - 160) {
        activeId = sec.id;
      }
    }

    const activePath = ID_TO_PATH[activeId] || '/';
    navLinks.forEach((link) => {
      const href = link.getAttribute('href') || '';
      link.classList.toggle('is-active', href === activePath);
    });
  }

  window.addEventListener('scroll', updateScrollUI, { passive: true });
  updateScrollUI();

  // 4. Staggered Scroll Reveal & Animasi Skill Bar
  const revealElements = document.querySelectorAll('.reveal');

  function animateSkillBars(container) {
    container.querySelectorAll('.skill-bar-fill').forEach((bar, idx) => {
      const level = Number(bar.getAttribute('data-level')) || 0;
      window.setTimeout(() => {
        bar.style.width = `${Math.min(100, Math.max(0, level))}%`;
      }, idx * 60);
    });
  }

  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        let visibleBatchIndex = 0;
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const delay = visibleBatchIndex * 90;
            visibleBatchIndex++;
            window.setTimeout(() => {
              entry.target.classList.add('is-visible');
              animateSkillBars(entry.target);
            }, delay);
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );

    revealElements.forEach((el) => observer.observe(el));
  } else {
    revealElements.forEach((el) => {
      el.classList.add('is-visible');
      animateSkillBars(el);
    });
  }

  // 6. Glass Spotlight & Subtle 3D Tilt Interaktif Mengikuti Kursor
  if (!prefersReducedMotion) {
    document.querySelectorAll('.js-glass-card').forEach((card) => {
      card.addEventListener('mousemove', (event) => {
        const rect = card.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        card.style.setProperty('--mx', `${x.toFixed(0)}px`);
        card.style.setProperty('--my', `${y.toFixed(0)}px`);

        const rotateY = ((x / rect.width) - 0.5) * 3.2;
        const rotateX = (0.5 - (y / rect.height)) * 3.2;
        card.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-3px)`;
      });

      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });

    const parallaxItems = Array.from(document.querySelectorAll('.js-parallax'));
    const heroFolder = document.getElementById('hero-folder');

    if (parallaxItems.length > 0 && heroFolder) {
      let mx = 0;
      let my = 0;
      let rafId = null;

      function applyParallax() {
        rafId = null;
        parallaxItems.forEach((el) => {
          const speed = Number(el.getAttribute('data-speed')) || 0.03;
          const sy = my * speed * 90;
          const sx = mx * speed * 90;
          el.style.translate = `${sx.toFixed(1)}px ${sy.toFixed(1)}px`;
        });
      }

      function schedule() {
        if (rafId === null) rafId = window.requestAnimationFrame(applyParallax);
      }

      heroFolder.addEventListener('mousemove', (e) => {
        const r = heroFolder.getBoundingClientRect();
        mx = (e.clientX - r.left) / r.width - 0.5;
        my = (e.clientY - r.top) / r.height - 0.5;
        schedule();
      });

      heroFolder.addEventListener('mouseleave', () => {
        mx = 0;
        my = 0;
        schedule();
      });
    }
  }

  // 6. Filter Kategori Project
  const filterButtons = document.querySelectorAll('.filter-btn');
  const projectCards = document.querySelectorAll('.project-card');

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const selected = btn.getAttribute('data-filter') || 'all';

      filterButtons.forEach((item) => {
        const active = item === btn;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-selected', String(active));
      });

      projectCards.forEach((card) => {
        const category = card.getAttribute('data-category') || '';
        const shouldShow = selected === 'all' || category === selected;
        card.classList.toggle('is-hidden', !shouldShow);
        if (shouldShow) {
          card.classList.add('is-visible');
        }
      });
    });
  });

  // 7. Slider / Carousel Dokumentasi Foto pada Halaman Detail Project
  const slider = document.getElementById('project-slider');
  const sliderTrack = document.getElementById('slider-track');
  const sliderPrev = document.getElementById('slider-prev');
  const sliderNext = document.getElementById('slider-next');
  const sliderCounter = document.getElementById('slider-counter');
  const sliderCaption = document.getElementById('slider-caption');
  const sliderViewport = document.getElementById('slider-viewport');
  const thumbButtons = Array.from(document.querySelectorAll('.slider-thumb-btn'));

  if (slider && sliderTrack) {
    const totalSlides = Number(slider.getAttribute('data-total')) || 1;
    let currentIndex = 0;

    function goToSlide(index) {
      currentIndex = ((index % totalSlides) + totalSlides) % totalSlides;
      sliderTrack.style.transform = `translateX(-${currentIndex * 100}%)`;

      if (sliderCounter) {
        sliderCounter.textContent = `${currentIndex + 1} / ${totalSlides}`;
      }

      thumbButtons.forEach((btn, idx) => {
        const active = idx === currentIndex;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
        if (active && sliderCaption) {
          sliderCaption.textContent = btn.getAttribute('data-caption') || '';
        }
      });
    }

    if (sliderPrev) {
      sliderPrev.addEventListener('click', () => goToSlide(currentIndex - 1));
    }

    if (sliderNext) {
      sliderNext.addEventListener('click', () => goToSlide(currentIndex + 1));
    }

    thumbButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-slide-index')) || 0;
        goToSlide(idx);
      });
    });

    document.addEventListener('keydown', (event) => {
      if (totalSlides <= 1) return;
      if (event.key === 'ArrowLeft') goToSlide(currentIndex - 1);
      if (event.key === 'ArrowRight') goToSlide(currentIndex + 1);
    });

    if (sliderViewport && totalSlides > 1) {
      let touchStartX = 0;
      sliderViewport.addEventListener(
        'touchstart',
        (event) => {
          touchStartX = event.changedTouches[0].clientX;
        },
        { passive: true }
      );
      sliderViewport.addEventListener(
        'touchend',
        (event) => {
          const deltaX = event.changedTouches[0].clientX - touchStartX;
          if (Math.abs(deltaX) > 40) {
            goToSlide(deltaX < 0 ? currentIndex + 1 : currentIndex - 1);
          }
        },
        { passive: true }
      );
    }
  }
  // 8. Tombol Salin Email ke Clipboard di Kartu Contact
  document.querySelectorAll('.js-copy-email').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const text = btn.getAttribute('data-copy-text') || '';
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        btn.textContent = 'Tersalin ✓';
        btn.classList.add('is-copied');
        window.setTimeout(() => {
          btn.textContent = 'Salin';
          btn.classList.remove('is-copied');
        }, 2000);
      } catch {
        btn.textContent = 'Gagal';
      }
    });
  });

  // 9. Experience Curving S-Road Timeline (Dynamic SVG Path + Scroll Progress + Filter)
  const roadmapStage = document.getElementById('experience-roadmap');
  const roadmapSvg = document.getElementById('roadmap-svg');
  const pathBase = document.getElementById('roadmap-path-base');
  const pathProgress = document.getElementById('roadmap-path-progress');
  const pathDashes = document.getElementById('roadmap-path-dashes');
  const chevronsGroup = document.getElementById('roadmap-chevrons');
  const roadmapRows = Array.from(document.querySelectorAll('.roadmap-row'));
  const roadmapFilterBtns = Array.from(document.querySelectorAll('.roadmap-filter-btn'));
  const roadmapCount = document.getElementById('roadmap-count');

  if (roadmapStage && roadmapSvg && pathBase && pathProgress && pathDashes && roadmapRows.length > 0) {
    let totalRoadLength = 0;

    function buildRoadmapCurve() {
      const visibleRows = roadmapRows.filter((row) => !row.classList.contains('is-hidden'));
      const stageRect = roadmapStage.getBoundingClientRect();

      if (roadmapCount) {
        roadmapCount.textContent = String(visibleRows.length);
      }

      if (visibleRows.length < 2) {
        pathBase.setAttribute('d', '');
        pathProgress.setAttribute('d', '');
        pathDashes.setAttribute('d', '');
        if (chevronsGroup) chevronsGroup.replaceChildren();
        totalRoadLength = 0;
        return;
      }

      const points = visibleRows
        .map((row) => {
          const pin = row.querySelector('.roadmap-pin');
          if (!pin) return null;
          const r = pin.getBoundingClientRect();
          return {
            x: r.left - stageRect.left + r.width / 2,
            y: r.top - stageRect.top + r.height / 2,
          };
        })
        .filter(Boolean);

      if (points.length < 2) return;

      roadmapSvg.setAttribute('viewBox', `0 0 ${Math.max(1, stageRect.width)} ${Math.max(1, stageRect.height)}`);

      let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
      for (let i = 0; i < points.length - 1; i++) {
        const p1 = points[i];
        const p2 = points[i + 1];
        const dy = p2.y - p1.y;
        const cp1x = p1.x;
        const cp1y = p1.y + dy * 0.52;
        const cp2x = p2.x;
        const cp2y = p2.y - dy * 0.52;
        d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
      }

      pathBase.setAttribute('d', d);
      pathProgress.setAttribute('d', d);
      pathDashes.setAttribute('d', d);

      totalRoadLength = pathProgress.getTotalLength();
      pathProgress.style.strokeDasharray = `${totalRoadLength}`;

      // Tambahkan penanda panah kecil di tengah tiap segmen kurva
      if (chevronsGroup) {
        chevronsGroup.replaceChildren();
        const segCount = points.length - 1;
        for (let i = 0; i < segCount; i++) {
          const midLen = totalRoadLength * ((i + 0.5) / segCount);
          const pt = pathProgress.getPointAtLength(midLen);
          const ptAhead = pathProgress.getPointAtLength(Math.min(totalRoadLength, midLen + 6));
          const angleDeg = (Math.atan2(ptAhead.y - pt.y, ptAhead.x - pt.x) * 180) / Math.PI;

          const ns = 'http://www.w3.org/2000/svg';
          const g = document.createElementNS(ns, 'g');
          g.setAttribute('transform', `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) rotate(${angleDeg.toFixed(1)})`);

          const circle = document.createElementNS(ns, 'circle');
          circle.setAttribute('r', '9');
          circle.setAttribute('class', 'roadmap-chevron-bg');

          const tri = document.createElementNS(ns, 'polygon');
          tri.setAttribute('points', '-3,-4 4.5,0 -3,4');
          tri.setAttribute('class', 'roadmap-chevron-arrow');

          g.appendChild(circle);
          g.appendChild(tri);
          chevronsGroup.appendChild(g);
        }
      }

      updateRoadmapScroll();
    }

    function updateRoadmapScroll() {
      if (totalRoadLength <= 0) return;
      const stageRect = roadmapStage.getBoundingClientRect();
      const viewportMid = window.innerHeight * 0.62;
      const rawProgress = (viewportMid - stageRect.top) / Math.max(1, stageRect.height);
      const clamped = Math.min(1, Math.max(0.08, rawProgress));
      const offset = totalRoadLength * (1 - clamped);
      pathProgress.style.strokeDashoffset = `${offset.toFixed(1)}`;

      roadmapRows.forEach((row) => {
        if (row.classList.contains('is-hidden')) return;
        const pin = row.querySelector('.roadmap-pin');
        if (!pin) return;
        const pinRect = pin.getBoundingClientRect();
        pin.classList.toggle('is-active', pinRect.top <= viewportMid + 30);
      });
    }

    roadmapFilterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.getAttribute('data-roadmap-filter') || 'all';
        roadmapFilterBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', String(active));
        });

        let visibleIdx = 0;
        roadmapRows.forEach((row) => {
          const cat = row.getAttribute('data-roadmap-cat') || '';
          const show = filter === 'all' || cat === filter;
          row.classList.toggle('is-hidden', !show);
          if (show) {
            row.classList.add('is-visible');
            visibleIdx++;
          }
        });

        window.requestAnimationFrame(buildRoadmapCurve);
      });
    });

    window.addEventListener('resize', buildRoadmapCurve, { passive: true });
    window.addEventListener('scroll', updateRoadmapScroll, { passive: true });
    window.addEventListener('load', buildRoadmapCurve, { once: true });
    window.setTimeout(buildRoadmapCurve, 200);
  }
})();
