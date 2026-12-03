/*
  Wiki 共通の JS（ナレが管理）。素の JS で、ビルドの道具は使わない。
  やること：
    - 縦長 / スライドの切り替え（既定は <meta name="wiki:layout">）
    - 左：分野の目次（../toc.json）、右：ページの目次 / スライドの題名の一覧
    - 上部：パンくず、版の表示
    - スマホ：左右をドロワーで引き出す
  読めないもの（toc.json など）があっても、本文は動く。
*/
(function () {
  'use strict';

  var doc = document;
  var article = doc.querySelector('article.wk-article');
  if (!article) return;

  /* ---------- 小さな道具 ---------- */
  function meta(name) {
    var m = doc.querySelector('meta[name="wiki:' + name + '"]');
    return m ? m.getAttribute('content') || '' : '';
  }
  function el(tag, cls, text) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function link(href, text, cls) {
    var a = el('a', cls, text);
    a.href = href;
    return a;
  }
  function safe(fn) { try { return fn(); } catch (e) { return null; } }

  var script = doc.currentScript || doc.querySelector('script[src$="wiki.js"]');
  var siteRoot = script ? new URL('../', script.src) : new URL('/', location.href);

  /* ---------- ページの情報 ---------- */
  var h1 = article.querySelector('h1');
  var pageTitle = h1 ? h1.textContent.trim() : doc.title;
  var domainId = meta('domain');
  var version = meta('version');
  var updated = meta('updated');
  var defaultLayout = meta('layout') === 'slides' ? 'slides' : 'scroll';
  var slug = decodeURIComponent(location.pathname.replace(/\/(index\.html)?$/, '').split('/').pop());
  var storeKey = 'wiki:layout:' + location.pathname.replace(/index\.html$/, '');

  // 見出しに id が無いときの保険（本来は書き手が付ける）
  var autoId = 0;
  article.querySelectorAll('h2, h3').forEach(function (h) {
    if (!h.id) h.id = 'h-' + (++autoId);
  });

  /* ---------- スライドの一覧（表紙 + 各 section） ---------- */
  var head = article.querySelector(':scope > header');
  var slides = [];
  if (head) {
    head.classList.add('wk-slide', 'wk-head');
    if (!head.id) head.id = 'cover';
    slides.push({ el: head, id: head.id, title: '表紙' });
  }
  article.querySelectorAll(':scope > section').forEach(function (s) {
    s.classList.add('wk-slide');
    var h2 = s.querySelector('h2');
    if (!s.id) s.id = h2 ? h2.id : 'slide-' + (slides.length + 1);
    slides.push({ el: s, id: s.id, title: h2 ? h2.textContent.trim() : s.id });
  });

  /* ---------- 画面の枠を組む ---------- */
  var app = el('div', 'wk-app');
  var bar = el('header', 'wk-bar');
  var body = el('div', 'wk-body');
  var left = el('nav', 'wk-side wk-left');
  left.setAttribute('aria-label', '分野の目次');
  var right = el('nav', 'wk-side wk-right');
  right.setAttribute('aria-label', 'このページの目次');
  var main = el('div', 'wk-main');
  var area = el('div', 'wk-stagearea');
  var slidenav = el('div', 'wk-slidenav');
  var backdrop = el('button', 'wk-backdrop');
  backdrop.type = 'button';
  backdrop.setAttribute('aria-label', '閉じる');

  // 上部のバー
  var leftBtn = el('button', 'wk-btn wk-menu-btn', '☰ 分野');
  leftBtn.type = 'button';
  var crumbs = el('div', 'wk-crumbs');
  crumbs.appendChild(link(new URL('index.html', siteRoot).href, 'Wiki'));
  crumbs.appendChild(el('span', 'sep', '／'));
  var domainCrumb = link(new URL('../index.html', location.href).href, domainId || '分野');
  crumbs.appendChild(domainCrumb);
  crumbs.appendChild(el('span', 'sep', '／'));
  crumbs.appendChild(el('span', 'here', pageTitle));
  if (version) {
    var vtext = '第' + version + '版' + (updated ? '・' + updated + ' 更新' : '');
    var v = link('#changelog', vtext, 'wk-version');
    v.title = '変更の履歴を見る';
    crumbs.appendChild(v);
  }
  var seg = el('div', 'wk-seg');
  seg.setAttribute('role', 'group');
  seg.setAttribute('aria-label', '見せ方');
  var segScroll = el('button', null, '縦長');
  var segSlides = el('button', null, 'スライド');
  segScroll.type = segSlides.type = 'button';
  seg.appendChild(segScroll);
  seg.appendChild(segSlides);
  var rightBtn = el('button', 'wk-btn', '目次');
  rightBtn.type = 'button';
  rightBtn.className = 'wk-btn wk-menu-btn';

  bar.appendChild(leftBtn);
  bar.appendChild(crumbs);
  bar.appendChild(seg);
  bar.appendChild(rightBtn);

  // スライドの下の操作
  var prevBtn = el('button', 'wk-btn', '‹ 前へ');
  var nextBtn = el('button', 'wk-btn', '次へ ›');
  prevBtn.type = nextBtn.type = 'button';
  var counter = el('span', 'count');
  slidenav.appendChild(prevBtn);
  slidenav.appendChild(counter);
  slidenav.appendChild(nextBtn);

  article.parentNode.insertBefore(app, article);
  area.appendChild(article);
  area.appendChild(slidenav);               // 操作はスライドの枠のすぐ下に置く
  main.appendChild(area);
  body.appendChild(left);
  body.appendChild(main);
  body.appendChild(right);
  app.appendChild(bar);
  app.appendChild(body);
  app.appendChild(backdrop);
  doc.body.insertBefore(app, doc.body.firstChild);

  /* ---------- 左：分野の目次 ---------- */
  var tocUrl = new URL('../toc.json', location.href);
  fetch(tocUrl.href)
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(renderLeft)
    .catch(function () { app.classList.add('no-left'); });

  function renderLeft(toc) {
    left.textContent = '';
    var title = el('p', 'panel-title');
    title.appendChild(link('../index.html', toc.title || toc.domain || '分野'));
    left.appendChild(title);
    if (toc.title) domainCrumb.textContent = toc.title;
    (toc.groups || []).forEach(function (g) {
      left.appendChild(el('p', 'group-title', g.title));
      var ul = el('ul');
      (g.pages || []).forEach(function (p) {
        var li = el('li');
        var a = link('../' + encodeURIComponent(p.slug) + '/', p.title);
        if (p.slug === slug) a.setAttribute('aria-current', 'page');
        li.appendChild(a);
        ul.appendChild(li);
      });
      left.appendChild(ul);
    });
    var cur = left.querySelector('[aria-current]');
    if (cur) keepVisible(left, cur);
  }

  /* ---------- 右：ページの目次 / スライドの一覧 ---------- */
  var tocLinks = [];   // 縦長：{ a, h }
  function renderRight() {
    right.textContent = '';
    tocLinks = [];
    if (mode === 'slides') {
      right.appendChild(el('p', 'panel-title', 'スライド（' + slides.length + ' 枚）'));
      var ul = el('ul');
      slides.forEach(function (s, i) {
        var li = el('li');
        var a = link('#' + s.id, '');
        a.appendChild(el('span', 'num', String(i + 1)));
        a.appendChild(doc.createTextNode(s.title));
        a.dataset.index = String(i);
        li.appendChild(a);
        ul.appendChild(li);
      });
      right.appendChild(ul);
      markSlide();
    } else {
      right.appendChild(el('p', 'panel-title', 'このページの目次'));
      var root = el('ul');
      var sub = null;
      article.querySelectorAll('h2, h3').forEach(function (h) {
        var a = link('#' + h.id, h.textContent.trim());
        var li = el('li');
        li.appendChild(a);
        if (h.tagName === 'H2') {
          root.appendChild(li);
          sub = null;
        } else {
          var parent = root.lastElementChild;
          if (!parent) { root.appendChild(li); } else {
            if (!sub) { sub = el('ul'); parent.appendChild(sub); }
            sub.appendChild(li);
          }
        }
        tocLinks.push({ a: a, h: h });
      });
      right.appendChild(root);
      spy();
    }
  }

  function keepVisible(container, node) {
    var c = container.getBoundingClientRect();
    var n = node.getBoundingClientRect();
    if (n.top < c.top + 40) container.scrollTop -= (c.top + 40 - n.top);
    else if (n.bottom > c.bottom - 40) container.scrollTop += (n.bottom - c.bottom + 40);
  }

  /* 縦長：スクロール位置に合わせて今の節を強調 */
  var spyQueued = false;
  function spy() {
    if (mode !== 'scroll' || !tocLinks.length) return;
    var line = bar.offsetHeight + 90;
    var active = tocLinks[0];
    for (var i = 0; i < tocLinks.length; i++) {
      if (tocLinks[i].h.getBoundingClientRect().top <= line) active = tocLinks[i];
    }
    if (window.innerHeight + window.scrollY >= doc.documentElement.scrollHeight - 4) {
      active = tocLinks[tocLinks.length - 1];
    }
    tocLinks.forEach(function (t) {
      if (t === active) {
        if (t.a.getAttribute('aria-current') !== 'location') {
          t.a.setAttribute('aria-current', 'location');
          keepVisible(right, t.a);
        }
      } else t.a.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', function () {
    if (spyQueued) return;
    spyQueued = true;
    requestAnimationFrame(function () { spyQueued = false; spy(); });
  }, { passive: true });

  /* ---------- 見せ方の切り替え ---------- */
  var mode = 'scroll';
  var cur = 0;

  function slideAtViewport() {
    // 縦長で今見ている節の番号
    var line = bar.offsetHeight + 90, idx = 0;
    slides.forEach(function (s, i) { if (s.el.getBoundingClientRect().top <= line) idx = i; });
    return idx;
  }

  function setMode(next, opts) {
    opts = opts || {};
    if (next === mode && opts.init !== true) return;
    var from = mode;
    mode = next;
    var isSlides = mode === 'slides';
    app.classList.toggle('is-slides', isSlides);
    doc.documentElement.classList.toggle('wk-slides', isSlides);
    segScroll.setAttribute('aria-pressed', String(!isSlides));
    segSlides.setAttribute('aria-pressed', String(isSlides));
    rightBtn.textContent = isSlides ? 'スライド一覧' : '目次';
    closeDrawers();

    if (isSlides) {
      if (opts.slide != null) cur = opts.slide;
      else if (from === 'scroll' && !opts.init) cur = slideAtViewport();
      article.style.removeProperty('width');
      article.style.removeProperty('height');
      renderRight();
      show(cur, { scrollTo: opts.target });
      fit();
    } else {
      article.style.width = article.style.height = '';
      article.classList.remove('is-narrow');
      ['--dw', '--dh', '--scale', '--sfs'].forEach(function (p) { article.style.removeProperty(p); });
      slides.forEach(function (s) { s.el.classList.remove('is-current'); });
      renderRight();
      if (!opts.init && from === 'slides') {
        window.scrollTo(0, 0);
        var t = slides[cur].el;
        window.scrollTo(0, t.getBoundingClientRect().top + window.scrollY - bar.offsetHeight - 8);
      }
    }
    if (opts.persist) safe(function () { localStorage.setItem(storeKey, mode); });
  }

  segScroll.addEventListener('click', function () { setMode('scroll', { persist: true }); });
  segSlides.addEventListener('click', function () { setMode('slides', { persist: true }); });

  /* ---------- スライドの表示と移動 ---------- */
  function show(i, opts) {
    opts = opts || {};
    cur = Math.max(0, Math.min(slides.length - 1, i));
    slides.forEach(function (s, k) { s.el.classList.toggle('is-current', k === cur); });
    var slide = slides[cur].el;
    slide.scrollTop = 0;
    if (opts.scrollTo && slide.contains(opts.scrollTo) && opts.scrollTo !== slide) {
      var scale = parseFloat(article.style.getPropertyValue('--scale')) || 1;
      slide.scrollTop = (opts.scrollTo.getBoundingClientRect().top - slide.getBoundingClientRect().top) / scale - 12;
    }
    counter.textContent = (cur + 1) + ' / ' + slides.length;
    prevBtn.disabled = cur === 0;
    nextBtn.disabled = cur === slides.length - 1;
    markSlide();
    if (history.replaceState) safe(function () { history.replaceState(null, '', '#' + slides[cur].id); });
  }
  function markSlide() {
    right.querySelectorAll('a[data-index]').forEach(function (a) {
      if (Number(a.dataset.index) === cur) {
        a.setAttribute('aria-current', 'location');
        keepVisible(right, a);
      } else a.removeAttribute('aria-current');
    });
  }
  function go(i) { if (mode === 'slides') show(i); }
  prevBtn.addEventListener('click', function () { go(cur - 1); });
  nextBtn.addEventListener('click', function () { go(cur + 1); });

  /* 画面の空きに1枚を収める。
     PC など：16:9 の箱。内側は --dw × --dh のデザイン寸法で組み、--scale で縮める。
     スマホ幅（600px 以下）：空きいっぱいの縦長の箱。縮めずに組む */
  var phone = window.matchMedia('(max-width: 600px)');   // wiki.css の区切りと合わせる
  function fit() {
    if (mode !== 'slides') return;
    var cs = getComputedStyle(area);
    var W = area.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    var H = area.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    H -= slidenav.offsetHeight + (parseFloat(cs.rowGap) || 0);   // 下の操作の分を空ける
    if (W <= 0 || H <= 0) return;
    var sw = W, sh = H;
    if (!phone.matches) {
      sh = W * 9 / 16;
      if (sh > H) { sh = H; sw = H * 16 / 9; }
    }
    sw = Math.floor(sw); sh = Math.floor(sh);
    var iw = sw - 2, ih = sh - 2;             // 枠線 1px ずつを引いた中身
    var narrow = iw < 600;                    // 箱が小さいときは、縮め方をゆるめる
    var dw = phone.matches ? iw : Math.min(1280, Math.round(iw * (narrow ? 1.2 : 1.5)));
    var scale = iw / dw;
    article.style.width = sw + 'px';
    article.style.height = sh + 'px';
    article.style.setProperty('--dw', dw + 'px');
    article.style.setProperty('--dh', (ih / scale) + 'px');
    article.style.setProperty('--scale', String(scale));
    article.style.setProperty('--sfs', (phone.matches ? 16 : dw >= 1000 ? 20 : narrow ? 17 : 18) + 'px');
    article.classList.toggle('is-narrow', narrow);
  }
  window.addEventListener('resize', fit);
  if (window.ResizeObserver) new ResizeObserver(fit).observe(area);

  /* ---------- キー・スワイプ・リンク ---------- */
  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeDrawers(); return; }
    if (mode !== 'slides' || e.metaKey || e.ctrlKey || e.altKey) return;
    var t = e.target;
    if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    if (t && t.isContentEditable) return;
    var k = e.key;
    if (k === 'ArrowRight' || k === 'PageDown') { e.preventDefault(); go(cur + 1); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); go(cur - 1); }
    else if (k === 'Home') { e.preventDefault(); go(0); }
    else if (k === 'End') { e.preventDefault(); go(slides.length - 1); }
  });

  var tx = null, ty = null;
  area.addEventListener('touchstart', function (e) {
    if (mode !== 'slides' || e.touches.length !== 1 || e.target.closest('.table-wrap, pre')) { tx = null; return; }
    tx = e.touches[0].clientX; ty = e.touches[0].clientY;
  }, { passive: true });
  area.addEventListener('touchend', function (e) {
    if (tx == null) return;
    var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    tx = null;
    if (Math.abs(dx) > 50 && Math.abs(dy) < 40) go(cur + (dx < 0 ? 1 : -1));
  }, { passive: true });

  // スライドでは、ページ内リンク（#id）をその1枚を開く動きにする
  doc.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    closeDrawers();
    if (mode !== 'slides') return;
    var target = findTarget(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    show(target.index, { scrollTo: target.el });
  });
  function findTarget(hash) {
    if (!hash || hash.length < 2) return null;
    var t = doc.getElementById(decodeURIComponent(hash.slice(1)));
    if (!t) return null;
    for (var i = 0; i < slides.length; i++) if (slides[i].el.contains(t)) return { index: i, el: t };
    return null;
  }
  window.addEventListener('hashchange', function () {
    if (mode !== 'slides') return;
    var t = findTarget(location.hash);
    if (t) show(t.index, { scrollTo: t.el });
  });

  /* ---------- スマホのドロワー ---------- */
  function closeDrawers() { app.classList.remove('open-left', 'open-right'); }
  leftBtn.addEventListener('click', function () {
    var open = !app.classList.contains('open-left');
    closeDrawers();
    if (open) app.classList.add('open-left');
  });
  rightBtn.addEventListener('click', function () {
    var open = !app.classList.contains('open-right');
    closeDrawers();
    if (open) app.classList.add('open-right');
  });
  backdrop.addEventListener('click', closeDrawers);

  /* ---------- 最初の表示 ---------- */
  var q = safe(function () { return new URLSearchParams(location.search).get('layout'); });
  var saved = safe(function () { return localStorage.getItem(storeKey); });
  var first = (q === 'slides' || q === 'scroll') ? q
    : (saved === 'slides' || saved === 'scroll') ? saved : defaultLayout;
  var startTarget = location.hash ? findTarget(location.hash) : null;
  mode = null;   // 初回は必ず描く
  setMode(first, { init: true, slide: startTarget ? startTarget.index : 0, target: startTarget ? startTarget.el : null });
  if (first === 'scroll' && location.hash) {
    var t0 = doc.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (t0) t0.scrollIntoView();
  }
})();
