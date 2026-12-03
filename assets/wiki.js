/*
  Wiki 共通の JS（ナレが管理）。素の JS で、ビルドの道具は使わない。
  やること：
    - <meta name="wiki:layout"> を見て、縦長（scroll）かスライド（slides）で表示する。
      どちらで作るかはページを作るときに決める。読む人が切り替える仕組みは無い
    - スライド：1つの節を1枚にして今の1枚だけを出す。はみ出したらコンソールに警告を出す
    - 左：分野の目次（../toc.json）、右：ページの目次 / スライドの題名の一覧
    - 上部：パンくず、版の表示
    - スマホ：左右をドロワーで引き出す
    - 図（figure の中の img と svg）：タップかクリックで画面いっぱいに拡大する
    - TOP のページ（data-wiki-index="top" / "domain"）
      Wiki の TOP は domains.json から分野の一覧を描く
      分野の TOP は左に分野の目次（個別ページと同じもの）、右に toc.json の updated が新しい5件を描く
  読めないもの（toc.json など）があっても、本文は動く。
*/
(function () {
  'use strict';

  var doc = document;
  var article = doc.querySelector('article.wk-article');
  var indexPage = doc.querySelector('main[data-wiki-index]');
  if (!article && !indexPage) return;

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

  if (!article) { buildIndex(indexPage); return; }

  /* ---------- 左の目次とドロワー（個別ページと分野の TOP で使う） ---------- */
  function makeLeft() {
    var button = el('button', 'wk-btn wk-menu-btn', '☰ 分野');
    button.type = 'button';
    var nav = el('nav', 'wk-side wk-left');
    nav.setAttribute('aria-label', '分野の目次');
    return { button: button, nav: nav };
  }
  function makeBackdrop() {
    var b = el('button', 'wk-backdrop');
    b.type = 'button';
    b.setAttribute('aria-label', '閉じる');
    return b;
  }
  // base は、このページから分野のフォルダーへの相対パス（個別ページは '../'、分野の TOP は ''）
  function renderToc(nav, toc, base, current) {
    nav.textContent = '';
    var title = el('p', 'panel-title');
    title.appendChild(link(base + 'index.html', toc.title || toc.domain || '分野'));
    nav.appendChild(title);
    (toc.groups || []).forEach(function (g) {
      nav.appendChild(el('p', 'group-title', g.title));
      var ul = el('ul');
      (g.pages || []).forEach(function (p) {
        var li = el('li');
        var a = link(base + encodeURIComponent(p.slug) + '/', p.title);
        if (p.slug === current) a.setAttribute('aria-current', 'page');
        li.appendChild(a);
        ul.appendChild(li);
      });
      nav.appendChild(ul);
    });
    var cur = nav.querySelector('[aria-current]');
    if (cur) keepVisible(nav, cur);
  }
  function keepVisible(container, node) {
    var c = container.getBoundingClientRect();
    var n = node.getBoundingClientRect();
    if (n.top < c.top + 40) container.scrollTop -= (c.top + 40 - n.top);
    else if (n.bottom > c.bottom - 40) container.scrollTop += (n.bottom - c.bottom + 40);
  }
  function closeDrawers(app) { app.classList.remove('open-left', 'open-right'); }
  function bindDrawer(app, button, side) {      // side は 'open-left' か 'open-right'
    button.addEventListener('click', function () {
      var open = !app.classList.contains(side);
      closeDrawers(app);
      if (open) app.classList.add(side);
    });
  }

  /* ---------- TOP のページ（Wiki の TOP、分野の TOP） ---------- */
  function buildIndex(page) {
    var isDomain = page.getAttribute('data-wiki-index') === 'domain';
    var list = page.querySelector('[data-wiki-list]');
    var h1 = page.querySelector('h1');

    var app = el('div', 'wk-app is-index');
    var bar = el('header', 'wk-bar');
    var crumbs = el('div', 'wk-crumbs');
    var here = null, side = null;
    page.parentNode.insertBefore(app, page);
    app.appendChild(bar);
    if (isDomain) {
      // 分野の TOP は、左に分野の目次、右に本文の2列。スマホでは目次を引き出す
      app.classList.add('is-domain');
      crumbs.appendChild(link(new URL('index.html', siteRoot).href, 'Wiki'));
      crumbs.appendChild(el('span', 'sep', '／'));
      here = el('span', 'here', h1 ? h1.textContent.trim() : '分野');
      crumbs.appendChild(here);
      side = makeLeft();
      var body = el('div', 'wk-body');
      var main = el('div', 'wk-main');
      var backdrop = makeBackdrop();
      main.appendChild(page);
      body.appendChild(side.nav);
      body.appendChild(main);
      bar.appendChild(side.button);
      app.appendChild(body);
      app.appendChild(backdrop);
      bindDrawer(app, side.button, 'open-left');
      backdrop.addEventListener('click', function () { closeDrawers(app); });
      doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrawers(app); });
    } else {
      crumbs.appendChild(el('span', 'here', 'Wiki'));
      app.appendChild(page);
    }
    bar.appendChild(crumbs);
    if (!list) return;

    var file = isDomain ? 'toc.json' : 'domains.json';
    fetch(new URL(file, location.href).href)
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) {
        list.textContent = '';
        if (isDomain) renderDomain(data); else renderTop(data);
      })
      .catch(function (e) {
        console.warn('[wiki] ' + file + ' を読めません', e);
        if (isDomain) app.classList.add('no-left');
        list.textContent = '';
        list.appendChild(el('p', 'wk-note', file + ' を読めないので、一覧を出せません。ファイルを直接開いているときは、リポジトリのルートで python3 -m http.server 8765 を実行して（使用中なら別の番号。例：8766）、http://localhost:<番号>/ から開いてください。'));
      });

    function renderDomain(toc) {
      if (toc.title && here) here.textContent = toc.title;
      renderToc(side.nav, toc, '', null);

      // 最近の更新：updated（YYYY-MM-DD）があるページを新しい順に5件。同じ日は toc.json に書いた順
      var pages = [];
      (toc.groups || []).forEach(function (g) {
        (g.pages || []).forEach(function (p) {
          if (/^\d{4}-\d{2}-\d{2}$/.test(p.updated || '')) pages.push(p);
        });
      });
      pages.sort(function (a, b) { return a.updated < b.updated ? 1 : a.updated > b.updated ? -1 : 0; });
      list.appendChild(el('h2', '', '最近の更新'));
      if (!pages.length) { list.appendChild(el('p', 'wk-note', 'まだ更新がありません。')); return; }
      var ul = el('ul', 'wk-cards wk-recent');
      pages.slice(0, 5).forEach(function (p) {
        var slides = p.layout === 'slides';
        var li = card(encodeURIComponent(p.slug) + '/', p.title, p.summary,
          el('span', 'wk-badge' + (slides ? ' is-slides' : ''), slides ? 'スライド' : '縦長'));
        var date = el('time', 'wk-card-date', p.updated + ' 更新');
        date.dateTime = p.updated;
        li.firstChild.appendChild(date);
        ul.appendChild(li);
      });
      list.appendChild(ul);
    }

    function renderTop(data) {
      var ul = el('ul', 'wk-cards');
      (data.domains || []).forEach(function (d) {
        var path = d.path || encodeURIComponent(d.id) + '/';     // path が無ければ <id>/
        ul.appendChild(card(path, d.title || d.id, d.summary, d.bot ? el('span', 'wk-badge', '担当：' + d.bot) : null));
      });
      list.appendChild(ul.firstChild ? ul : el('p', 'wk-note', 'まだ分野がありません。'));
    }

    function card(href, title, summary, badge) {
      var li = el('li');
      var a = link(href, '', 'wk-card');
      var top = el('span', 'wk-card-top');
      top.appendChild(el('span', 'wk-card-title', title));
      if (badge) top.appendChild(badge);
      a.appendChild(top);
      if (summary) a.appendChild(el('span', 'wk-card-summary', summary));
      li.appendChild(a);
      return li;
    }
  }

  /* ---------- ページの情報 ---------- */
  var h1 = article.querySelector('h1');
  var pageTitle = h1 ? h1.textContent.trim() : doc.title;
  var domainId = meta('domain');
  var version = meta('version');
  var updated = meta('updated');
  var isSlides = meta('layout') === 'slides';
  var slug = decodeURIComponent(location.pathname.replace(/\/(index\.html)?$/, '').split('/').pop());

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
  var leftParts = makeLeft();
  var left = leftParts.nav;
  var right = el('nav', 'wk-side wk-right');
  right.setAttribute('aria-label', 'このページの目次');
  var main = el('div', 'wk-main');
  var area = el('div', 'wk-stagearea');
  var slidenav = el('div', 'wk-slidenav');
  var backdrop = makeBackdrop();

  // 上部のバー
  var leftBtn = leftParts.button;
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
  var rightBtn = el('button', 'wk-btn wk-menu-btn', isSlides ? 'スライド一覧' : '目次');
  rightBtn.type = 'button';

  bar.appendChild(leftBtn);
  bar.appendChild(crumbs);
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
  app.classList.toggle('is-slides', isSlides);
  doc.documentElement.classList.toggle('wk-slides', isSlides);

  /* ---------- 左：分野の目次 ---------- */
  var tocUrl = new URL('../toc.json', location.href);
  fetch(tocUrl.href)
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(renderLeft)
    .catch(function () { app.classList.add('no-left'); });

  function renderLeft(toc) {
    if (toc.title) domainCrumb.textContent = toc.title;
    renderToc(left, toc, '../', slug);
  }

  /* ---------- 右：ページの目次 / スライドの一覧 ---------- */
  var tocLinks = [];   // 縦長：{ a, h }
  function renderRight() {
    right.textContent = '';
    tocLinks = [];
    if (isSlides) {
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

  /* 縦長：スクロール位置に合わせて今の節を強調 */
  var spyQueued = false;
  function spy() {
    if (isSlides || !tocLinks.length) return;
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

  /* ---------- スライドの表示と移動 ---------- */
  var cur = 0;

  function show(i) {
    cur = Math.max(0, Math.min(slides.length - 1, i));
    slides.forEach(function (s, k) { s.el.classList.toggle('is-current', k === cur); });
    counter.textContent = (cur + 1) + ' / ' + slides.length;
    prevBtn.disabled = cur === 0;
    nextBtn.disabled = cur === slides.length - 1;
    markSlide();
    safe(function () { history.replaceState(null, '', '#' + slides[cur].id); });
    checkSlide(cur);
  }
  function markSlide() {
    right.querySelectorAll('a[data-index]').forEach(function (a) {
      if (Number(a.dataset.index) === cur) {
        a.setAttribute('aria-current', 'location');
        keepVisible(right, a);
      } else a.removeAttribute('aria-current');
    });
  }
  function go(i) { if (isSlides) show(i); }
  prevBtn.addEventListener('click', function () { go(cur - 1); });
  nextBtn.addEventListener('click', function () { go(cur + 1); });

  /* 画面の空きに1枚を収める。中身は決まったデザイン寸法で組み、--scale で拡大・縮小する。
       PC など：16:9 の箱。デザイン寸法は 960 × 540
       スマホ幅（600px 以下）：空きいっぱいの縦長の箱。デザイン寸法は少なくとも 370 × 600 */
  var phone = window.matchMedia('(max-width: 600px)');   // wiki.css の区切りと合わせる
  function fit() {
    if (!isSlides) return;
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
    var scale = phone.matches ? Math.min(iw / 370, ih / 600) : iw / 960;
    article.style.width = sw + 'px';
    article.style.height = sh + 'px';
    article.style.setProperty('--dw', (iw / scale) + 'px');
    article.style.setProperty('--dh', (ih / scale) + 'px');
    article.style.setProperty('--scale', String(scale));
  }

  /* ---------- はみ出しの検査（書き手向け） ---------- */
  // スライドは枠の中でスクロールしない。入りきらない分は切れるので、コンソールに警告を出して気づけるようにする
  var warned = {};
  function checkSlide(i) {
    var item = slides[i];
    var slide = item.el;
    var shown = slide.classList.contains('is-current');
    if (!shown) slide.classList.add('is-current');
    var box = slide.getBoundingClientRect();
    var cs = getComputedStyle(slide);
    var scale = box.width / slide.offsetWidth || 1;
    var right_ = box.right - parseFloat(cs.paddingRight) * scale;
    var bottom = box.bottom - parseFloat(cs.paddingBottom) * scale;
    var top = box.top + parseFloat(cs.paddingTop) * scale;
    var overX = 0, overY = 0, small = false;
    slide.querySelectorAll('*').forEach(function (n) {
      if (n.closest('svg') || n.tagName === 'SOURCE') return;
      var r = n.getBoundingClientRect();
      if (n.tagName === 'IMG' && r.height <= 1) small = true;   // 文章に押されて図がつぶれた
      if (r.width <= 1 || r.height <= 1) return;     // 画面に出さないもの
      overX = Math.max(overX, (r.right - right_) / scale);
      overY = Math.max(overY, (r.bottom - bottom) / scale, (top - r.top) / scale);
      if (n.tagName === 'IMG' && n.complete && n.naturalWidth) {
        var drawn = Math.min(r.width / n.naturalWidth, r.height / n.naturalHeight) / scale;
        if (drawn < 0.6) small = true;
      }
    });
    if (!shown) slide.classList.remove('is-current');
    var problems = [];
    if (overY > 2 || overX > 2) problems.push('枠からはみ出しています（縦 ' + Math.max(0, Math.round(overY)) + 'px、横 ' + Math.max(0, Math.round(overX)) + 'px）');
    if (small) problems.push('図が小さくなりすぎています');
    if (!problems.length) { delete slide.dataset.overflow; return; }
    slide.dataset.overflow = problems.join('。');
    var message = '[wiki] スライド ' + (i + 1) + '「' + item.title + '」(#' + item.id + ')：' + problems.join('。') + '。書く量を減らしてください';
    if (!warned[message]) { warned[message] = true; console.warn(message); }
  }
  function checkAll() {
    if (!isSlides) return;
    for (var i = 0; i < slides.length; i++) checkSlide(i);
  }
  var checkTimer = null;
  function refit() {
    fit();
    clearTimeout(checkTimer);
    checkTimer = setTimeout(checkAll, 300);
  }
  if (isSlides) {
    window.addEventListener('resize', refit);
    if (window.ResizeObserver) new ResizeObserver(refit).observe(area);
    window.addEventListener('load', refit);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(refit);
    article.querySelectorAll('img').forEach(function (img) { img.addEventListener('load', refit); });
  }

  /* ---------- キー・スワイプ・リンク ---------- */
  doc.addEventListener('keydown', function (e) {
    if (viewer && viewer.open) return;      // 拡大表示中は後ろのスライドを動かさない（Esc は dialog が閉じる）
    if (e.key === 'Escape') { closeDrawers(app); return; }
    if (!isSlides || e.metaKey || e.ctrlKey || e.altKey) return;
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
    if (!isSlides || e.touches.length !== 1 || e.target.closest('.table-wrap, pre')) { tx = null; return; }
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
    closeDrawers(app);
    if (!isSlides) return;
    var target = findTarget(a.getAttribute('href'));
    if (target < 0) return;
    e.preventDefault();
    show(target);
  });
  // #id がある1枚の番号。無ければ -1
  function findTarget(hash) {
    if (!hash || hash.length < 2) return -1;
    var t = doc.getElementById(decodeURIComponent(hash.slice(1)));
    if (!t) return -1;
    for (var i = 0; i < slides.length; i++) if (slides[i].el.contains(t)) return i;
    return -1;
  }
  window.addEventListener('hashchange', function () {
    if (!isSlides) return;
    var t = findTarget(location.hash);
    if (t >= 0) show(t);
  });

  /* ---------- スマホのドロワー ---------- */
  bindDrawer(app, leftBtn, 'open-left');
  bindDrawer(app, rightBtn, 'open-right');
  backdrop.addEventListener('click', function () { closeDrawers(app); });

  /* ---------- 図の拡大表示 ---------- */
  var viewer = null, viewerBody, viewerTitle, viewerPic = null;
  var MIN_ZOOM = 0.6;     // 原寸の何倍より小さくはしないか（これより小さいと図の文字が読めない）
  var MAX_ZOOM = 1.6;

  function buildViewer() {
    viewer = el('dialog', 'wk-viewer');
    var top = el('div', 'wk-viewer-bar');
    viewerTitle = el('p', 'wk-viewer-title');
    var close = el('button', 'wk-btn', '✕ 閉じる');
    close.type = 'button';
    close.addEventListener('click', function () { viewer.close(); });
    top.appendChild(viewerTitle);
    top.appendChild(close);
    viewerBody = el('div', 'wk-viewer-body');
    viewer.appendChild(top);
    viewer.appendChild(viewerBody);
    viewer.addEventListener('close', function () {
      doc.documentElement.classList.remove('wk-viewing');
      viewerBody.textContent = '';
      viewerPic = null;
    });
    window.addEventListener('resize', sizeViewer);
    doc.body.appendChild(viewer);
  }

  function openViewer(pic) {
    if (!viewer) buildViewer();
    var rect = pic.getBoundingClientRect();
    var ratio = rect.width ? rect.height / rect.width : 0.5;
    var width, copy;
    if (pic.tagName.toLowerCase() === 'img') {
      // 枠に合わせて縮めた図は、見えている箱ではなく図そのものの縦横比を使う
      if (pic.naturalWidth > 300) ratio = pic.naturalHeight / pic.naturalWidth;
      copy = el('img');
      copy.src = pic.currentSrc || pic.src;
      copy.alt = pic.alt;
      // 大きさの指定が無い SVG は、ブラウザが 300px と答えるので、仮の幅を使う
      width = pic.naturalWidth > 300 ? pic.naturalWidth : 1200;
    } else {
      copy = pic.cloneNode(true);
      copy.removeAttribute('tabindex');
      copy.removeAttribute('role');
      var box = pic.viewBox && pic.viewBox.baseVal;
      width = box && box.width ? box.width : 1200;
    }
    viewerPic = { node: copy, width: width, ratio: ratio };
    var caption = pic.closest('figure').querySelector('figcaption');
    viewerTitle.textContent = caption ? caption.textContent.trim() : '図';
    viewerBody.textContent = '';
    viewerBody.appendChild(copy);
    closeDrawers(app);
    doc.documentElement.classList.add('wk-viewing');
    viewer.showModal();
    sizeViewer();
    viewerBody.scrollLeft = 0;
    viewerBody.scrollTop = 0;
  }

  /* 画面に全体が入る大きさにする。小さくなりすぎるときは MIN_ZOOM で止め、はみ出した分はスクロールで見る */
  function sizeViewer() {
    if (!viewerPic || !viewer.open) return;
    var w = viewerBody.clientWidth - 24, h = viewerBody.clientHeight - 24;
    var fitZoom = Math.min(w / viewerPic.width, h / (viewerPic.width * viewerPic.ratio));
    var zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, fitZoom));
    viewerPic.node.style.width = Math.floor(viewerPic.width * zoom) + 'px';
    viewerPic.node.style.height = Math.floor(viewerPic.width * zoom * viewerPic.ratio) + 'px';
  }

  if (window.HTMLDialogElement) {
    article.querySelectorAll('figure img, figure svg').forEach(function (pic) {
      if (pic.parentElement.closest('svg, a')) return;     // svg の中の部品と、リンクの図は除く
      pic.classList.add('wk-zoomable');
      pic.setAttribute('tabindex', '0');
      pic.setAttribute('role', 'button');
      pic.setAttribute('aria-label', '図を拡大：' + (pic.getAttribute('alt') || pic.getAttribute('aria-label') || ''));
      pic.addEventListener('click', function () { openViewer(pic); });
      pic.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openViewer(pic); }
      });
    });
  }

  /* ---------- 最初の表示 ---------- */
  renderRight();
  if (isSlides) {
    fit();
    show(Math.max(0, findTarget(location.hash)));
  } else if (location.hash) {
    var t0 = doc.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (t0) t0.scrollIntoView();
  }
})();
