/* Still Water Professional Counseling: progressive enhancement only (menu, gallery lightbox, form submit). */
(function () {
  'use strict';

  /* ---------- Main menu: desktop dropdown on hover (CSS), mobile collapse below breakpoint ---------- */
  var navs = document.querySelectorAll('nav.awb-menu');
  function layout() {
    navs.forEach(function (nav) {
      var bp = parseInt(nav.getAttribute('data-breakpoint') || '800', 10);
      var mobile = window.innerWidth <= bp;
      nav.classList.toggle('collapse-enabled', mobile);
      nav.classList.toggle('awb-menu_desktop', !mobile);
      /* full-width mobile panel: stretch the menu to the viewport edges, as the original theme did */
      var ul = nav.querySelector('.awb-menu__main-ul');
      if (ul && nav.classList.contains('mobile-size-full-absolute')) {
        ul.style.left = mobile ? (-nav.getBoundingClientRect().left) + 'px' : '';
        ul.style.width = mobile ? '100vw' : '';
      }
      if (!mobile) {
        nav.classList.remove('expanded');
        document.documentElement.classList.remove('sw-menu-open');
        var t = nav.querySelector('.awb-menu__m-toggle');
        if (t) t.setAttribute('aria-expanded', 'false');
      }
    });
  }
  navs.forEach(function (nav) {
    var toggle = nav.querySelector('.awb-menu__m-toggle');
    if (toggle) toggle.addEventListener('click', function () {
      /* the full-height panel starts just below the toggle */
      document.documentElement.style.setProperty('--sw-mh', Math.round(toggle.getBoundingClientRect().bottom) + 'px');
      var open = nav.classList.toggle('expanded');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.documentElement.classList.toggle('sw-menu-open', open);
    });
    nav.querySelectorAll('.awb-menu__open-nav-submenu_mobile').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var li = btn.closest('li');
        var open = li.classList.toggle('expanded');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });
    /* phone menu: tapping a real link closes the menu (e.g. Inquire Now scrolling down the home page) */
    nav.querySelectorAll('.awb-menu__main-ul a[href]:not([href="#"])').forEach(function (a) {
      a.addEventListener('click', function () {
        if (!nav.classList.contains('expanded') || !toggle) return;
        nav.classList.remove('expanded');
        toggle.setAttribute('aria-expanded', 'false');
        document.documentElement.classList.remove('sw-menu-open');
      });
    });
    /* "Counseling Services" is a href="#" parent: on touch/mobile, tapping it opens the submenu */
    nav.querySelectorAll('.menu-item-has-children > a[href="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var btn = a.parentNode.querySelector('.awb-menu__open-nav-submenu_mobile');
        if (nav.classList.contains('collapse-enabled') && btn) btn.click();
      });
    });
  });
  layout();
  var rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(layout, 100); });

  /* ---------- Scroll-in animations (desktop only, as on the original) ---------- */
  var anim = document.querySelectorAll('.fusion-animated');
  if (anim.length && 'IntersectionObserver' in window && window.innerWidth > 1024 &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.classList.add('sw-anim');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target, d = parseFloat(el.getAttribute('data-animationduration'));
        if (d) el.style.setProperty('--sw-dur', d + 's');
        el.classList.add('sw-in');
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    anim.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Gallery lightbox ---------- */
  var links = Array.prototype.slice.call(document.querySelectorAll('a.fusion-lightbox'));
  if (links.length) {
    var box = document.createElement('div');
    box.className = 'sw-lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Image viewer');
    box.innerHTML = '<button type="button" class="sw-lb-close" aria-label="Close">&times;</button>' +
      '<button type="button" class="sw-lb-prev" aria-label="Previous image">&#8249;</button>' +
      '<img alt=""><button type="button" class="sw-lb-next" aria-label="Next image">&#8250;</button>';
    document.body.appendChild(box);
    var img = box.querySelector('img'), cur = 0, last = null;
    function show(i) {
      cur = (i + links.length) % links.length;
      var a = links[cur], t = a.querySelector('img');
      img.src = a.getAttribute('href');
      img.alt = t ? (t.getAttribute('alt') || t.getAttribute('aria-label') || '') : '';
    }
    function close() { box.classList.remove('open'); document.documentElement.style.overflow = ''; if (last) last.focus(); }
    links.forEach(function (a, i) {
      a.addEventListener('click', function (e) {
        e.preventDefault(); last = a; show(i);
        box.classList.add('open'); document.documentElement.style.overflow = 'hidden';
        box.querySelector('.sw-lb-close').focus();
      });
    });
    box.querySelector('.sw-lb-close').addEventListener('click', close);
    box.querySelector('.sw-lb-prev').addEventListener('click', function () { show(cur - 1); });
    box.querySelector('.sw-lb-next').addEventListener('click', function () { show(cur + 1); });
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    document.addEventListener('keydown', function (e) {
      if (!box.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(cur - 1);
      if (e.key === 'ArrowRight') show(cur + 1);
    });
  }

  /* ---------- Forms: post to the Cloudflare Pages Function (/api/contact), which sends via Resend ---------- */
  document.querySelectorAll('form[action="/api/contact"]').forEach(function (form) {
    var status = form.querySelector('.form-status');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = form.querySelector('[type=submit]');
      var one = form.getAttribute('data-need-one');
      if (one && !one.split(',').some(function (n) { var f = form.elements[n]; return f && f.value.trim(); })) {
        status.className = 'form-status is-error';
        status.textContent = 'Please enter a phone number or an email address so we can reach you.';
        var first = form.elements[one.split(',')[0]]; if (first) first.focus();
        return;
      }
      btn.disabled = true;
      status.className = 'form-status';
      status.textContent = 'Sending…';
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var er = new Error(j.error || 'Error'); er.status = r.status; throw er; } return j; }); })
        .then(function () {
          form.reset();
          status.className = 'form-status is-success';
          status.textContent = 'Thank you for your message. It has been sent.';
        })
        .catch(function (err) {
          status.className = 'form-status is-error';
          status.textContent = err && err.status === 422 ? err.message :
            'Sorry, your message could not be sent. Please call (989) 832-0191.';
        })
        .then(function () { btn.disabled = false; });
    });
  });

  /* ---------- Internal pages (reference layouts): counselor back link + scroll entrances ---------- */
  var refMain = document.querySelector('main.ref');
  if (refMain) {
    var back = refMain.querySelector('.sw-back');  /* counselor pages: return to the exact spot they came from */
    if (back) back.addEventListener('click', function (e) {
      try { var r = document.referrer && new URL(document.referrer); } catch (x) { r = null; }
      if (r && r.origin === location.origin && history.length > 1) { e.preventDefault(); history.back(); }
    });

    if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      var groups = [
        ['main.ref .band .eyebrow, main.ref .band h2, main.ref .band .lede, main.ref .band .link-arrow', 'sr-text'],
        ['main.ref .prose > p, main.ref .prose > h2, main.ref .prose > h3, main.ref .prose > ul, main.ref .prose > blockquote, main.ref .prose > .callout, main.ref .prose > .facts, main.ref .prose > .video', 'sr-text'],
        ['main.ref .cards > *, main.ref .svc-list > *, main.ref .team-grid > *, main.ref .values > *, main.ref .contact-grid > *, main.ref .facts > *, main.ref .gallery > *, main.ref .figure-pair > *, main.ref .aside > *', 'sr-card'],
        ['main.ref .cta-band__inner > *', 'sr-text'],
        ['main.ref .page-hero__inner > *', 'sr-text']
      ];
      var els = [];
      groups.forEach(function (g) {
        document.querySelectorAll(g[0]).forEach(function (el) {
          if (el.closest('dialog') || el.classList.contains('sr')) return;
          el.classList.add('sr', g[1]); els.push(el);
        });
      });
      els.forEach(function (el) {
        if (!el.classList.contains('sr-card') && !el.closest('.page-hero__inner') && el.tagName !== 'LI') return;
        var sibs = Array.prototype.filter.call(el.parentElement.children, function (c) { return c.classList.contains('sr'); });
        el.style.transitionDelay = Math.min(sibs.indexOf(el), 6) * 110 + 'ms';
      });
      var vh = window.innerHeight;
      var srio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('sr-in'); srio.unobserve(en.target); } });
      }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
      els.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < vh * 0.92 && r.bottom > 0) el.classList.add('sr-in', 'sr-instant'); else srio.observe(el);
      });
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        document.querySelectorAll('.sr-instant').forEach(function (el) { el.classList.remove('sr-instant'); });
      }); });
    }
  }
})();

/* ---------- Home hero: scrub the cover video (image sequence) with scroll; text keyed to video time ---------- */
(function () {
  'use strict';
  var hero = document.getElementById('sw-hero');
  if (!hero || !window.requestAnimationFrame) return;
  var stage = hero.querySelector('.sw-scrub__stage'), canvas = hero.querySelector('canvas');
  var ctx = canvas.getContext && canvas.getContext('2d');
  if (!ctx) return;
  var N = parseInt(hero.getAttribute('data-frames'), 10), DUR = parseFloat(hero.getAttribute('data-duration'));
  var END = 0.95;   /* the video finishes at 95% of the scroll; the rest holds the last frame */
  var CUT = parseFloat(hero.getAttribute('data-cut')), NCUT = Math.round(CUT * 30);  /* opening shot: every frame */
  var SLOW = 0.42;  /* the opening approach to the boat gets 42% of the scroll, so it plays slowly */
  var FADE = 0.3;   /* seconds of video over which each line fades */
  var set = window.innerWidth / window.innerHeight < 1 ? 'm' : 'd';
  var frames = new Array(N), shown = -1, want = 0, queued = false;
  var panels = [].slice.call(hero.querySelectorAll('.sw-scrub__panel, .sw-scrub__swap > [data-in], .sw-scrub__scrollwrap, .sw-scrub__btns > [data-in]')).map(function (el) {
    return { el: el, a: parseFloat(el.getAttribute('data-in')), b: parseFloat(el.getAttribute('data-out')),
             f: parseFloat(el.getAttribute('data-fade')) || FADE,
             still: el.classList.contains('sw-scrub__scrollwrap') };  /* the scroll cue fades in place */
  });
  var header = document.querySelector('.fusion-tb-header'), solid = null;
  hero.classList.add('sw-scrub--live');

  function src(i) { return '/images/hero-v2/' + set + '/' + ('00' + (i + 1)).slice(-3) + '.webp'; }
  function size() {
    var r = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(stage.clientWidth * r);
    canvas.height = Math.round(stage.clientHeight * r);
    shown = -1;
  }
  function draw(i) {
    var j, d, img = null;
    for (d = 0; d < N && !img; d++) {   /* nearest frame that has loaded */
      j = i - d; if (j >= 0 && frames[j] && frames[j].ok) { img = frames[j]; break; }
      j = i + d; if (j < N && frames[j] && frames[j].ok) img = frames[j];
    }
    if (!img) return;
    var cw = canvas.width, ch = canvas.height, s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    var w = img.naturalWidth * s, h = img.naturalHeight * s;
    ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
  }
  function update() {
    queued = false;
    var total = hero.offsetHeight - stage.offsetHeight;
    var p = total > 0 ? Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / total)) : 0;
    var q = Math.min(1, p / END);
    var t = q < SLOW ? q / SLOW * CUT : CUT + (q - SLOW) / (1 - SLOW) * (DUR - CUT);
    /* header sits over the video while it plays, then returns to its normal look */
    var s = p >= 0.999;
    if (header && s !== solid) {
      solid = s;
      header.classList.toggle('sw-solid', s);
      if (s) setTimeout(function () { document.documentElement.style.setProperty('--sw-hh', header.offsetHeight + 'px'); }, 750);
    }
    want = Math.min(N - 1, t < CUT ? Math.round(t * 30) : NCUT + Math.round((t - CUT) * 15));
    if (want !== shown) { draw(want); shown = want; }
    panels.forEach(function (o) {
      var F = o.f, op = t < o.a - F || t > o.b + F ? 0 : t < o.a ? (t - o.a + F) / F : t > o.b ? (o.b + F - t) / F : 1;
      if (o.a === 0 && t <= o.b) op = 1;
      o.el.style.opacity = op;
      o.el.style.visibility = op > 0.02 ? 'visible' : 'hidden';
      if (!o.still) o.el.style.transform = 'translateY(' + ((1 - op) * (t < o.a ? 24 : -24)).toFixed(1) + 'px)';
      o.el.classList.toggle('is-on', op > 0.5);
    });
    swapHeight(t);
    placeCue(t);
  }
  /* the opening line starts at the same height as the later headlines, instead of centring lower on its own;
     on phones the scroll cue holds one spot under both, so it stays still while the text changes (client request) */
  var cue = hero.querySelector('.sw-scrub__scrollwrap'), firstLine = hero.querySelector('.sw-scrub__panel .sw-scrub__line');
  var firstPanel = firstLine && firstLine.parentNode;
  var ctaPanel = hero.querySelector('.sw-scrub__panel--cta'), sub = hero.querySelector('.sw-scrub__sub');
  var phone = window.matchMedia('(max-width: 640px)');
  function placeCue(t) {
    if (!firstLine || !ctaPanel || !sub || !swap) return;
    if (swapItems.length && t > parseFloat(swapItems[0].getAttribute('data-out'))) return;   /* measured while the first headline is up; the cue has faded by the swap */
    firstPanel.style.justifyContent = 'flex-start';
    firstPanel.style.paddingTop = Math.round(swap.offsetTop) + 'px';
    if (!cue) return;
    if (!phone.matches) { cue.style.top = ''; return; }
    var y1 = firstPanel.offsetTop + firstLine.offsetTop + firstLine.offsetHeight + 32;
    var y2 = ctaPanel.offsetTop + sub.offsetTop + sub.offsetHeight + 32;
    cue.style.top = Math.round(Math.max(y1, y2)) + 'px';
  }
  /* the changing heading's box blends between the two headings' heights, so the text below stays centred */
  var swap = hero.querySelector('.sw-scrub__swap'), swapItems = swap ? [].slice.call(swap.children) : [];
  function swapHeight(t) {
    if (swapItems.length < 2) return;
    var A = parseFloat(swapItems[0].getAttribute('data-out')), B = parseFloat(swapItems[1].getAttribute('data-in'));
    var k = Math.min(1, Math.max(0, (t - A) / (B - A)));   /* 0 = first heading's height, 1 = second's */
    k = k * k * (3 - 2 * k);
    swap.style.height = (swapItems[0].offsetHeight * (1 - k) + swapItems[1].offsetHeight * k).toFixed(1) + 'px';
  }
  function tick() { if (!queued) { queued = true; requestAnimationFrame(update); } }

  /* load coarse-to-fine so scrubbing works early, then fill in every frame */
  var order = [], seen = {}, step, k;
  for (step = 32; step >= 1; step = step / 2) for (k = 0; k < N; k += step) if (!seen[k]) { seen[k] = 1; order.push(k); }
  if (!seen[N - 1]) order.splice(1, 0, N - 1);
  var next = 0;
  function load() {
    if (next >= order.length) return;
    var i = order[next++], img = new Image();
    img.decoding = 'async';
    img.onload = function () { img.ok = true; if (Math.abs(i - want) <= Math.abs(shown - want) || shown < 0) shown = -1; tick(); load(); };
    img.onerror = load;
    img.src = src(i);
    frames[i] = img;
  }
  size();
  for (k = 0; k < 6; k++) load();
  window.addEventListener('scroll', tick, { passive: true });
  window.addEventListener('resize', function () { size(); tick(); });
  update();

})();

/* Scroll reveal: content fades up as it enters the viewport; link-card buttons slide in from the right, one at a time (client request). */
(function () {
  var main = document.getElementById('main');
  if (!main || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var SEL = 'h1,h2,h3,h4,h5,p,figure,img,blockquote,table,form,iframe,.sw-service,.sw-person,.sw-btn,.sw-pillbtn,.sw-linkcards>li,.sw-details,.fusion-imageframe,.fusion-button,.fusion-separator,ul:not([class]),ol:not([class])';
  var picked = [];
  main.querySelectorAll(SEL).forEach(function (el) {
    if (el.closest('#sw-hero,.sw-h1bar,.fusion-tb-header,.hp-field')) return;
    for (var i = 0; i < picked.length; i++) if (picked[i].contains(el)) return;
    picked.push(el);
  });
  var vh = window.innerHeight;
  picked = picked.filter(function (el) {
    var r = el.getBoundingClientRect();
    return r.top > vh * 0.9 || r.bottom < 0; // leave what's already on screen alone
  });
  picked.forEach(function (el) {
    el.classList.add('sw-rv');
    if (el.matches('.sw-linkcards>li')) el.classList.add('sw-rv--right');
  });
  function done(el) {
    el.classList.remove('sw-rv', 'sw-rv--right', 'sw-in');
    el.style.transitionDelay = '';
  }
  function reveal(el, delay) {
    io.unobserve(el);
    el.style.transitionDelay = delay + 'ms';
    el.classList.add('sw-in');
    setTimeout(function () { done(el); }, 1700 + delay);
  }
  var io = new IntersectionObserver(function (entries) {
    var n = 0;
    entries.forEach(function (e) {
      if (!e.isIntersecting || e.target.classList.contains('sw-in')) return;
      var el = e.target;
      if (el.classList.contains('sw-rv--right')) {
        // link-card buttons: the whole group goes together on an even beat, whatever order they reach the screen
        [].forEach.call(el.parentNode.children, function (li, i) {
          if (li.classList.contains('sw-rv') && !li.classList.contains('sw-in')) reveal(li, 350 + i * 260);
        });
        return;
      }
      reveal(el, n++ * 120);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  picked.forEach(function (el) { io.observe(el); });
})();

/* Gentle scroll for in-page links (hero buttons, menu "Inquire Here", link cards): eased glide instead of a jump (client request). */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var raf = 0;
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  ['wheel', 'touchstart', 'keydown'].forEach(function (ev) { window.addEventListener(ev, stop, { passive: true }); });
  function targetY(el) {
    var pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    return Math.max(0, Math.min(max, el.getBoundingClientRect().top + window.scrollY - pad));
  }
  function glide(el) {
    stop();
    var y0 = window.scrollY, dist = Math.abs(targetY(el) - y0);
    var dur = Math.min(2400, Math.max(900, 700 + dist * 0.22)), t0 = performance.now();
    function step(now) {
      var t = Math.min(1, (now - t0) / dur);
      var e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; // ease in-out
      window.scrollTo({ top: y0 + (targetY(el) - y0) * e, behavior: 'instant' });
      raf = t < 1 ? requestAnimationFrame(step) : 0;
    }
    raf = requestAnimationFrame(step);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="#"]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var url = new URL(a.href, location.href);
    if (url.pathname !== location.pathname || url.origin !== location.origin || url.hash.length < 2) return;
    var el = document.getElementById(decodeURIComponent(url.hash.slice(1)));
    if (!el) return;
    e.preventDefault();
    history.replaceState(null, '', url.hash);
    if (reduce) window.scrollTo({ top: targetY(el), behavior: 'instant' }); else glide(el);
  });
})();

/* Desktop mega menu: open on hover with a short close delay; panel sits right under the header (client request). */
(function () {
  var li = document.querySelector('.sw-mega-li'), panel = li && li.querySelector('.sw-mega');
  var header = document.querySelector('.fusion-tb-header');
  if (!li || !panel || !header) return;
  var t = 0;
  function desktop() { var nav = li.closest('.awb-menu'); return nav && !nav.classList.contains('collapse-enabled'); }
  function place() { panel.style.setProperty('--sw-mega-top', Math.round(header.getBoundingClientRect().bottom) + 'px'); }
  function open() { if (!desktop()) return; clearTimeout(t); place(); li.classList.add('sw-open'); }
  function close() { clearTimeout(t); t = setTimeout(function () { li.classList.remove('sw-open'); }, 180); }
  li.addEventListener('mouseenter', open);
  li.addEventListener('mouseleave', close);
  li.addEventListener('focusin', place);
  window.addEventListener('scroll', function () { if (li.classList.contains('sw-open')) place(); }, { passive: true });
  window.addEventListener('resize', place);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { li.classList.remove('sw-open'); } });
  var top = li.querySelector(':scope > a');
  if (top) top.addEventListener('click', function (e) { if (desktop() && top.getAttribute('href') === '#') { e.preventDefault(); li.classList.toggle('sw-open'); place(); } });
  place();
})();

/* ---------- Footer: Good Faith Estimate pop-up (client request) ---------- */
(function () {
  var dlg = document.getElementById('sw-gfe');
  var btn = document.querySelector('.sw-gfe-btn');
  if (!dlg || !btn || typeof dlg.showModal !== 'function') return;
  btn.addEventListener('click', function () { dlg.showModal(); });
  dlg.querySelector('.sw-gfe__close').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
})();
