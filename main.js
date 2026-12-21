/* ============================================================
   APT12 — SharedCadence
   Interactions: split-text reveal, scroll parallax, counters,
   nav state, and lazy interactive 3D (model-viewer).
   Bilingual UI strings follow <html lang="en"> / <html lang="zh-CN">.
   ============================================================ */
(function () {
  'use strict';

  var LANG =
    (document.documentElement.lang || 'en').toLowerCase().indexOf('zh') === 0
      ? 'zh'
      : 'en';

  var UI = {
    en: {
      hint: 'Drag to rotate · Scroll to zoom · Pinch to pan',
      loading: 'Loading…',
      loadingPct: 'Loading ',
      preparing: 'Preparing the interactive model…',
      noteReady: 'About 21 MB · drag to rotate and zoom after loading',
      notePct: 'Loading ',
      noteSuffix: '% · About 21 MB',
      start: 'Launch interactive model',
      retry: 'Try again',
      switchFail: 'Load failed — tap the tab to retry',
      modelFail:
        'Model failed to load: open this page over HTTP(S) (for local preview, run python -m http.server in the site folder) and make sure the .glb files exist under models.',
      libFail:
        'The 3D viewer library could not load. Check your connection and try again (model-viewer.min.js).',
      posterSuffix: ' render',
      altSharedc: 'SharedC waist module interactive model',
      altWrist: 'Wrist sensor patch interactive model'
    },
    zh: {
      hint: '拖拽旋转 · 滚轮缩放 · 双指平移',
      loading: '正在加载…',
      loadingPct: '正在加载 ',
      preparing: '正在准备交互模型…',
      noteReady: '约 21 MB · 加载后可拖拽旋转、缩放查看',
      notePct: '正在加载 ',
      noteSuffix: '% · 约 21 MB',
      start: '启动交互模型',
      retry: '重试',
      switchFail: '加载失败，请点击标签重试',
      modelFail:
        '模型加载失败：请通过 HTTP(S) 访问本页面（本地可在本站根目录运行 python -m http.server），并确认 models 下的 .glb 文件存在。',
      libFail:
        '三维查看库未能加载，请检查网络后重试（需加载 model-viewer.min.js）。',
      posterSuffix: ' 渲染图',
      altSharedc: 'SharedC 腰部模块交互模型',
      altWrist: 'Wrist 传感器贴片交互模型'
    }
  }[LANG];

  var reduceMotion =
    !!(window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------------- Split text into characters (words stay whole in EN) ---------------- */

  function splitChars(el) {
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    var index = 0;

    nodes.forEach(function (node) {
      var text = node.nodeValue;
      if (!text || !text.trim()) return;
      var frag = document.createDocumentFragment();
      text.split(/(\s+)/).forEach(function (token) {
        if (!token) return;
        if (/^\s+$/.test(token)) {
          frag.appendChild(document.createTextNode(token));
          return;
        }
        var word = document.createElement('span');
        word.className = 'word';
        Array.from(token).forEach(function (ch) {
          var outer = document.createElement('span');
          outer.className = 'ch';
          var inner = document.createElement('span');
          inner.className = 'ch-in';
          inner.style.setProperty('--i', String(index++));
          inner.textContent = ch;
          outer.appendChild(inner);
          word.appendChild(outer);
        });
        frag.appendChild(word);
      });
      node.parentNode.replaceChild(frag, node);
    });
    return index;
  }

  var splitEls = Array.prototype.slice.call(
    document.querySelectorAll('.split')
  );
  splitEls.forEach(function (el) {
    splitChars(el);
  });

  /* ---------------- Scroll reveal ---------------- */

  var revealEls = Array.prototype.slice.call(
    document.querySelectorAll('[data-reveal], .split')
  );
  var revealIO = null;

  function markIn(el) {
    el.classList.add('is-in');
    if (revealIO) revealIO.unobserve(el);
  }

  if ('IntersectionObserver' in window && !reduceMotion) {
    revealIO = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var target = entry.target;
          var delay = 0;
          var d = target.style.getPropertyValue('--d');
          if (d) delay = parseFloat(d) || 0;
          if (delay > 0) {
            window.setTimeout(function () {
              markIn(target);
            }, Math.min(delay, 900));
          } else {
            markIn(target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
    );
    revealEls.forEach(function (el) {
      revealIO.observe(el);
    });
  } else {
    revealEls.forEach(markIn);
  }

  var heroTitle = document.getElementById('heroTitle');
  if (heroTitle) {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        heroTitle.classList.add('is-in');
      });
    });
  }

  /* ---------------- Stat counters ---------------- */

  function formatNum(n, pad) {
    var s = String(n);
    while (s.length < pad) s = '0' + s;
    return s;
  }

  function animateCounter(el) {
    var target = parseInt(el.getAttribute('data-count'), 10) || 0;
    var pad = parseInt(el.getAttribute('data-pad'), 10) || 0;
    if (reduceMotion || !window.requestAnimationFrame) {
      el.textContent = formatNum(target, pad);
      return;
    }
    var start = null;
    var duration = 1500;
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = formatNum(Math.round(target * eased), pad);
      if (p < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }

  var counters = Array.prototype.slice.call(
    document.querySelectorAll('.num[data-count]')
  );
  if ('IntersectionObserver' in window) {
    var counterIO = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          animateCounter(entry.target);
          counterIO.unobserve(entry.target);
        });
      },
      { threshold: 0.6 }
    );
    counters.forEach(function (c) {
      counterIO.observe(c);
    });
  } else {
    counters.forEach(animateCounter);
  }

  /* ---------------- Nav, progress, parallax ---------------- */

  var nav = document.getElementById('nav');
  var progress = document.getElementById('scrollProgress');
  var heroVisual = document.getElementById('heroVisual');
  var parallaxEls = Array.prototype.slice.call(
    document.querySelectorAll('[data-parallax]')
  );
  var navLinks = Array.prototype.slice.call(
    document.querySelectorAll('.nav-links a[data-nav]')
  );
  var sections = navLinks
    .map(function (a) {
      return document.getElementById(a.getAttribute('data-nav'));
    })
    .filter(Boolean);

  function setActiveNav(id) {
    navLinks.forEach(function (a) {
      a.classList.toggle('is-active', a.getAttribute('data-nav') === id);
    });
  }

  if ('IntersectionObserver' in window && sections.length) {
    var sectionIO = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) setActiveNav(entry.target.id);
        });
      },
      { rootMargin: '-42% 0px -52% 0px', threshold: 0 }
    );
    sections.forEach(function (s) {
      sectionIO.observe(s);
    });
  }

  var ticking = false;

  function onScrollFrame() {
    ticking = false;
    var y = window.scrollY || window.pageYOffset || 0;
    if (nav) nav.classList.toggle('is-scrolled', y > 8);
    if (progress) {
      var max = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1
      );
      progress.style.transform = 'scaleX(' + Math.min(y / max, 1).toFixed(4) + ')';
    }
    if (y < 220 && sections.length) setActiveNav('');

    if (reduceMotion) return;

    if (heroVisual && y < window.innerHeight * 1.5) {
      var p = Math.min(y / (window.innerHeight || 800), 1);
      heroVisual.style.transform =
        'translate3d(0,' +
        (p * 46).toFixed(1) +
        'px,0) scale(' +
        (1 - p * 0.035).toFixed(4) +
        ')';
    }

    parallaxEls.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < -120 || r.top > window.innerHeight + 120) return;
      var mid = r.top + r.height / 2 - window.innerHeight / 2;
      var f = parseFloat(el.getAttribute('data-parallax')) || 0;
      el.style.transform =
        'translate3d(0,' + (-mid * f).toFixed(1) + 'px,0) scale(1.035)';
    });
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(onScrollFrame);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------------- Interactive 3D stage ---------------- */

  var MODELS = {
    sharedc: {
      src: 'SharedC.glb?v=3',
      poster: 'hero_sharedc.webp',
      alt: UI.altSharedc,
      orbit: '-22deg 72deg 128%'
    },
    wrist: {
      src: 'wrist_or_hand.glb?v=4',
      poster: 'hero_wrist.webp',
      alt: UI.altWrist,
      orbit: '-14deg 72deg 114%'
    }
  };

  var stage = document.getElementById('modelStage');
  var canvas = document.getElementById('modelCanvas');
  var loadBtn = document.getElementById('loadModelBtn');
  var note = document.getElementById('stageNote');
  var posterImg = document.getElementById('posterImg');
  var bar = document.getElementById('modelBar');
  var hint = document.getElementById('stageHint');
  var tabs = Array.prototype.slice.call(
    document.querySelectorAll('.stage-tab')
  );
  var viewer = null;
  var currentKey = 'sharedc';
  var loading = false;

  function setTab(key) {
    tabs.forEach(function (t) {
      var on = t.getAttribute('data-model') === key;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }

  function setPoster(key) {
    if (!posterImg) return;
    posterImg.src = MODELS[key].poster;
    posterImg.alt = MODELS[key].alt + UI.posterSuffix;
  }

  function handleProgress(e) {
    if (!loading) return;
    var detail = (e && e.detail) || {};
    var pct = Math.round((detail.totalProgress || 0) * 100);
    var loadedOnce = stage.classList.contains('is-loaded');
    if (loadedOnce) {
      if (hint) {
        hint.textContent =
          pct > 0 && pct < 100 ? UI.loadingPct + pct + '%' : UI.loading;
      }
    } else if (note) {
      note.textContent =
        pct > 0 && pct < 100 ? UI.notePct + pct + UI.noteSuffix : UI.preparing;
    }
  }

  function handleLoad() {
    if (!loading) return;
    loading = false;
    stage.classList.remove('is-loading', 'is-switching', 'has-error');
    stage.classList.add('is-loaded');
    if (bar) bar.hidden = false;
    if (hint) hint.textContent = UI.hint;
    if (note) note.textContent = UI.noteReady;
    // model-viewer keeps its internal turntable rotation (used by auto-rotate)
    // when the source changes, which can make a freshly switched model face
    // away from the camera. Reset the view explicitly for every load.
    if (viewer) {
      try {
        if (typeof viewer.resetTurntableRotation === 'function') {
          viewer.resetTurntableRotation(0);
        }
        viewer.cameraTarget = 'auto';
        viewer.cameraOrbit = MODELS[currentKey].orbit;
        if (typeof viewer.jumpCameraToGoal === 'function') {
          viewer.jumpCameraToGoal();
        }
      } catch (err) {
        /* non-fatal */
      }
    }
  }

  function handleError() {
    if (!loading) return;
    loading = false;
    stage.classList.remove('is-loading', 'is-switching');
    var loadedOnce = stage.classList.contains('is-loaded');
    if (loadedOnce) {
      if (hint) hint.textContent = UI.switchFail;
      return;
    }
    stage.classList.add('has-error');
    if (note) note.textContent = UI.modelFail;
  }

  function createViewer(key) {
    var cfg = MODELS[key];
    viewer = document.createElement('model-viewer');
    viewer.setAttribute('alt', cfg.alt);
    viewer.setAttribute('loading', 'eager');
    viewer.setAttribute('camera-controls', '');
    viewer.setAttribute('auto-rotate', '');
    viewer.setAttribute('auto-rotate-delay', '4500');
    viewer.setAttribute('rotation-per-second', '16deg');
    viewer.setAttribute('interaction-prompt', 'none');
    viewer.setAttribute('shadow-intensity', '0.85');
    viewer.setAttribute('shadow-softness', '0.9');
    viewer.setAttribute('environment-image', 'neutral');
    viewer.setAttribute('tone-mapping', 'neutral');
    viewer.setAttribute('exposure', '1.05');
    viewer.setAttribute('camera-orbit', cfg.orbit);
    viewer.setAttribute('touch-action', 'pan-y');
    viewer.addEventListener('progress', handleProgress);
    viewer.addEventListener('load', handleLoad);
    viewer.addEventListener('error', handleError);
    canvas.appendChild(viewer);
    viewer.src = cfg.src;
  }

  function ensureViewerLib() {
    if (customElements.get('model-viewer')) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      var timer = window.setTimeout(function () {
        reject(new Error('viewer-lib-timeout'));
      }, 15000);
      customElements.whenDefined('model-viewer').then(
        function () {
          window.clearTimeout(timer);
          resolve();
        },
        function (err) {
          window.clearTimeout(timer);
          reject(err);
        }
      );
    });
  }

  function startModel() {
    if (loading) return;
    stage.classList.remove('has-error', 'is-loading');
    loading = true;
    stage.classList.add('is-loading');
    if (loadBtn) {
      loadBtn.disabled = true;
      loadBtn.textContent = UI.start;
    }
    if (note) note.textContent = UI.preparing;

    ensureViewerLib()
      .then(function () {
        if (!viewer) {
          createViewer(currentKey);
        } else {
          viewer.setAttribute('camera-orbit', MODELS[currentKey].orbit);
          viewer.src = MODELS[currentKey].src + '?r=' + Date.now();
        }
      })
      .catch(function () {
        loading = false;
        stage.classList.remove('is-loading');
        stage.classList.add('has-error');
        if (note) note.textContent = UI.libFail;
        if (loadBtn) {
          loadBtn.disabled = false;
          loadBtn.textContent = UI.retry;
        }
      });
  }

  function switchModel(key) {
    if (!viewer || key === currentKey) return;
    if (loading) return;
    currentKey = key;
    setTab(key);
    setPoster(key);
    loading = true;
    stage.classList.add('is-switching');
    if (hint) hint.textContent = UI.loading;
    viewer.setAttribute('camera-orbit', MODELS[key].orbit);
    viewer.src = MODELS[key].src;
  }

  tabs.forEach(function (t) {
    t.addEventListener('click', function () {
      var key = t.getAttribute('data-model');
      if (!MODELS[key]) return;
      switchModel(key);
    });
  });

  if (loadBtn) loadBtn.addEventListener('click', startModel);

  /* Optional deep link: ?model=sharedc or ?model=wrist auto-loads the 3D stage */
  try {
    var params = new URLSearchParams(window.location.search);
    var autoKey = params.get('model');
    if (params.has('model')) {
      if (autoKey && MODELS[autoKey]) {
        currentKey = autoKey;
        setTab(autoKey);
        setPoster(autoKey);
      }
      startModel();
    }
  } catch (err) {
    /* URLSearchParams unsupported: ignore */
  }
})();
