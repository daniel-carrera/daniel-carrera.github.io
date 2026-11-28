(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  function all(sel, el) { return Array.prototype.slice.call((el || doc).querySelectorAll(sel)); }

  var still = false;
  try { still = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var bar = doc.querySelector('.sx-bar');
  var list = doc.querySelector('.sx-list');
  var items = all('.sx-item');
  var videos = all('video');

  /* The name in the top bar appears once the large name has scrolled away (phone layout). */
  function onScroll() { bar.classList.toggle('sx-sc', window.scrollY > 70); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Clips: muted, looping, started by opening their row. */
  function play(v) {
    try { v.muted = true; var p = v.play(); if (p && p.catch) { p.catch(function () {}); } } catch (e) {}
  }
  videos.forEach(function (v) {
    v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
    var item = v.closest('.sx-item');
    var holder = v.closest('.sx-hero') || v.parentNode;
    var labels = all('.sx-pp, [data-pp]', holder).filter(function (el) {
      return el.hasAttribute('data-pp') || el.parentNode === v.parentNode;
    });
    function label() { labels.forEach(function (el) { el.textContent = v.paused ? 'Play' : 'Pause'; }); }
    v.addEventListener('play', label);
    v.addEventListener('pause', label);
    function toggle() { if (v.paused) { play(v); } else { v.pause(); } }
    v.parentNode.addEventListener('click', toggle);
    all('[data-pp]', holder).forEach(function (b) { b.addEventListener('click', toggle); });
    v._item = item;
  });
  function syncClips(openItem) {
    videos.forEach(function (v) {
      if (openItem && v._item === openItem) { if (!still) { play(v); } } else { v.pause(); }
    });
  }

  /* Rows: one open at a time, opening in place. */
  var open = null;
  var snapped = null;
  var raf = null;
  var relT = null;

  function docTop(el) { return el.getBoundingClientRect().top + window.scrollY; }
  function stopGlide() { if (raf) { cancelAnimationFrame(raf); raf = null; } }
  function release() {
    if (relT) { clearTimeout(relT); relT = null; }
    list.style.minHeight = '';
  }
  /* The furthest the page can scroll once the opening row has finished growing and the held height is let go. */
  function natMax(el) {
    var last = list.lastElementChild;
    var nat = last ? last.getBoundingClientRect().bottom - list.getBoundingClientRect().top : list.offsetHeight;
    var grow = 0;
    if (el) {
      var ex = el.querySelector('.sx-exp');
      var bd = el.querySelector('.sx-body');
      if (ex && bd) { grow = bd.offsetHeight - ex.offsetHeight; }
    }
    return Math.max(0, root.scrollHeight - list.offsetHeight + nat + grow - window.innerHeight);
  }
  function mark(item, on) {
    item.classList.toggle('sx-on', on);
    item.querySelector('.sx-row').setAttribute('aria-expanded', on ? 'true' : 'false');
  }
  function toggleRow(item) {
    var prev = open;
    var next = prev === item ? null : item;
    var h0 = item.getBoundingClientRect().top;
    stopGlide();
    if (snapped) { snapped.classList.remove('sx-snap'); snapped = null; }
    if (prev && next) { list.style.minHeight = list.offsetHeight + 'px'; }
    if (prev) {
      mark(prev, false);
      if (next) { prev.classList.add('sx-snap'); snapped = prev; }
    }
    if (next) { mark(next, true); }
    open = next;
    syncClips(next);
    doc.dispatchEvent(new CustomEvent('rowchange'));
    if (!next) { release(); return; }

    /* Hold the tapped header where it was, then glide it to just under the bar. */
    window.scrollTo(0, docTop(next) - h0);
    var goal = function () { return Math.min(docTop(next) - bar.offsetHeight - 8, natMax(next)); };
    if (relT) { clearTimeout(relT); }
    if (still) {
      relT = setTimeout(function () { window.scrollTo(0, goal()); release(); }, 60);
      return;
    }
    relT = setTimeout(release, 720);
    var t0 = performance.now();
    var last = t0;
    var step = function (now) {
      var want = goal();
      var cur = window.scrollY;
      var d = want - cur;
      if (Math.abs(d) < 1 || now - t0 > 1100) { window.scrollTo(0, want); raf = null; return; }
      var k = 1 - Math.pow(0.82, Math.max(1, now - last) / 16.667);
      last = now;
      window.scrollTo(0, cur + (d > 0 ? Math.max(1, d * k) : Math.min(-1, d * k)));
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  items.forEach(function (item) {
    item.querySelector('.sx-row').addEventListener('click', function () { toggleRow(item); });
  });
  window.addEventListener('wheel', stopGlide, { passive: true });
  window.addEventListener('touchstart', stopGlide, { passive: true });
  window.addEventListener('keydown', function (e) {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].indexOf(e.key) >= 0) { stopGlide(); }
  });

  /* Plant demo: captions from the narration, and a faster opening. */
  var CUES = [[1.31,4.55,"This is a notional demo from a real","engagement with a precast manufacturer."],[4.77,6.79,"There were humans doing","manual work everywhere,"],[6.84,10.34,"data entry, paper, processes,","and Excel calculations."],[10.45,12.18,"We went in and we automated these tasks.",""],[12.28,14.41,"Once that was done, they got something","they had never seen before,"],[14.46,17.38,"which was one consistent real-time","picture of their whole operation."],[18.0,21.1,"What you're about to see here is just the","visibility layer that sits on top of that."],[21.18,23.95,"And the key thing is that this was","all built in a few weeks,"],[24.17,25.85,"fully tailored to their business.",""],[25.9,27.97,"This is not the end product,","it's just week three."],[28.48,29.68,"Let's log in.",""],[30.73,32.8,"Here we can see","what one day looks like live."],[32.95,34.25,"We have trucks that are on the road.",""],[34.5,38.7,"There's real crews, GPS,","and we are accruing dollars into jobs."],[38.75,39.99,"And on the right, we can see that",""],[40.64,43.17,"there are a few things that need","our attention, priced in dollars,"],[43.22,45.85,"and we can take a further look","at our deliveries board."],[46.63,47.82,"Here's our deliveries.",""],[47.87,50.09,"Every load is a digital bill of lading.",""],[50.14,52.53,"There's delivery proof, signature and GPS,",""],[52.75,55.77,"and the invoice, which drafts itself","the moment a load lands."],[56.8,58.31,"Next, let's take a look at the yard.",""],[59.29,62.59,"Granular to the piece, and we can see","where they are on the map."],[64.25,65.45,"Then the schedule.",""],[66.02,67.6,"This is the load planning engine.",""],[68.05,71.38,"So this is a comparison of their","planner's hand versus the algorithm."],[71.69,74.89,"Same pieces, same install dates,","four fewer trucks used,"],[75.24,76.44,"about 10 grand saved.",""],[76.85,78.05,"That's on one project.",""],[78.28,79.74,"And these are their assumptions up top.",""],[80.51,83.06,"We can move these sliders","and it reflects on the plans."],[87.23,88.47,"Next, let's look at labor.",""],[89.78,91.73,"Every hour lands on a job","the moment it's captured"],[91.78,94.14,"and overruns are caught mid-job,","not at closeout."],[96.8,99.35,"Then let's take a look at the book,","live book."],[103.07,106.15,"Here we can see the book projected","margins on all the open jobs."],[106.87,108.48,"And in the historical view,",""],[108.74,112.18,"we can see two years of estimates","versus actual behind them."],[114.26,115.85,"Next, let's look at pricing.",""],[120.06,121.65,"Here we can see that one rate changes",""],[121.7,123.92,"and every open job re-prices","before your eyes."],[125.43,126.93,"Finally, let's take a look at Ask.",""],[127.4,129.55,"Here we can ask directed questions","and get real-time answers"],[129.6,130.8,"with our own data.",""],[130.99,133.63,"Let's ask, what did we spend","on block production in May?"],[135.04,137.41,"We can see that we spent some amount","there and a few hours."],[138.69,140.83,"So the owner just has to ask","a question here,"],[141.99,143.71,"and it's answered over their own book.",""],[143.81,147.69,"Every figure can be traced to its source,","no analyst, and no weeks of Excel."]];
  var demo = doc.querySelector('[data-demo] video');
  if (demo) {
    var capEl = doc.querySelector('[data-demo] .sx-cap');
    var capBtn = doc.querySelector('[data-capbtn]');
    var capsOn = true;
    var capIdx = -2;
    var cueAt = function (t) {
      for (var i = 0; i < CUES.length; i += 1) {
        if (t >= CUES[i][0] && t < CUES[i][1]) { return i; }
        if (t < CUES[i][0]) { return -1; }
      }
      return -1;
    };
    var showCap = function () {
      var cue = capIdx >= 0 ? CUES[capIdx] : null;
      capEl.textContent = cue ? cue[2] + (cue[3] ? ' ' + cue[3] : '') : '';
      capEl.classList.toggle('sx-cap-off', !(capsOn && cue));
    };
    var tick = function () {
      var want = demo.currentTime < 28.4 ? 2 : 1;
      if (demo.playbackRate !== want) { try { demo.playbackRate = want; } catch (e) {} }
      var i = open === demo._item ? cueAt(demo.currentTime) : -1;
      if (i !== capIdx) { capIdx = i; showCap(); }
    };
    var timer = null;
    doc.addEventListener('rowchange', function () {
      var on = open === demo._item;
      if (on && !timer) { timer = setInterval(tick, 200); }
      if (!on && timer) { clearInterval(timer); timer = null; }
      tick();
    });
    capBtn.addEventListener('click', function () {
      capsOn = !capsOn;
      capBtn.textContent = capsOn ? 'Captions on' : 'Captions off';
      capBtn.setAttribute('aria-pressed', capsOn ? 'true' : 'false');
      showCap();
    });
  }

  /* The two animations in the C++ row: a switch between them, and steps that play by themselves while in view. */
  var tabs = all('.sx-seg [role=tab]');
  function pick(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.classList.toggle('sx-act', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      doc.getElementById(t.getAttribute('aria-controls')).classList.toggle('sx-act', on);
    });
    if (focus) { tab.focus(); }
  }
  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { pick(tab, false); });
    tab.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        pick(tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length], true);
      }
    });
  });

  var CAPS = {"dec":["The lidar spins and sends its scan in slices. Each packet carries twelve returns.","A packet is 47 bytes. It starts with the header 0x54, then 0x2C, which says twelve returns follow.","The CRC-8 matches, so the packet is valid and its points go out.","Noise on the line. The decoder keeps looking for the two header bytes, 0x54 and 0x2C.","It finds the header and picks the stream up again.","A damaged packet. The CRC-8 does not match, so it is rejected and the search resumes right after that header.","Bytes arrive in pieces of any size, cut anywhere. This piece holds three packets, and each valid one is returned.","Valid packets go out as points. The rejected slice stays empty."],"grd":["The operator holds a button to drive. The page sends a drive command every 50 ms, and the guard on the rover decides what reaches the wheels.","The guard checks every 25 ms. It passes on a new command when one has arrived and repeats the last one when none has.","Each accepted command is good for 0.3 s. That is the lease, and the next command renews it.","The Wi-Fi drops. No command arrives, so nothing renews the lease and it runs down.","At 0.3 s the lease lapses. The guard ends the press, sends stops and latches.","The Wi-Fi comes back and a command from the same press arrives. That press has ended, so the guard refuses it.","Driving again takes a new press. Its first command is accepted only with the stick near centre, so the rover never resumes in mid-push.","Commands are numbered by the sender. One that arrives after a newer one is refused as out of order."]};
  all('[data-fig]').forEach(function (el) {
    var caps = CAPS[el.getAttribute('data-fig')];
    var prefix = el.getAttribute('data-prefix');
    var every = Number(el.getAttribute('data-every'));
    var capEl = el.querySelector('[data-cap]');
    var live = el.parentNode.parentNode.querySelector('.sx-live');
    var phase = 0;
    var touched = false;
    var timer = null;
    function set(n, say) {
      el.classList.remove(prefix + phase);
      phase = n;
      el.classList.add(prefix + phase);
      capEl.textContent = caps[n];
      if (say && live) { live.textContent = 'Step ' + (n + 1) + ' of ' + caps.length + '. ' + caps[n]; }
    }
    function halt() { if (timer) { clearInterval(timer); timer = null; } }
    function run() {
      if (timer || touched) { return; }
      set(0, false);
      timer = setInterval(function () { set((phase + 1) % caps.length, false); }, every);
    }
    function stepOn() { touched = true; halt(); set((phase + 1) % caps.length, true); }
    el.addEventListener('click', stepOn);
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); stepOn(); }
    });
    if (still) { touched = true; set(Number(el.getAttribute('data-last')), false); return; }
    if (typeof IntersectionObserver === 'function') {
      new IntersectionObserver(function (es) {
        if (es[es.length - 1].isIntersecting) { run(); } else { halt(); }
      }, { threshold: 0.15 }).observe(el);
    } else { run(); }
  });

  /* The animations are drawn at a fixed size and scaled to the space they get. */
  var boxes = all('.sx-figv');
  function fit(box) {
    var w = box.clientWidth;
    if (!w) { return; }
    var base = Number(box.getAttribute('data-w'));
    var cap = Number(box.getAttribute('data-max'));
    box.style.setProperty('--z', String(Math.min(cap, w / base)));
  }
  if (typeof ResizeObserver === 'function') {
    var ro = new ResizeObserver(function (es) { es.forEach(function (e) { fit(e.target); }); });
    boxes.forEach(function (b) { ro.observe(b); });
  } else {
    boxes.forEach(fit);
    window.addEventListener('resize', function () { boxes.forEach(fit); });
  }
})();
