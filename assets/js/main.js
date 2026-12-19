/**
 * Noahide Community, Inc. — Institutional Motion & Interaction Engine
 * Open-Source Stack: Lenis + GSAP/ScrollTrigger + Lucide Icons + Lite YouTube Embed
 */
(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!prefersReducedMotion) {
    document.documentElement.classList.add('js-ready');
  }

  let lenisInstance = null;

  /* --------------------------------------------------------------------------
     1. Lucide Thin-Stroke Icons Initialization
     -------------------------------------------------------------------------- */
  function initIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons({
        attrs: {
          'stroke-width': '1.6',
          'aria-hidden': 'true'
        }
      });
    }
  }

  /* --------------------------------------------------------------------------
     2. Lenis Inertia Scroll + GSAP ScrollTrigger Sync
     -------------------------------------------------------------------------- */
  function initSmoothScroll() {
    if (prefersReducedMotion) return;
    if (typeof window.Lenis === 'undefined') return;

    lenisInstance = new window.Lenis({
      duration: 1.05,
      easing: function (t) {
        return Math.min(1, 1.001 - Math.pow(2, -10 * t));
      },
      smoothWheel: true,
      syncTouch: false
    });

    if (window.gsap && window.ScrollTrigger) {
      window.gsap.registerPlugin(window.ScrollTrigger);
      lenisInstance.on('scroll', window.ScrollTrigger.update);
      window.gsap.ticker.add(function (time) {
        lenisInstance.raf(time * 1000);
      });
      window.gsap.ticker.lagSmoothing(0);
    } else {
      function raf(time) {
        lenisInstance.raf(time);
        requestAnimationFrame(raf);
      }
      requestAnimationFrame(raf);
    }

    // Smooth anchor scrolling for same-page hash links
    document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
      anchor.addEventListener('click', function (e) {
        const targetId = anchor.getAttribute('href');
        if (!targetId || targetId === '#') return;
        const targetEl = document.querySelector(targetId);
        if (targetEl && lenisInstance) {
          e.preventDefault();
          lenisInstance.scrollTo(targetEl, { offset: -92 });
          history.pushState(null, '', targetId);
        }
      });
    });
  }

  /* --------------------------------------------------------------------------
     3. Sticky Header, Accessible Dropdowns & Mobile Drawer
     -------------------------------------------------------------------------- */
  function initHeaderAndNavigation() {
    const header = document.querySelector('.site-header');
    if (header) {
      const updateHeaderScroll = function () {
        if (window.scrollY > 16) {
          header.classList.add('is-scrolled');
        } else {
          header.classList.remove('is-scrolled');
        }
      };
      updateHeaderScroll();
      window.addEventListener('scroll', updateHeaderScroll, { passive: true });
    }

    // Desktop Dropdowns (Hover with intent delay + Click + Keyboard Escape/Arrows)
    const dropdowns = Array.from(document.querySelectorAll('.nav-dropdown'));

    function closeAllDropdowns(exceptDropdown) {
      dropdowns.forEach(function (dd) {
        if (dd !== exceptDropdown) {
          dd.classList.remove('is-open');
          const btn = dd.querySelector('.nav-dropdown-trigger');
          if (btn) btn.setAttribute('aria-expanded', 'false');
        }
      });
    }

    dropdowns.forEach(function (dd) {
      const trigger = dd.querySelector('.nav-dropdown-trigger');
      const menu = dd.querySelector('.nav-dropdown-menu');
      if (!trigger || !menu) return;

      let closeTimer = null;
      let hoverOpenedAt = 0;

      function openMenu(fromHover) {
        clearTimeout(closeTimer);
        const wasOpen = dd.classList.contains('is-open');
        closeAllDropdowns(dd);
        dd.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
        if (fromHover && !wasOpen) {
          hoverOpenedAt = Date.now();
        }
      }

      function scheduleClose() {
        clearTimeout(closeTimer);
        closeTimer = setTimeout(function () {
          dd.classList.remove('is-open');
          trigger.setAttribute('aria-expanded', 'false');
        }, 150);
      }

      dd.addEventListener('mouseenter', function () {
        openMenu(true);
      });
      dd.addEventListener('mouseleave', scheduleClose);

      trigger.addEventListener('click', function (e) {
        e.preventDefault();
        const isOpen = dd.classList.contains('is-open');
        const justOpenedByHover = Date.now() - hoverOpenedAt < 450;
        if (isOpen && !justOpenedByHover) {
          dd.classList.remove('is-open');
          trigger.setAttribute('aria-expanded', 'false');
        } else {
          hoverOpenedAt = 0;
          openMenu(false);
        }
      });

      trigger.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          openMenu(false);
          const firstLink = menu.querySelector('a');
          if (firstLink) firstLink.focus();
        }
      });

      dd.addEventListener('focusout', function (e) {
        if (!dd.contains(e.relatedTarget)) {
          dd.classList.remove('is-open');
          trigger.setAttribute('aria-expanded', 'false');
        }
      });
    });

    document.addEventListener('click', function (e) {
      if (!e.target.closest('.nav-dropdown')) {
        closeAllDropdowns(null);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeAllDropdowns(null);
      }
    });

    // Responsive Mobile Drawer
    const drawerOpenBtn = document.getElementById('mobile-menu-open');
    const drawerCloseBtn = document.getElementById('mobile-menu-close');
    const drawerBackdrop = document.getElementById('mobile-drawer-backdrop');
    const drawerPanel = document.getElementById('mobile-drawer-panel');

    function setMobileDrawer(open) {
      if (!drawerBackdrop || !drawerPanel || !drawerOpenBtn) return;
      if (open) {
        drawerBackdrop.classList.add('is-open');
        drawerPanel.classList.add('is-open');
        drawerPanel.removeAttribute('inert');
        drawerOpenBtn.setAttribute('aria-expanded', 'true');
        document.body.style.overflow = 'hidden';
        if (lenisInstance) lenisInstance.stop();
        if (drawerCloseBtn) drawerCloseBtn.focus();
      } else {
        drawerBackdrop.classList.remove('is-open');
        drawerPanel.classList.remove('is-open');
        drawerPanel.setAttribute('inert', '');
        drawerOpenBtn.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
        if (lenisInstance) lenisInstance.start();
      }
    }

    if (drawerOpenBtn) {
      drawerOpenBtn.addEventListener('click', function () {
        setMobileDrawer(true);
      });
    }
    if (drawerCloseBtn) {
      drawerCloseBtn.addEventListener('click', function () {
        setMobileDrawer(false);
        if (drawerOpenBtn) drawerOpenBtn.focus();
      });
    }
    if (drawerBackdrop) {
      drawerBackdrop.addEventListener('click', function (e) {
        if (e.target === drawerBackdrop) {
          setMobileDrawer(false);
        }
      });
    }

    if (drawerPanel) {
      drawerPanel.querySelectorAll('a').forEach(function (link) {
        link.addEventListener('click', function () {
          setMobileDrawer(false);
        });
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drawerPanel && drawerPanel.classList.contains('is-open')) {
        setMobileDrawer(false);
        if (drawerOpenBtn) drawerOpenBtn.focus();
      }
    });

    // Mobile Submenu Accordions
    document.querySelectorAll('[data-mobile-accordion]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const targetId = btn.getAttribute('aria-controls');
        const subMenu = targetId ? document.getElementById(targetId) : null;
        if (!subMenu) return;
        const expanded = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', String(!expanded));
        subMenu.classList.toggle('hidden', expanded);
        const icon = btn.querySelector('.mobile-acc-chevron');
        if (icon) {
          icon.style.transform = expanded ? 'rotate(0deg)' : 'rotate(180deg)';
        }
      });
    });
  }

  /* --------------------------------------------------------------------------
     4. GSAP + ScrollTrigger Masked Fade-Up Reveals
     -------------------------------------------------------------------------- */
  function initScrollReveals() {
    const revealEls = Array.from(document.querySelectorAll('[data-reveal]'));
    if (!revealEls.length) return;

    if (prefersReducedMotion) {
      revealEls.forEach(function (el) {
        el.classList.add('is-revealed');
      });
      return;
    }

    if (window.gsap && window.ScrollTrigger) {
      window.gsap.registerPlugin(window.ScrollTrigger);

      window.ScrollTrigger.batch(revealEls, {
        start: 'top 89%',
        once: true,
        onEnter: function (batch) {
          batch.forEach(function (el, index) {
            const customDelay = parseFloat(el.getAttribute('data-reveal-delay') || '0');
            const totalDelayMs = (customDelay + index * 0.07) * 1000;
            setTimeout(function () {
              el.classList.add('is-revealed');
            }, totalDelayMs);
          });
        }
      });
    } else if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12 });

      revealEls.forEach(function (el) {
        observer.observe(el);
      });
    } else {
      revealEls.forEach(function (el) {
        el.classList.add('is-revealed');
      });
    }

    // Safeguard for viewport resizes, hash jumps, or fast keyboard End/PageDown jumps
    let rafPending = false;
    function revealPassedElements() {
      rafPending = false;
      const cutoff = window.innerHeight * 0.94;
      revealEls.forEach(function (el) {
        if (!el.classList.contains('is-revealed') && el.getBoundingClientRect().top <= cutoff) {
          el.classList.add('is-revealed');
        }
      });
    }
    window.addEventListener('scroll', function () {
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(revealPassedElements);
      }
    }, { passive: true });
    window.addEventListener('resize', function () {
      requestAnimationFrame(revealPassedElements);
    }, { passive: true });
    requestAnimationFrame(revealPassedElements);
  }

  /* --------------------------------------------------------------------------
     5. Seven Laws Page: Scroll-Drawn Vertical Blue Spine & Active Nodes
     -------------------------------------------------------------------------- */
  function initSevenLawsSpine() {
    const timelineContainer = document.getElementById('seven-laws-timeline');
    const spineProgress = document.getElementById('laws-spine-progress');
    const lawItems = Array.from(document.querySelectorAll('.law-timeline-item'));

    if (!timelineContainer || !spineProgress || !lawItems.length) return;

    if (prefersReducedMotion) {
      spineProgress.style.transform = 'scaleY(1)';
      lawItems.forEach(function (item) {
        item.classList.add('is-active');
      });
      return;
    }

    if (window.gsap && window.ScrollTrigger) {
      window.gsap.registerPlugin(window.ScrollTrigger);

      window.gsap.fromTo(
        spineProgress,
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: timelineContainer,
            start: 'top 58%',
            end: 'bottom 68%',
            scrub: 0.35
          }
        }
      );

      lawItems.forEach(function (item) {
        window.ScrollTrigger.create({
          trigger: item,
          start: 'top 64%',
          end: 'bottom 36%',
          onEnter: function () {
            item.classList.add('is-active');
          },
          onEnterBack: function () {
            item.classList.add('is-active');
          },
          onLeaveBack: function () {
            item.classList.remove('is-active');
          }
        });
      });
    }
  }

  /* --------------------------------------------------------------------------
     6. Teachings Page: Filterable Archive with URL Query Sync
     -------------------------------------------------------------------------- */
  function initTeachingsFilter() {
    const filterBar = document.querySelector('[data-teachings-filter]');
    if (!filterBar) return;

    const tabs = Array.from(filterBar.querySelectorAll('[data-filter-category]'));
    const cards = Array.from(document.querySelectorAll('[data-teaching-card]'));
    const statusLive = document.getElementById('teachings-filter-status');

    function applyFilter(category, pushUrl) {
      const normalized = category || 'all';

      tabs.forEach(function (tab) {
        const isMatch = tab.getAttribute('data-filter-category') === normalized;
        tab.classList.toggle('is-active', isMatch);
        tab.setAttribute('aria-selected', String(isMatch));
      });

      let visibleCount = 0;
      cards.forEach(function (card) {
        const cardCategories = (card.getAttribute('data-category') || '').split(',');
        const shouldShow = normalized === 'all' || cardCategories.includes(normalized);

        if (shouldShow) {
          card.classList.remove('hidden');
          visibleCount += 1;
        } else {
          card.classList.add('hidden');
        }
      });

      if (statusLive) {
        const activeTab = tabs.find(function (t) {
          return t.getAttribute('data-filter-category') === normalized;
        });
        const label = activeTab ? activeTab.getAttribute('data-filter-label') || activeTab.textContent.trim() : 'All';
        statusLive.textContent = 'Showing ' + visibleCount + (visibleCount === 1 ? ' lecture' : ' lectures') + ' in ' + label + '.';
      }

      if (pushUrl && window.history && window.history.replaceState) {
        const url = new URL(window.location.href);
        if (normalized === 'all') {
          url.searchParams.delete('category');
        } else {
          url.searchParams.set('category', normalized);
        }
        window.history.replaceState({}, '', url.toString());
      }

      if (window.ScrollTrigger) {
        window.ScrollTrigger.refresh();
      }
    }

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        const cat = tab.getAttribute('data-filter-category');
        applyFilter(cat, true);
      });
    });

    const initialParams = new URLSearchParams(window.location.search);
    const initialCat = initialParams.get('category');
    const validCategories = tabs.map(function (t) {
      return t.getAttribute('data-filter-category');
    });
    if (initialCat && validCategories.includes(initialCat)) {
      applyFilter(initialCat, false);
    } else {
      applyFilter('all', false);
    }
  }

  /* --------------------------------------------------------------------------
     7. Events Page: Copy Zoom Link Utility
     -------------------------------------------------------------------------- */
  function initCopyUtilities() {
    document.querySelectorAll('[data-copy-text]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const text = btn.getAttribute('data-copy-text');
        const labelEl = btn.querySelector('[data-copy-label]');
        const statusEl = document.getElementById('zoom-copy-status');
        if (!text) return;

        const onCopied = function () {
          const originalLabel = labelEl ? labelEl.getAttribute('data-original-label') || labelEl.textContent : '';
          if (labelEl) {
            if (!labelEl.getAttribute('data-original-label')) {
              labelEl.setAttribute('data-original-label', originalLabel);
            }
            labelEl.textContent = 'Zoom Link Copied';
          }
          if (statusEl) {
            statusEl.textContent = 'Zoom meeting link copied to clipboard.';
          }
          setTimeout(function () {
            if (labelEl) {
              labelEl.textContent = labelEl.getAttribute('data-original-label') || 'Copy Zoom Link';
            }
          }, 2400);
        };

        const fallbackCopy = function () {
          try {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.setAttribute('readonly', '');
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
          } catch (_) {}
          onCopied();
        };

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(onCopied).catch(fallbackCopy);
        } else {
          fallbackCopy();
        }
      });
    });
  }

  /* --------------------------------------------------------------------------
     8. Kids & Animations Page: Interactive Family HTML5 Learning Modules
     -------------------------------------------------------------------------- */
  function initKidsAnimations() {
    // Module A: The Rainbow Covenant (Parashat Noach — 7 Laws Explorer)
    const rainbowStage = document.getElementById('kids-rainbow-stage');
    if (rainbowStage) {
      const lawsData = [
        {
          num: 'Law 1 of 7',
          title: 'Honor HaShem Alone',
          hebrew: 'Avodah Zarah — No Idolatry',
          lesson: 'We thank and pray only to HaShem, the One Creator who made the heavens, the earth, the oceans, and every living soul.',
          practice: 'Family Practice: Look at the night stars or morning sunrise together and thank HaShem for creating the world.'
        },
        {
          num: 'Law 2 of 7',
          title: 'Speak with Reverence',
          hebrew: 'Birkat HaShem — Respecting the Creator’s Name',
          lesson: 'Words carry real power. We speak of HaShem with honor, gratitude, and truth, using kind and respectful speech every day.',
          practice: 'Family Practice: Begin the morning with thankful words and choose uplifting speech at home.'
        },
        {
          num: 'Law 3 of 7',
          title: 'Protect Human Life',
          hebrew: 'Shefichat Damim — Sanctity of Life',
          lesson: 'Every person is created in the image of God (Tzelem Elohim). Caring for others’ safety, dignity, and well-being honors our Creator.',
          practice: 'Family Practice: Stand up for classmates, help younger siblings, and bring peace when others argue.'
        },
        {
          num: 'Law 4 of 7',
          title: 'Cherish Family & Home',
          hebrew: 'Gilui Arayot — Faithfulness & Family Holiness',
          lesson: 'HaShem built the world on trustworthy families—honoring parents, keeping promises, and building a loyal, loving home.',
          practice: 'Family Practice: Show respect to parents and elders, and help prepare the home for Saturday Torah study.'
        },
        {
          num: 'Law 5 of 7',
          title: 'Be Honest in All Things',
          hebrew: 'Gezel — No Stealing or Taking Unfairly',
          lesson: 'We respect what belongs to others—whether a toy, money, time, or credit—and return lost items whenever we can.',
          practice: 'Family Practice: Always ask permission before borrowing and return things in even better condition.'
        },
        {
          num: 'Law 6 of 7',
          title: 'Show Kindness to Animals',
          hebrew: 'Ever Min HaChai — Compassion for Living Creatures',
          lesson: 'HaShem cares for every bird, pet, and creature on earth. We never act cruelly toward animals and treat creation gently.',
          practice: 'Family Practice: Feed family pets responsibly before sitting down to your own meal.'
        },
        {
          num: 'Law 7 of 7',
          title: 'Build a Fair & Just Community',
          hebrew: 'Dinim — Fair Rules & Courts of Justice',
          lesson: 'Communities flourish when everyone follows fair, righteous rules and helps make sure truth and fairness protect the vulnerable.',
          practice: 'Family Practice: Play fairly, tell the truth even when it is hard, and help solve problems peacefully.'
        }
      ];

      const arcs = Array.from(rainbowStage.querySelectorAll('[data-rainbow-index]'));
      const buttons = Array.from(rainbowStage.querySelectorAll('[data-rainbow-btn]'));
      const numEl = document.getElementById('rainbow-law-num');
      const titleEl = document.getElementById('rainbow-law-title');
      const hebrewEl = document.getElementById('rainbow-law-hebrew');
      const lessonEl = document.getElementById('rainbow-law-lesson');
      const practiceEl = document.getElementById('rainbow-law-practice');
      const playToggleBtn = document.getElementById('rainbow-play-toggle');

      let currentIdx = 0;
      let autoplayTimer = null;
      let isPlaying = !prefersReducedMotion;

      function selectLaw(idx) {
        currentIdx = (idx + lawsData.length) % lawsData.length;
        const item = lawsData[currentIdx];

        arcs.forEach(function (arc, i) {
          const active = i === currentIdx;
          arc.classList.toggle('is-selected', active);
          arc.classList.toggle('is-dimmed', !active);
          arc.setAttribute('stroke-width', active ? '14' : '9');
        });

        buttons.forEach(function (btn, i) {
          const active = i === currentIdx;
          btn.classList.toggle('bg-[#0B2545]', active);
          btn.classList.toggle('text-white', active);
          btn.classList.toggle('bg-white', !active);
          btn.classList.toggle('text-[#0B2545]', !active);
          btn.setAttribute('aria-pressed', String(active));
        });

        if (numEl) numEl.textContent = item.num;
        if (titleEl) titleEl.textContent = item.title;
        if (hebrewEl) hebrewEl.textContent = item.hebrew;
        if (lessonEl) lessonEl.textContent = item.lesson;
        if (practiceEl) practiceEl.textContent = item.practice;
      }

      function updateAutoplayState() {
        clearInterval(autoplayTimer);
        rainbowStage.classList.toggle('kids-stage-playing', isPlaying);
        if (playToggleBtn) {
          playToggleBtn.textContent = isPlaying ? 'Pause Auto-Tour' : 'Play Auto-Tour';
          playToggleBtn.setAttribute('aria-pressed', String(isPlaying));
        }
        if (isPlaying) {
          autoplayTimer = setInterval(function () {
            selectLaw(currentIdx + 1);
          }, 4600);
        }
      }

      arcs.forEach(function (arc) {
        arc.addEventListener('click', function () {
          isPlaying = false;
          updateAutoplayState();
          selectLaw(parseInt(arc.getAttribute('data-rainbow-index'), 10));
        });
      });

      buttons.forEach(function (btn) {
        btn.addEventListener('click', function () {
          isPlaying = false;
          updateAutoplayState();
          selectLaw(parseInt(btn.getAttribute('data-rainbow-btn'), 10));
        });
      });

      if (playToggleBtn) {
        playToggleBtn.addEventListener('click', function () {
          isPlaying = !isPlaying;
          updateAutoplayState();
        });
      }

      selectLaw(0);
      updateAutoplayState();
    }

    // Module B: Seven Days of Creation (Parashat Bereshit Interactive Diorama)
    const creationStage = document.getElementById('kids-creation-stage');
    if (creationStage) {
      const days = [
        {
          day: 'Day 1 · Yom Rishon',
          title: 'Light & Darkness (“Yehi Or”)',
          verse: 'Bereshit (Genesis) 1:3–5',
          story: 'At the very beginning, HaShem spoke and brought radiant light into existence, separating day from night so time itself could begin.',
          symbol: 'sun'
        },
        {
          day: 'Day 2 · Yom Sheni',
          title: 'The Expanse of Sky & Waters',
          verse: 'Bereshit (Genesis) 1:6–8',
          story: 'HaShem formed the vast blue sky (Shamayim), separating the clouds above from the waters below to prepare a breathable home for life.',
          symbol: 'cloud'
        },
        {
          day: 'Day 3 · Yom Shlishi',
          title: 'Dry Land, Seas & Fruitful Trees',
          verse: 'Bereshit (Genesis) 1:9–13',
          story: 'Continents and islands rose from the seas, and HaShem clothed the earth with green grass, seed-bearing plants, and fruit trees.',
          symbol: 'sprout'
        },
        {
          day: 'Day 4 · Yom Revi’i',
          title: 'Sun, Moon & Stars for Seasons',
          verse: 'Bereshit (Genesis) 1:14–19',
          story: 'HaShem placed the sun to rule the day and the moon and stars to illuminate the night, marking days, months, and appointed festivals.',
          symbol: 'moon'
        },
        {
          day: 'Day 5 · Yom Chamishi',
          title: 'Fish of the Sea & Birds of the Sky',
          verse: 'Bereshit (Genesis) 1:20–23',
          story: 'The oceans filled with swimming creatures great and small, while colorful birds soared across the open skies with song.',
          symbol: 'bird'
        },
        {
          day: 'Day 6 · Yom Shishi',
          title: 'Land Animals & Humanity',
          verse: 'Bereshit (Genesis) 1:24–31',
          story: 'HaShem created the animals of the land and formed humanity in the divine image—entrusting us to care for the earth with wisdom and justice.',
          symbol: 'users'
        },
        {
          day: 'Day 7 · Yom HaShevi’i',
          title: 'Completion, Peace & Gratitude',
          verse: 'Bereshit (Genesis) 2:1–3',
          story: 'HaShem completed all the work of Creation, blessing the seventh day as a reminder that our world has a purposeful Creator worthy of thanks.',
          symbol: 'sparkles'
        }
      ];

      const dayBtns = Array.from(creationStage.querySelectorAll('[data-creation-day]'));
      const visuals = Array.from(creationStage.querySelectorAll('[data-creation-visual]'));
      const labelEl = document.getElementById('creation-day-label');
      const titleEl = document.getElementById('creation-day-title');
      const verseEl = document.getElementById('creation-day-verse');
      const storyEl = document.getElementById('creation-day-story');
      const prevBtn = document.getElementById('creation-prev');
      const nextBtn = document.getElementById('creation-next');

      let activeDay = 0;

      function setDay(idx) {
        activeDay = (idx + days.length) % days.length;
        const d = days[activeDay];

        dayBtns.forEach(function (btn, i) {
          const active = i === activeDay;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-selected', String(active));
        });

        visuals.forEach(function (vis, i) {
          vis.classList.toggle('hidden', i !== activeDay);
        });

        if (labelEl) labelEl.textContent = d.day;
        if (titleEl) titleEl.textContent = d.title;
        if (verseEl) verseEl.textContent = d.verse;
        if (storyEl) storyEl.textContent = d.story;
      }

      dayBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          setDay(parseInt(btn.getAttribute('data-creation-day'), 10));
        });
      });

      if (prevBtn) {
        prevBtn.addEventListener('click', function () {
          setDay(activeDay - 1);
        });
      }
      if (nextBtn) {
        nextBtn.addEventListener('click', function () {
          setDay(activeDay + 1);
        });
      }

      setDay(0);
    }
  }

  /* --------------------------------------------------------------------------
     Initialize Everything on DOMContentLoaded
     -------------------------------------------------------------------------- */
  document.addEventListener('DOMContentLoaded', function () {
    initIcons();
    initSmoothScroll();
    initHeaderAndNavigation();
    initScrollReveals();
    initSevenLawsSpine();
    initTeachingsFilter();
    initCopyUtilities();
    initKidsAnimations();
  });
})();
