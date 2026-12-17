/* 遠征記録帳 ── data/YYYY.json から年ファイルの本文を組み立てる
 * 文字列フィールドはHTMLとして扱う(<strong> や <br> をそのまま使える)。
 * 書き換えるのは本人(編集画面・Claude)だけという前提。
 */
(function (global) {
  'use strict';

  var NOTE_STYLE = 'font-size:.8rem;color:#6B7280;margin-top:10px';
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  };
  var h = function (s) { return s == null ? '' : String(s); };
  var map = function (arr, fn) { return (arr || []).map(fn).join('\n'); };

  function card(t) {
    var no = t.card.no || ('遠征<b>' + esc(t.no) + '</b>');
    return '<a class="trip-card' + (t.status === 'tentative' ? ' tentative' : '') + '" href="#' + esc(t.id) + '">' +
      '<span class="no" aria-hidden="true">' + no + '</span>' +
      '<span class="meta"><span class="date">' + h(t.card.date) + '</span>' +
      '<span class="name">' + h(t.card.name) + '</span>' +
      '<span class="detail">' + h(t.card.detail) + '</span></span>' +
      '<span class="go">→</span></a>';
  }

  function chip(c) {
    return '<span class="chip' + (c.type ? ' ' + esc(c.type) : '') + '">' + h(c.text) + '</span>';
  }

  function stop(s) {
    var k = 'stop' + (s.major ? ' major' : '') + (s.skipped ? ' skipped' : '');
    var how = (s.how != null || (s.chips && s.chips.length))
      ? '<p class="how">' + h(s.how) + map(s.chips, chip).replace(/\n/g, '') + '</p>' : '';
    return '<div class="' + k + '"><div class="time">' + h(s.time) + '</div>' +
      '<div class="rail"><span class="pin"></span></div>' +
      '<div class="body"><p class="what">' + h(s.what) + '</p>' + how + h(s.extraHtml) + '</div></div>';
  }

  function list(items, extra) {
    if (!items || !items.length) return '';
    return '<div class="day-note' + (extra || '') + '"><ul>' +
      items.map(function (li) { return '<li>' + h(li) + '</li>'; }).join('') + '</ul></div>';
  }

  function photos(ps) {
    if (!ps || !ps.length) return '';
    return '<div class="photos">' + ps.map(function (p) {
      return '<figure class="photo"><a href="' + esc(p.src) + '" target="_blank" rel="noopener">' +
        '<img src="' + esc(p.src) + '" alt="' + esc(p.alt) + '" loading="lazy"></a>' +
        '<figcaption>' + h(p.caption) + '</figcaption></figure>';
    }).join('') + '</div>';
  }

  function day(d) {
    var parts = {
      route: '<div class="route">' + map(d.stops, stop) + '</div>',
      photos: photos(d.photos),
      notes: list(d.notes),
      actual: list(d.actual, ' actual')
    };
    var order = d.order || ['route', 'photos', 'notes', 'actual'];
    var bi = 0, body = order.map(function (o) {
      return o === 'block' ? h((d.blocks || [])[bi++]) : parts[o];
    }).join('\n');
    if (!d.order) body += map(d.blocks, h);
    var tagColor = d.lineTagColor || d.color;
    return '<section class="day" id="' + esc(d.id) + '"' + (d.color ? ' style="--line-color:' + esc(d.color) + '"' : '') + '>' +
      '<div class="day-head"><div class="day-stamp" aria-hidden="true"><span class="d">' + h(d.date) + '</span>' +
      '<span class="w">' + h(d.dow) + '</span></div><div class="day-title"><h2>' + h(d.title) + '</h2>' +
      '<p class="theme">' + h(d.theme) + '</p>' +
      (d.lineTag ? '<span class="line-tag"' + (d.lineTagStyle ? ' style="' + esc(d.lineTagStyle) + '"' : tagColor ? ' style="background:' + esc(tagColor) + '"' : '') + '>' + h(d.lineTag) + '</span>' : '') +
      '</div></div>' + body + '</section>';
  }

  function info(s) {
    var inner = '';
    if (s.type === 'todo') {
      inner = '<ul class="check">' + map(s.items, function (it) {
        var k = [it.urgent ? 'urgent' : '', it.done ? 'done' : ''].filter(Boolean).join(' ');
        return '<li' + (k ? ' class="' + k + '"' : '') + '><span class="box"></span><span>' + h(it.html) + '</span></li>';
      }) + '</ul>';
    } else if (s.type === 'budget') {
      inner = '<table class="kv">' + map(s.rows, function (r) {
        return '<tr><th>' + h(r.label) + '</th><td>' + h(r.desc) + '</td><td class="amount">' + h(r.amount) + '</td></tr>';
      }) + (s.total ? '<tr class="total"><td colspan="2">' + h(s.total.label) + '</td><td class="amount">' + h(s.total.amount) + '</td></tr>' : '') +
        '</table>' + (s.note ? '<p style="' + esc(s.noteStyle || NOTE_STYLE) + '">' + h(s.note) + '</p>' : '');
    } else if (s.type === 'backup') {
      inner = map(s.items, function (b) {
        var body = b.paras ? b.paras.map(function (p) { return '<p>' + h(p) + '</p>'; }).join('') : h(b.html);
        return '<div class="backup"><h3><span class="flag">▶</span>' + h(b.title) + '</h3>' + body + '</div>';
      });
    } else {
      inner = h(s.html);
    }
    return '<section class="' + esc(s.sectionClass || 'info') + '"' + (s.id ? ' id="' + esc(s.id) + '"' : '') + '>' +
      '<h2>' + h(s.title) + '</h2>' + inner + '</section>';
  }

  function trip(t) {
    var c = t.cover || {};
    var st = c.stamp || {};
    var toc = (t.sections || []).filter(function (s) { return s.toc; });
    return '<article class="trip" id="' + esc(t.id) + '">' +
      '<p class="trip-chapter">' + h(t.chapter) + '</p>' +
      '<header class="cover"><p class="era">' + h(c.era) + '</p><h1>' + h(c.title) + '</h1>' +
      (c.sub ? '<p class="sub">' + h(c.sub) + '</p>' : '') +
      (c.route && c.route.length ? '<div class="route-strip" aria-label="' + esc(c.routeLabel || '行程の概要') + '">' +
        c.route.map(function (n) { return '<span class="node">' + h(n) + '</span>'; }).join('<span class="seg"></span>') + '</div>' : '') +
      (st.big ? '<div class="cover-stamp" aria-hidden="true"><span class="small">' + h(st.top) + '</span>' +
        '<span class="big">' + h(st.big) + '</span><span class="small">' + h(st.bottom) + '</span></div>' : '') +
      '</header>' +
      (t.stats && t.stats.length ? '<div class="trip-stats">' + map(t.stats, function (s) {
        var num = s.html != null ? s.html : h(s.value) + (s.unit ? '<span style="font-size:.8rem">' + h(s.unit) + '</span>' : '');
        return '<div><span class="num">' + num + '</span><span class="lbl">' + h(s.label) + '</span></div>';
      }) + '</div>' : '') +
      (toc.length ? '<nav class="toc" aria-label="目次"><ol>' + map(toc, function (s) {
        var color = s.type === 'day' ? s.color : s.tocColor;
        return '<li><a href="#' + esc(s.id) + '"><span class="dot" style="background:' + esc(color || 'var(--ink)') + '"></span>' + h(s.toc) + '</a></li>';
      }) + '</ol></nav>' : '') +
      map(t.sections, function (s) { return s.type === 'day' ? day(s) : info(s); }) +
      (t.claudeNote && t.claudeNote.paras && t.claudeNote.paras.length ? '<div class="claude-note">' +
        t.claudeNote.paras.map(function (p) { return '<p>' + h(p) + '</p>'; }).join('') +
        '<span class="sign">' + h(t.claudeNote.sign) + '</span></div>' : '') +
      '<a class="back-to-top" href="#top">↑ 記録帳の表紙に戻る</a></article>';
  }

  function book(data) {
    var b = data.book || {};
    return '<header class="book" id="top"><p class="era">' + h(b.era) + '</p><h1>' + h(b.title) + '</h1>' +
      '<p class="tagline">' + h(b.tagline) + '</p></header>' +
      '<div class="shelf"><h2>' + h(b.shelfTitle) + '</h2>' +
      (b.legend ? '<p class="shelf-legend">' + h(b.legend) + '</p>' : '') +
      '<div class="year-block">' + map(data.trips, card) + '</div>' +
      '<a class="trip-card" href="index.html" style="margin-top:18px;border-style:solid;border-color:var(--ink)">' +
      '<span class="no" aria-hidden="true">表<b>紙</b></span><span class="meta"><span class="name">記録帳の表紙へ戻る</span>' +
      '<span class="detail">全年の一覧・横断台帳・宿泊予約控はこちら｜別ページで開きます</span></span><span class="go">→</span></a></div>' +
      map(data.trips, trip) +
      '<footer>' + (data.footer || []).map(function (f) { return '<span>' + h(f) + '</span>'; }).join('') + '</footer>';
  }

  global.Kirokucho = { render: book, trip: trip };

  // 年ファイルから読み込まれたときは自動で描画する
  var mount = document.querySelector('[data-kirokucho]');
  if (!mount) return;
  var url = mount.getAttribute('data-kirokucho') + '?t=' + Date.now(); // 保存直後でも最新を読む
  fetch(url, { cache: 'no-store' }).then(function (r) {
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }).then(function (data) {
    mount.innerHTML = book(data);
    // 描画前に #tripNN で開かれていた場合、:target を効かせ直す
    if (location.hash) {
      var hash = location.hash;
      history.replaceState(null, '', location.pathname + location.search);
      location.replace(hash);
    }
  }).catch(function (e) {
    mount.innerHTML = '<p style="padding:40px 0;text-align:center">記録帳データを読み込めませんでした(' + esc(e.message) + ')。再読み込みしてください。</p>';
  });
})(window);
