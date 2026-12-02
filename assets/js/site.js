/*
 * Heluowen 主页交互
 * - 动态主题色衍生变量同步 + 壁纸智能取色
 * - 悬浮胶囊导航滚动状态
 * - 景深微视差（指针 + 滚动平滑阻尼）
 * - 滚动入场动画
 * - 卡片流动折射光边 + 项目卡 3D 倾斜与光斑
 * - 项目 star / 更新时间静默刷新
 * - 赏图模式（隐藏前景欣赏壁纸）
 * - 双层交叉淡入壁纸画廊与氛围设置面板
 * - Ctrl/Cmd + K 毛玻璃命令搜索面板
 * - 文章页增强（阅读进度条、阅读时长、宽屏目录 TOC、代码块顶栏复制、图片灯箱）
 */
(function () {
  "use strict";

  var SITE = window.SITE || {};
  var root = document.documentElement;
  var body = document.body;
  var reduceMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var motion = SITE.motion !== false && !reduceMotion;
  var finePointer = window.matchMedia && window.matchMedia("(hover: hover)").matches;

  /* ------------------------- 主题色衍生变量 ------------------------- */

  function parseHex(hex) {
    if (!hex) return null;
    var clean = String(hex).trim().replace(/^#/, "");
    if (clean.length === 3) {
      clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    }
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16)
    };
  }

  function rgbaStr(rgb, a) {
    return "rgba(" + rgb.r + ", " + rgb.g + ", " + rgb.b + ", " + a + ")";
  }

  function syncAccentVars(accentHex, altHex) {
    var c1 = parseHex(accentHex) || { r: 125, g: 211, b: 252 };
    var c2 = parseHex(altHex) || { r: 192, g: 132, b: 252 };
    root.style.setProperty("--accent", accentHex || "#7dd3fc");
    root.style.setProperty("--accent-2", altHex || "#c084fc");
    root.style.setProperty("--accent-soft", rgbaStr(c1, 0.13));
    root.style.setProperty("--accent-mid", rgbaStr(c1, 0.24));
    root.style.setProperty("--accent-border", rgbaStr(c1, 0.38));
    root.style.setProperty("--accent-glow", rgbaStr(c1, 0.44));
    root.style.setProperty("--accent-2-soft", rgbaStr(c2, 0.2));
    root.style.setProperty("--accent-2-glow", rgbaStr(c2, 0.38));
  }

  /* ------------------------- 导航 ------------------------- */

  var nav = document.getElementById("nav");
  function syncNav() {
    if (!nav) return;
    nav.classList.toggle("is-stuck", window.scrollY > 24);
  }
  syncNav();
  window.addEventListener("scroll", syncNav, { passive: true });

  /* --------------------- 景深微视差（平滑阻尼） --------------------- */

  var bgStage = document.getElementById("bgStage");
  if (motion && finePointer && bgStage) {
    var targetPx = 0;
    var targetPy = 0;
    var curPx = 0;
    var curPy = 0;
    var rafId = 0;

    var tickParallax = function () {
      curPx += (targetPx - curPx) * 0.08;
      curPy += (targetPy - curPy) * 0.08;
      bgStage.style.setProperty("--px", curPx.toFixed(2) + "px");
      bgStage.style.setProperty("--py", curPy.toFixed(2) + "px");
      if (Math.abs(targetPx - curPx) > 0.06 || Math.abs(targetPy - curPy) > 0.06) {
        rafId = window.requestAnimationFrame(tickParallax);
      } else {
        rafId = 0;
      }
    };

    var scheduleParallax = function () {
      if (!rafId) rafId = window.requestAnimationFrame(tickParallax);
    };

    window.addEventListener(
      "pointermove",
      function (ev) {
        if (body.classList.contains("is-pure-view")) return;
        var nx = ev.clientX / Math.max(1, window.innerWidth) - 0.5;
        var ny = ev.clientY / Math.max(1, window.innerHeight) - 0.5;
        targetPx = -nx * 16;
        targetPy = -ny * 12;
        scheduleParallax();
      },
      { passive: true }
    );

    window.addEventListener("pointerleave", function () {
      targetPx = 0;
      targetPy = 0;
      scheduleParallax();
    });

    var syncScrollParallax = function () {
      var sy = Math.max(-22, -(window.scrollY || 0) * 0.022);
      bgStage.style.setProperty("--sy", sy.toFixed(1) + "px");
    };
    syncScrollParallax();
    window.addEventListener("scroll", syncScrollParallax, { passive: true });
  }

  /* --------------------- 滚动入场动画 --------------------- */

  var reveals = Array.prototype.slice.call(document.querySelectorAll(".reveal"));

  Array.prototype.forEach.call(document.querySelectorAll(".grid"), function (grid) {
    Array.prototype.forEach.call(grid.children, function (el, i) {
      el.dataset.stagger = String(i % 6);
    });
  });

  if (!motion || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) {
      el.classList.add("is-in");
    });
  } else {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          var idx = Number(el.dataset.stagger || 0);
          el.style.transitionDelay = Math.min(idx * 65, 360) + "ms";
          el.classList.add("is-in");
          io.unobserve(el);
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.08 }
    );
    reveals.forEach(function (el) {
      io.observe(el);
    });
  }

  /* ------------------- 流动折射光边 & 卡片微倾斜 ------------------- */

  if (motion && finePointer) {
    Array.prototype.forEach.call(document.querySelectorAll(".card, .stat"), function (card) {
      var isProj = card.classList.contains("proj");
      card.addEventListener("pointermove", function (ev) {
        var r = card.getBoundingClientRect();
        var px = (ev.clientX - r.left) / r.width;
        var py = (ev.clientY - r.top) / r.height;
        card.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
        card.style.setProperty("--my", (py * 100).toFixed(1) + "%");
        if (isProj) {
          card.style.setProperty("--ry", ((px - 0.5) * 4.5).toFixed(2) + "deg");
          card.style.setProperty("--rx", ((0.5 - py) * 4.5).toFixed(2) + "deg");
        }
      });
      if (isProj) {
        card.addEventListener("pointerleave", function () {
          card.style.setProperty("--rx", "0deg");
          card.style.setProperty("--ry", "0deg");
        });
      }
    });
  }

  /* ------------------- GitHub 静默刷新 ------------------- */

  function prettyDate(iso) {
    if (!iso) return "";
    return String(iso).slice(0, 10);
  }

  function refreshRepos() {
    var cards = Array.prototype.slice.call(document.querySelectorAll("[data-repo]"));
    if (!cards.length || !SITE.github) return;

    var fallbacks = cards.map(function (card) {
      var node = card.querySelector('[data-field="stars"]');
      var n = node ? parseInt(String(node.textContent).replace(/[^\d]/g, ""), 10) : 0;
      return isNaN(n) ? 0 : n;
    });

    var jobs = cards.map(function (card, i) {
      var url = "https://api.github.com/repos/" + SITE.github + "/" + card.dataset.repo;
      return fetch(url, { headers: { Accept: "application/vnd.github+json" } })
        .then(function (res) {
          return res.ok ? res.json() : null;
        })
        .then(function (data) {
          if (!data || typeof data.stargazers_count !== "number") return fallbacks[i];

          var starsNode = card.querySelector('[data-field="stars"]');
          if (starsNode) starsNode.textContent = "★ " + data.stargazers_count;

          var dateNode = card.querySelector('[data-field="updated"]');
          if (dateNode) {
            var d = prettyDate(data.pushed_at || data.updated_at);
            if (d) dateNode.textContent = d;
          }

          if (data.language) {
            var langNode = card.querySelector(".lang");
            if (langNode) {
              var textNode = langNode.lastChild;
              if (textNode && textNode.nodeType === 3) textNode.textContent = data.language;
            }
          }

          return data.stargazers_count;
        })
        .catch(function () {
          return fallbacks[i];
        });
    });

    Promise.all(jobs).then(function (counts) {
      var total = counts.reduce(function (a, b) {
        return a + (typeof b === "number" ? b : 0);
      }, 0);
      var node = document.getElementById("statStars");
      if (node) node.textContent = String(total);
    });
  }

  if (SITE.refresh !== false) {
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(refreshRepos, { timeout: 1800 });
    } else {
      window.setTimeout(refreshRepos, 400);
    }
  }

  /* --------------------- 文章页增强 & 图片灯箱 --------------------- */

  var articleBody = document.getElementById("articleBody");
  var readProgress = document.getElementById("readProgress");
  var backToTop = document.getElementById("backToTop");
  var lightbox = document.getElementById("lightbox");
  var lightboxImg = document.getElementById("lightboxImg");
  var lightboxCap = document.getElementById("lightboxCap");
  var lightboxClose = document.getElementById("lightboxClose");

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.setAttribute("hidden", "");
    if (lightboxImg) lightboxImg.src = "";
  }

  if (lightbox) {
    lightbox.addEventListener("click", function (ev) {
      if (ev.target === lightbox) closeLightbox();
    });
  }
  if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);

  if (readProgress) {
    var syncProgress = function () {
      var doc = document.documentElement;
      var max = Math.max(1, doc.scrollHeight - window.innerHeight);
      var ratio = Math.min(1, Math.max(0, window.scrollY / max));
      readProgress.style.width = (ratio * 100).toFixed(2) + "%";
    };
    syncProgress();
    window.addEventListener("scroll", syncProgress, { passive: true });
    window.addEventListener("resize", syncProgress, { passive: true });
  }

  if (backToTop) {
    backToTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: motion ? "smooth" : "auto" });
    });
  }

  if (articleBody) {
    /* 阅读时长与字数 */
    var readTimeEl = document.getElementById("readTime");
    if (readTimeEl) {
      var rawText = (articleBody.textContent || "").trim();
      var cjk = (rawText.match(/[\u4e00-\u9fff]/g) || []).length;
      var latin = (rawText.replace(/[\u4e00-\u9fff]/g, " ").match(/[A-Za-z0-9_]+/g) || []).length;
      var totalCount = cjk + latin;
      if (totalCount > 0) {
        var mins = Math.max(1, Math.round(cjk / 350 + latin / 200));
        readTimeEl.textContent = "· 约 " + mins + " 分钟阅读（" + totalCount + " 字）";
        readTimeEl.removeAttribute("hidden");
      }
    }

    /* 宽屏浮动目录 TOC（>= 2 个二级/三级标题时显示） */
    var tocEl = document.getElementById("articleToc");
    var headings = Array.prototype.slice.call(articleBody.querySelectorAll("h2, h3"));
    if (tocEl && headings.length >= 2) {
      var shell = tocEl.closest(".article-shell");
      if (shell) shell.classList.add("has-toc");

      var title = document.createElement("p");
      title.className = "toc__title";
      title.textContent = "目录";
      var ul = document.createElement("ul");
      ul.className = "toc__list";

      var tocLinks = [];
      headings.forEach(function (h, idx) {
        if (!h.id) h.id = "sec-" + (idx + 1);
        var li = document.createElement("li");
        if (h.tagName === "H3") li.className = "toc__sub";
        var a = document.createElement("a");
        a.href = "#" + h.id;
        a.textContent = h.textContent.trim();
        li.appendChild(a);
        ul.appendChild(li);
        tocLinks.push({ id: h.id, el: h, link: a });
      });

      tocEl.appendChild(title);
      tocEl.appendChild(ul);
      tocEl.removeAttribute("hidden");

      var syncToc = function () {
        var current = tocLinks[0];
        for (var i = 0; i < tocLinks.length; i++) {
          if (tocLinks[i].el.getBoundingClientRect().top <= 140) {
            current = tocLinks[i];
          }
        }
        tocLinks.forEach(function (item) {
          item.link.classList.toggle("is-active", item === current);
        });
      };
      syncToc();
      window.addEventListener("scroll", syncToc, { passive: true });
    }

    /* 代码块语言顶栏 + 一键复制 */
    var preNodes = Array.prototype.slice.call(articleBody.querySelectorAll("pre"));
    preNodes.forEach(function (pre) {
      if (pre.closest(".code-box")) return;
      var wrapperTarget =
        pre.closest(".highlighter-rouge") || pre.closest(".highlight") || pre;
      if (wrapperTarget.parentElement && wrapperTarget.parentElement.classList.contains("code-box")) {
        return;
      }

      var codeEl = pre.querySelector("code");
      var cls = (codeEl ? codeEl.className : "") + " " + (wrapperTarget.className || "");
      var m = cls.match(/language-([a-z0-9_+#-]+)/i);
      var lang = m ? m[1] : "code";

      var box = document.createElement("div");
      box.className = "code-box";

      var bar = document.createElement("div");
      bar.className = "code-box__bar";

      var langSpan = document.createElement("span");
      langSpan.className = "code-box__lang";
      langSpan.textContent = lang;

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "code-box__copy";
      btn.textContent = "复制";
      btn.addEventListener("click", function () {
        var text = (codeEl || pre).textContent || "";
        var finish = function () {
          btn.textContent = "已复制 ✓";
          window.setTimeout(function () {
            btn.textContent = "复制";
          }, 1500);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(finish, finish);
        } else {
          var ta = document.createElement("textarea");
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          try {
            document.execCommand("copy");
          } catch (err) {
            /* ignore */
          }
          document.body.removeChild(ta);
          finish();
        }
      });

      bar.appendChild(langSpan);
      bar.appendChild(btn);

      wrapperTarget.parentNode.insertBefore(box, wrapperTarget);
      box.appendChild(bar);
      box.appendChild(wrapperTarget);
    });

    /* 文章插图点击放大灯箱 */
    if (lightbox && lightboxImg) {
      Array.prototype.forEach.call(articleBody.querySelectorAll("img"), function (img) {
        img.addEventListener("click", function () {
          lightboxImg.src = img.currentSrc || img.src;
          lightboxImg.alt = img.alt || "";
          if (lightboxCap) {
            lightboxCap.textContent = img.alt || "";
            lightboxCap.style.display = img.alt ? "" : "none";
          }
          lightbox.removeAttribute("hidden");
        });
      });
    }
  }

  /* --------------------- 赏图模式 --------------------- */

  var pureBtn = document.getElementById("pureToggle");
  var panel = document.getElementById("bgPanel");
  var gear = document.getElementById("gear");

  function setPureView(on) {
    body.classList.toggle("is-pure-view", on);
    if (pureBtn) {
      pureBtn.setAttribute("aria-pressed", on ? "true" : "false");
      pureBtn.setAttribute("title", on ? "退出赏图模式（Esc）" : "赏图模式（隐藏卡片欣赏壁纸）");
    }
    if (on && panel) {
      panel.setAttribute("hidden", "");
      if (gear) gear.setAttribute("aria-expanded", "false");
    }
  }

  if (pureBtn) {
    pureBtn.addEventListener("click", function () {
      setPureView(!body.classList.contains("is-pure-view"));
    });
  }

  /* --------------------- 双层淡入壁纸画廊与氛围面板 --------------------- */

  var KEY = {
    image: "heluowen.bg.image",
    overlay: "heluowen.bg.overlay",
    blur: "heluowen.bg.blur",
    name: "heluowen.bg.name",
    accent: "heluowen.bg.accent",
    accentAlt: "heluowen.bg.accentAlt",
    autoColor: "heluowen.bg.autoColor"
  };

  var AURORA_SENTINEL = "__aurora__";
  var photoA = document.getElementById("bgPhoto");
  var photoB = document.getElementById("bgPhotoAlt");
  var closeBtn = document.getElementById("bgClose");
  var fileInput = document.getElementById("bgFile");
  var dropZone = panel ? panel.querySelector(".panel__drop") : null;
  var overlayInput = document.getElementById("bgOverlay");
  var overlayOut = document.getElementById("bgOverlayOut");
  var blurInput = document.getElementById("bgBlur");
  var blurOut = document.getElementById("bgBlurOut");
  var codeBox = document.getElementById("bgCode");
  var copyBtn = document.getElementById("bgCopy");
  var clearBtn = document.getElementById("bgClear");
  var resetBtn = document.getElementById("bgReset");
  var extractBtn = document.getElementById("bgExtract");
  var autoColorInput = document.getElementById("bgAutoColor");
  var swatches = panel ? Array.prototype.slice.call(panel.querySelectorAll(".swatch")) : [];
  var galleryItems = panel ? Array.prototype.slice.call(panel.querySelectorAll(".gallery__item")) : [];

  function readVar(name, fallback) {
    var v = getComputedStyle(root).getPropertyValue(name);
    var n = parseFloat(v);
    return isNaN(n) ? fallback : n;
  }

  function readStore(key, fallback) {
    try {
      var v = localStorage.getItem(key);
      return v === null ? fallback : v;
    } catch (err) {
      return fallback;
    }
  }

  function currentConfiguredBg() {
    if (SITE.defaultBg) return SITE.defaultBg;
    var raw = getComputedStyle(root).getPropertyValue("--bg-image") || "";
    var m = raw.match(/url\(["']?([^"')]+)["']?\)/);
    return m ? m[1] : "";
  }

  var DEFAULT = {
    image: currentConfiguredBg(),
    overlay: readVar("--bg-overlay", 28),
    blur: readVar("--bg-blur", 0),
    accent: SITE.accent || "#7dd3fc",
    accentAlt: SITE.accentAlt || "#c084fc"
  };

  var storedImg = readStore(KEY.image, "");
  var state = {
    image: storedImg,
    overlay: Number(readStore(KEY.overlay, DEFAULT.overlay)),
    blur: Number(readStore(KEY.blur, DEFAULT.blur)),
    fileName: readStore(KEY.name, "") || "",
    accent: readStore(KEY.accent, DEFAULT.accent) || DEFAULT.accent,
    accentAlt: readStore(KEY.accentAlt, DEFAULT.accentAlt) || DEFAULT.accentAlt,
    autoColor: readStore(KEY.autoColor, "1") !== "0"
  };
  if (isNaN(state.overlay)) state.overlay = DEFAULT.overlay;
  if (isNaN(state.blur)) state.blur = DEFAULT.blur;

  syncAccentVars(state.accent, state.accentAlt);

  var activeLayerIdx = 0;
  var renderedBgSrc = DEFAULT.image;

  function effectiveBgSrc() {
    if (state.image === AURORA_SENTINEL) return "";
    return state.image || DEFAULT.image || "";
  }

  function setPhotoLayer(src, animate) {
    if (!photoA) return;
    if (!src) {
      body.classList.remove("has-bg-image");
      renderedBgSrc = "";
      return;
    }

    var layers = photoB ? [photoA, photoB] : [photoA];
    var currentEl = layers[activeLayerIdx];
    var nextIdx = layers.length > 1 ? 1 - activeLayerIdx : 0;
    var nextEl = layers[nextIdx];

    if (!animate || !photoB || src === renderedBgSrc) {
      currentEl.style.backgroundImage = 'url("' + src + '")';
      currentEl.classList.add("is-active");
      if (photoB && nextEl !== currentEl) nextEl.classList.remove("is-active");
      body.classList.add("has-bg-image");
      renderedBgSrc = src;
      return;
    }

    var pre = new Image();
    pre.onload = function () {
      if (effectiveBgSrc() !== src) return;
      nextEl.style.backgroundImage = 'url("' + src + '")';
      nextEl.classList.add("is-active");
      currentEl.classList.remove("is-active");
      activeLayerIdx = nextIdx;
      body.classList.add("has-bg-image");
      renderedBgSrc = src;
    };
    pre.onerror = function () {
      currentEl.style.backgroundImage = 'url("' + src + '")';
      currentEl.classList.add("is-active");
      body.classList.add("has-bg-image");
      renderedBgSrc = src;
    };
    pre.src = src;
  }

  function codeLines() {
    var src = effectiveBgSrc();
    var path = "";
    if (!src) {
      path = '""';
    } else if (/^data:/.test(src)) {
      path = "/images/backgrounds/" + (state.fileName || "your-photo.jpg");
    } else {
      path = src;
    }
    return [
      'accent: "' + state.accent + '"',
      'accent_alt: "' + state.accentAlt + '"',
      "background:",
      "  image: " + path,
      "  overlay: " + Math.round(state.overlay),
      "  blur: " + Math.round(state.blur)
    ];
  }

  function syncCode() {
    if (!codeBox) return;
    codeBox.textContent = codeLines().join("\n");
  }

  function syncSwatches() {
    swatches.forEach(function (btn) {
      var match =
        (btn.dataset.accent || "").toLowerCase() === state.accent.toLowerCase() &&
        (btn.dataset.alt || "").toLowerCase() === state.accentAlt.toLowerCase();
      btn.classList.toggle("is-active", match);
    });
  }

  function syncGallery() {
    var cur = effectiveBgSrc();
    galleryItems.forEach(function (btn) {
      var bg = btn.dataset.bg || "";
      btn.classList.toggle("is-active", bg === cur);
    });
  }

  function apply(animateBg) {
    setPhotoLayer(effectiveBgSrc(), !!animateBg);

    syncAccentVars(state.accent, state.accentAlt);
    root.style.setProperty("--bg-overlay", Math.round(state.overlay));
    root.style.setProperty("--bg-blur", Math.round(state.blur) + "px");

    if (overlayInput) overlayInput.value = String(Math.round(state.overlay));
    if (overlayOut) overlayOut.textContent = Math.round(state.overlay) + "%";
    if (blurInput) blurInput.value = String(Math.round(state.blur));
    if (blurOut) blurOut.textContent = Math.round(state.blur) + "px";
    if (autoColorInput) autoColorInput.checked = state.autoColor;

    syncGallery();
    syncSwatches();
    syncCode();
  }

  function persist() {
    try {
      if (state.image) localStorage.setItem(KEY.image, state.image);
      else localStorage.removeItem(KEY.image);
      if (state.fileName) localStorage.setItem(KEY.name, state.fileName);
      else localStorage.removeItem(KEY.name);
      localStorage.setItem(KEY.overlay, String(Math.round(state.overlay)));
      localStorage.setItem(KEY.blur, String(Math.round(state.blur)));
      localStorage.setItem(KEY.accent, state.accent);
      localStorage.setItem(KEY.accentAlt, state.accentAlt);
      localStorage.setItem(KEY.autoColor, state.autoColor ? "1" : "0");
    } catch (err) {
      /* 超出 localStorage 配额时忽略，仅本次预览有效 */
    }
  }

  /* 从壁纸智能提取协调的星雾柔光主副色 */
  function hslToHex(h, s, l) {
    s /= 100;
    l /= 100;
    var k = function (n) {
      return (n + h / 30) % 12;
    };
    var a = s * Math.min(l, 1 - l);
    var f = function (n) {
      var c = l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
      return Math.round(255 * c)
        .toString(16)
        .padStart(2, "0");
    };
    return "#" + f(0) + f(8) + f(4);
  }

  function rgbToHsl(r, g, b) {
    r /= 255;
    g /= 255;
    b /= 255;
    var max = Math.max(r, g, b);
    var min = Math.min(r, g, b);
    var h = 0;
    var s = 0;
    var l = (max + min) / 2;
    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
      else if (max === g) h = ((b - r) / d + 2) * 60;
      else h = ((r - g) / d + 4) * 60;
    }
    return { h: h, s: s * 100, l: l * 100 };
  }

  function extractFromCurrentWallpaper(done) {
    var src = effectiveBgSrc();
    if (!src) {
      if (done) done(false);
      return;
    }
    var img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = function () {
      try {
        var canvas = document.createElement("canvas");
        canvas.width = 48;
        canvas.height = 48;
        var ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, 48, 48);
        var data = ctx.getImageData(0, 0, 48, 48).data;
        var buckets = [];
        for (var b = 0; b < 12; b++) buckets.push({ weight: 0, hSum: 0, sSum: 0 });

        for (var i = 0; i < data.length; i += 4) {
          var hsl = rgbToHsl(data[i], data[i + 1], data[i + 2]);
          if (hsl.l < 12 || hsl.l > 92 || hsl.s < 14) continue;
          var idx = Math.floor(hsl.h / 30) % 12;
          var w = hsl.s * (1 - Math.abs(hsl.l - 55) / 55);
          buckets[idx].weight += w;
          buckets[idx].hSum += hsl.h * w;
          buckets[idx].sSum += hsl.s * w;
        }

        buckets.sort(function (a, b) {
          return b.weight - a.weight;
        });

        if (buckets[0].weight > 0) {
          var h1 = buckets[0].hSum / buckets[0].weight;
          var s1 = Math.min(82, Math.max(58, buckets[0].sSum / buckets[0].weight + 24));
          var h2 = (h1 + 42) % 360;
          for (var j = 1; j < buckets.length; j++) {
            if (buckets[j].weight <= 0) break;
            var candH = buckets[j].hSum / buckets[j].weight;
            var diff = Math.abs(candH - h1);
            var dist = Math.min(diff, 360 - diff);
            if (dist >= 28 && dist <= 135) {
              h2 = candH;
              break;
            }
          }
          state.accent = hslToHex(h1, s1, 76);
          state.accentAlt = hslToHex(h2, Math.min(80, s1 + 4), 74);
          apply(false);
          persist();
          if (done) done(true);
          return;
        }
      } catch (err) {
        /* 跨域图无法采样时优雅回退 */
      }
      if (done) done(false);
    };
    img.onerror = function () {
      if (done) done(false);
    };
    img.src = src;
  }

  function selectPreset(bg, overlay, accent, alt) {
    state.image = bg ? bg : AURORA_SENTINEL;
    state.fileName = "";
    if (!isNaN(overlay)) state.overlay = overlay;
    if (state.autoColor && accent) {
      state.accent = accent;
      state.accentAlt = alt || DEFAULT.accentAlt;
    }
    apply(true);
    persist();
    if (state.autoColor && !accent && bg) {
      extractFromCurrentWallpaper();
    }
  }

  function shrink(dataUrl, done) {
    var img = new Image();
    img.onload = function () {
      var max = 1920;
      var scale = Math.min(1, max / Math.max(img.width, img.height));
      var w = Math.max(1, Math.round(img.width * scale));
      var h = Math.max(1, Math.round(img.height * scale));
      var canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      canvas.getContext("2d").drawImage(img, 0, 0, w, h);
      done(canvas.toDataURL("image/jpeg", 0.84));
    };
    img.onerror = function () {
      done(dataUrl);
    };
    img.src = dataUrl;
  }

  function useFile(file) {
    if (!file || !/^image\//.test(file.type)) return;
    state.fileName = file.name || "";
    var reader = new FileReader();
    reader.onload = function (ev) {
      shrink(String(ev.target.result), function (out) {
        state.image = out;
        apply(true);
        persist();
        if (state.autoColor) extractFromCurrentWallpaper();
      });
    };
    reader.readAsDataURL(file);
  }

  function openBgPanel() {
    if (!panel) return;
    panel.removeAttribute("hidden");
    if (gear) gear.setAttribute("aria-expanded", "true");
    apply(false);
  }

  function closeBgPanel() {
    if (!panel) return;
    panel.setAttribute("hidden", "");
    if (gear) gear.setAttribute("aria-expanded", "false");
  }

  if (gear && panel) {
    gear.addEventListener("click", function () {
      if (panel.hasAttribute("hidden")) openBgPanel();
      else closeBgPanel();
    });
  }

  if (closeBtn) closeBtn.addEventListener("click", closeBgPanel);

  document.addEventListener("pointerdown", function (ev) {
    if (!panel || panel.hasAttribute("hidden")) return;
    if (panel.contains(ev.target) || (gear && gear.contains(ev.target))) return;
    closeBgPanel();
  });

  if (fileInput) {
    fileInput.addEventListener("change", function () {
      useFile(fileInput.files && fileInput.files[0]);
    });
  }

  if (dropZone) {
    ["dragenter", "dragover"].forEach(function (type) {
      dropZone.addEventListener(type, function (ev) {
        ev.preventDefault();
        dropZone.style.borderColor = "var(--accent)";
      });
    });
    ["dragleave", "drop"].forEach(function (type) {
      dropZone.addEventListener(type, function (ev) {
        ev.preventDefault();
        dropZone.style.borderColor = "";
      });
    });
    dropZone.addEventListener("drop", function (ev) {
      var dt = ev.dataTransfer;
      if (dt && dt.files && dt.files[0]) useFile(dt.files[0]);
    });
  }

  galleryItems.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var bg = btn.dataset.bg || "";
      var ov = btn.dataset.overlay !== undefined ? Number(btn.dataset.overlay) : NaN;
      selectPreset(bg, ov, btn.dataset.accent || "", btn.dataset.alt || "");
    });
  });

  if (autoColorInput) {
    autoColorInput.addEventListener("change", function () {
      state.autoColor = !!autoColorInput.checked;
      persist();
    });
  }

  swatches.forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.accent = btn.dataset.accent || DEFAULT.accent;
      state.accentAlt = btn.dataset.alt || DEFAULT.accentAlt;
      apply(false);
      persist();
    });
  });

  if (extractBtn) {
    extractBtn.addEventListener("click", function () {
      var old = extractBtn.textContent;
      extractFromCurrentWallpaper(function (ok) {
        extractBtn.textContent = ok ? "✦ 已匹配壁纸色" : "暂无可采样壁纸";
        window.setTimeout(function () {
          extractBtn.textContent = old;
        }, 1600);
      });
    });
  }

  if (overlayInput) {
    overlayInput.addEventListener("input", function () {
      state.overlay = Number(overlayInput.value);
      apply(false);
      persist();
    });
  }

  if (blurInput) {
    blurInput.addEventListener("input", function () {
      state.blur = Number(blurInput.value);
      apply(false);
      persist();
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", function () {
      state.image = AURORA_SENTINEL;
      state.fileName = "";
      apply(true);
      persist();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      state.image = "";
      state.fileName = "";
      state.overlay = DEFAULT.overlay;
      state.blur = DEFAULT.blur;
      state.accent = DEFAULT.accent;
      state.accentAlt = DEFAULT.accentAlt;
      apply(true);
      persist();
    });
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var text = codeLines().join("\n");
      var done = function () {
        var old = copyBtn.textContent;
        copyBtn.textContent = "已复制 ✓";
        window.setTimeout(function () {
          copyBtn.textContent = old;
        }, 1400);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, done);
      } else {
        var area = document.createElement("textarea");
        area.value = text;
        document.body.appendChild(area);
        area.select();
        try {
          document.execCommand("copy");
        } catch (err) {
          /* ignore */
        }
        document.body.removeChild(area);
        done();
      }
    });
  }

  apply(false);

  /* --------------------- Ctrl/Cmd + K 命令搜索面板 --------------------- */

  var cmdk = document.getElementById("cmdk");
  var cmdkInput = document.getElementById("cmdkInput");
  var cmdkList = document.getElementById("cmdkList");
  var searchCache = null;
  var searchLoading = false;
  var activeCmdIdx = 0;
  var flatCmdItems = [];

  function escHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function highlightText(text, query) {
    var safe = escHtml(text);
    if (!query) return safe;
    var escapedQ = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return safe.replace(new RegExp("(" + escapedQ + ")", "ig"), "<mark>$1</mark>");
  }

  function builtInActions() {
    var base = SITE.baseurl || "";
    var list = [
      {
        title: "返回首页",
        sub: "查看个人名片、Bento 项目与最新随笔",
        meta: "页面",
        keywords: "home index 首页 主页",
        run: function () {
          window.location.href = base + "/";
        }
      },
      {
        title: "全部随笔归档",
        sub: "按年份时间轴浏览所有文章",
        meta: "页面",
        keywords: "archives 归档 时间轴 文章",
        run: function () {
          window.location.href = base + "/archives/";
        }
      },
      {
        title: "关于我",
        sub: "了解河洛温与在折腾的项目",
        meta: "页面",
        keywords: "about 关于 简介",
        run: function () {
          window.location.href = base + "/about/";
        }
      },
      {
        title: "切换赏图模式",
        sub: "一键隐藏前景卡片，沉浸欣赏完整壁纸",
        meta: "指令",
        keywords: "pure view 赏图 纯净 壁纸 隐藏",
        run: function () {
          setPureView(!body.classList.contains("is-pure-view"));
        }
      },
      {
        title: "打开背景与氛围设置",
        sub: "切换壁纸画廊、主题配色与遮罩模糊",
        meta: "指令",
        keywords: "bg wallpaper theme 背景 壁纸 主题 面板",
        run: function () {
          openBgPanel();
        }
      },
      {
        title: "✦ 从当前壁纸智能取色",
        sub: "自动提取壁纸主副色并更新全站星雾高光",
        meta: "指令",
        keywords: "color extract 取色 配色 主题",
        run: function () {
          extractFromCurrentWallpaper();
        }
      }
    ];

    galleryItems.forEach(function (btn) {
      var name = btn.title || (btn.textContent || "").trim();
      var bg = btn.dataset.bg || "";
      var ov = btn.dataset.overlay !== undefined ? Number(btn.dataset.overlay) : NaN;
      list.push({
        title: "切换壁纸：" + name,
        sub: bg ? "交叉淡入切换预设壁纸" : "切回纯星云极光动态背景",
        meta: "壁纸",
        keywords: "wallpaper bg 壁纸 切换 " + name,
        run: function () {
          selectPreset(bg, ov, btn.dataset.accent || "", btn.dataset.alt || "");
        }
      });
    });

    return list;
  }

  function loadSearchIndex(cb) {
    if (searchCache) {
      cb(searchCache);
      return;
    }
    if (searchLoading) return;
    searchLoading = true;
    var url = (SITE.baseurl || "") + "/search.json";
    fetch(url)
      .then(function (r) {
        return r.ok ? r.json() : { posts: [], projects: [] };
      })
      .then(function (data) {
        searchCache = data || { posts: [], projects: [] };
        searchLoading = false;
        cb(searchCache);
      })
      .catch(function () {
        searchCache = { posts: [], projects: [] };
        searchLoading = false;
        cb(searchCache);
      });
  }

  function renderCmdk(query) {
    if (!cmdkList) return;
    var q = String(query || "").trim();
    var ql = q.toLowerCase();
    var data = searchCache || { posts: [], projects: [] };

    var matchedPosts = (data.posts || []).filter(function (p) {
      if (!ql) return true;
      return (
        (p.title || "").toLowerCase().indexOf(ql) !== -1 ||
        (p.series || "").toLowerCase().indexOf(ql) !== -1 ||
        (p.excerpt || "").toLowerCase().indexOf(ql) !== -1 ||
        (p.content || "").toLowerCase().indexOf(ql) !== -1 ||
        (p.date || "").indexOf(ql) !== -1
      );
    });

    var matchedProjects = (data.projects || []).filter(function (p) {
      if (!ql) return true;
      var tags = Array.isArray(p.tags) ? p.tags.join(" ") : "";
      return (
        (p.name || "").toLowerCase().indexOf(ql) !== -1 ||
        (p.repo || "").toLowerCase().indexOf(ql) !== -1 ||
        (p.description || "").toLowerCase().indexOf(ql) !== -1 ||
        (p.language || "").toLowerCase().indexOf(ql) !== -1 ||
        tags.toLowerCase().indexOf(ql) !== -1
      );
    });

    var matchedActions = builtInActions().filter(function (a) {
      if (!ql) return true;
      return (
        a.title.toLowerCase().indexOf(ql) !== -1 ||
        a.sub.toLowerCase().indexOf(ql) !== -1 ||
        a.keywords.toLowerCase().indexOf(ql) !== -1
      );
    });

    var groups = [];
    if (matchedPosts.length) {
      groups.push({
        label: "随笔文章",
        items: matchedPosts.slice(0, q ? 8 : 5).map(function (p) {
          return {
            title: p.title,
            sub: (p.series ? "✦ " + p.series + " · " : "") + (p.excerpt || ""),
            meta: p.date || "",
            run: function () {
              window.location.href = p.url;
            }
          };
        })
      });
    }
    if (matchedProjects.length) {
      groups.push({
        label: "开源项目",
        items: matchedProjects.slice(0, q ? 6 : 4).map(function (p) {
          return {
            title: p.name,
            sub: p.description || "",
            meta: p.language || "GitHub",
            run: function () {
              window.open(p.url, "_blank", "noopener");
            }
          };
        })
      });
    }
    if (matchedActions.length) {
      groups.push({
        label: "快捷页面与指令",
        items: matchedActions.slice(0, q ? 8 : 6)
      });
    }

    flatCmdItems = [];
    if (!groups.length) {
      cmdkList.innerHTML = '<div class="cmdk__empty">没有找到与「' + escHtml(q) + '」相关的内容</div>';
      return;
    }

    var html = "";
    groups.forEach(function (g) {
      html += '<div class="cmdk__group">' + escHtml(g.label) + "</div>";
      g.items.forEach(function (item) {
        var idx = flatCmdItems.length;
        flatCmdItems.push(item);
        html +=
          '<button type="button" class="cmdk__item' +
          (idx === 0 ? " is-selected" : "") +
          '" role="option" data-cmdk-idx="' +
          idx +
          '">' +
          '<span class="cmdk__item-main">' +
          '<span class="cmdk__item-title">' +
          highlightText(item.title, q) +
          "</span>" +
          (item.sub
            ? '<span class="cmdk__item-sub">' + highlightText(item.sub, q) + "</span>"
            : "") +
          "</span>" +
          (item.meta ? '<span class="cmdk__item-meta">' + escHtml(item.meta) + "</span>" : "") +
          "</button>";
      });
    });

    cmdkList.innerHTML = html;
    activeCmdIdx = 0;
  }

  function syncCmdSelection() {
    if (!cmdkList) return;
    var nodes = cmdkList.querySelectorAll(".cmdk__item");
    Array.prototype.forEach.call(nodes, function (el, i) {
      var sel = i === activeCmdIdx;
      el.classList.toggle("is-selected", sel);
      if (sel && el.scrollIntoView) el.scrollIntoView({ block: "nearest" });
    });
  }

  function openCmdk() {
    if (!cmdk) return;
    closeBgPanel();
    cmdk.removeAttribute("hidden");
    if (cmdkInput) {
      cmdkInput.value = "";
      cmdkInput.focus();
    }
    renderCmdk("");
    loadSearchIndex(function () {
      if (!cmdk.hasAttribute("hidden")) {
        renderCmdk(cmdkInput ? cmdkInput.value : "");
      }
    });
  }

  function closeCmdk() {
    if (!cmdk) return;
    cmdk.setAttribute("hidden", "");
  }

  function runCmdAt(idx) {
    var item = flatCmdItems[idx];
    if (!item) return;
    closeCmdk();
    item.run();
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-open-cmdk]"), function (el) {
    el.addEventListener("click", openCmdk);
  });

  Array.prototype.forEach.call(document.querySelectorAll("[data-close-cmdk]"), function (el) {
    el.addEventListener("click", closeCmdk);
  });

  if (cmdkInput) {
    cmdkInput.addEventListener("input", function () {
      renderCmdk(cmdkInput.value);
    });
  }

  if (cmdkList) {
    cmdkList.addEventListener("click", function (ev) {
      var btn = ev.target.closest("[data-cmdk-idx]");
      if (!btn) return;
      runCmdAt(Number(btn.dataset.cmdkIdx));
    });
  }

  /* 全局快捷键：Ctrl/Cmd+K、/、方向键、Esc */
  document.addEventListener("keydown", function (ev) {
    var isInput =
      ev.target &&
      (/INPUT|TEXTAREA|SELECT/.test(ev.target.tagName) || ev.target.isContentEditable);

    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "k") {
      ev.preventDefault();
      if (cmdk && !cmdk.hasAttribute("hidden")) closeCmdk();
      else openCmdk();
      return;
    }

    if (ev.key === "/" && !isInput && cmdk && cmdk.hasAttribute("hidden")) {
      ev.preventDefault();
      openCmdk();
      return;
    }

    if (cmdk && !cmdk.hasAttribute("hidden")) {
      if (ev.key === "Escape") {
        ev.preventDefault();
        closeCmdk();
      } else if (ev.key === "ArrowDown" && flatCmdItems.length) {
        ev.preventDefault();
        activeCmdIdx = (activeCmdIdx + 1) % flatCmdItems.length;
        syncCmdSelection();
      } else if (ev.key === "ArrowUp" && flatCmdItems.length) {
        ev.preventDefault();
        activeCmdIdx = (activeCmdIdx - 1 + flatCmdItems.length) % flatCmdItems.length;
        syncCmdSelection();
      } else if (ev.key === "Enter" && flatCmdItems.length) {
        ev.preventDefault();
        runCmdAt(activeCmdIdx);
      }
      return;
    }

    if (ev.key === "Escape") {
      if (lightbox && !lightbox.hasAttribute("hidden")) closeLightbox();
      else if (body.classList.contains("is-pure-view")) setPureView(false);
      else closeBgPanel();
    }
  });
})();
