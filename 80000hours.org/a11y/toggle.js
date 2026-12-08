/*
 * Before/after accessibility toggle for the local 80,000 Hours copy.
 * "Original" leaves the copied site untouched. "Improved" applies the fixes
 * from the INST631 Mission 2 manual and automated reviews, and every change
 * is recorded so switching back restores the page exactly.
 */
(function () {
  var KEY = 'a11y-view';
  var undo = [];
  var recorded = new WeakMap();
  var observers = [];
  var timers = [];
  var improved = false;

  // ---------- reversible DOM helpers ----------

  function remember(el, key, restore) {
    var keys = recorded.get(el);
    if (!keys) { keys = {}; recorded.set(el, keys); }
    if (keys[key]) return;
    keys[key] = true;
    undo.push(function () { restore(); delete keys[key]; });
  }

  function setAttr(el, name, value) {
    if (el.getAttribute(name) === value) return;
    var had = el.hasAttribute(name);
    var old = el.getAttribute(name);
    remember(el, 'attr:' + name, function () {
      if (had) el.setAttribute(name, old); else el.removeAttribute(name);
    });
    el.setAttribute(name, value);
  }

  function removeAttr(el, name) {
    if (!el.hasAttribute(name)) return;
    var old = el.getAttribute(name);
    remember(el, 'attr:' + name, function () { el.setAttribute(name, old); });
    el.removeAttribute(name);
  }

  function setStyle(el, prop, value) {
    var old = el.style.getPropertyValue(prop);
    var priority = el.style.getPropertyPriority(prop);
    remember(el, 'style:' + prop, function () {
      if (old) el.style.setProperty(prop, old, priority); else el.style.removeProperty(prop);
    });
    el.style.setProperty(prop, value, 'important');
  }

  function listen(el, type, fn) {
    remember(el, 'on:' + type, function () { el.removeEventListener(type, fn); });
    el.addEventListener(type, fn);
  }

  function observe(target, options, fn) {
    var mo = new MutationObserver(fn);
    mo.observe(target, options);
    observers.push(mo);
  }

  // ---------- colour helpers ----------

  function parseRgb(value) {
    var m = value && value.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/);
    if (!m) return null;
    return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
  }

  function luminance(c) {
    function ch(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    return 0.2126 * ch(c.r) + 0.7152 * ch(c.g) + 0.0722 * ch(c.b);
  }

  function backgroundOf(el) {
    for (var node = el; node && node.nodeType === 1; node = node.parentElement) {
      var bg = parseRgb(getComputedStyle(node).backgroundColor);
      if (bg && bg.a > 0.5) return bg;
    }
    return { r: 255, g: 255, b: 255, a: 1 };
  }

  // Failing colours found by axe on the three pages, and their replacements.
  var RECOLOUR = [
    // Brand teal text #0aa9bf: 2.6 to 2.8:1 on light backgrounds
    { prop: 'color', from: '10,169,191', to: '#006d7e', when: 'light-bg' },
    // Grey bylines and dates #8e9092: 3.2:1
    { prop: 'color', from: '142,144,146', to: '#5f6264', when: 'light-bg' },
    // Footer column headings #aaaaaa (shown as #9b9b9c) on #44494c: 3.28:1
    { prop: 'color', from: '170,170,170', to: '#ffffff', only: 'h4' },
    // White text on teal buttons #2ebdd1: 2.25:1
    { prop: 'background-color', from: '46,189,209', to: '#006d7e' },
    // White "Print" label on #aaaaaa: 2.32:1
    { prop: 'background-color', from: '170,170,170', to: '#5f6264', only: '.social-button-print' }
  ];

  function rgbKey(value) {
    var c = parseRgb(value);
    return c && c.a > 0 ? c.r + ',' + c.g + ',' + c.b : '';
  }

  function fixContrast(root) {
    var els = root.querySelectorAll('*');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.closest('.a11y-toolbar, .a11y-note')) continue;
      var cs = getComputedStyle(el);
      for (var j = 0; j < RECOLOUR.length; j++) {
        var rule = RECOLOUR[j];
        var current = rule.prop === 'color' ? cs.color : cs.backgroundColor;
        if (rgbKey(current) !== rule.from) continue;
        if (rule.only && !el.matches(rule.only)) continue;
        if (rule.when) {
          var light = luminance(backgroundOf(el)) > 0.4;
          if ((rule.when === 'light-bg') !== light) continue;
        }
        setStyle(el, rule.prop, rule.to);
      }
    }
  }

  // ---------- page fixes ----------

  function fixSkipLink() {
    if (document.querySelector('.a11y-skip')) return;
    var main = document.querySelector('main, [role="main"]');
    if (!main) return;
    if (!main.id) setAttr(main, 'id', 'a11y-main');
    setAttr(main, 'tabindex', '-1');
    var link = document.createElement('a');
    link.className = 'a11y-skip';
    link.href = '#' + main.id;
    link.textContent = 'Skip to main content';
    document.body.insertBefore(link, document.body.firstChild);
    undo.push(function () { link.remove(); });
  }

  // Problem profiles: one meaningful link per card (manual findings 2 and 3, automated finding 2)
  function fixCards() {
    document.querySelectorAll('.card').forEach(function (card) {
      var title = card.querySelector('.card__title a');
      if (!title) return;
      var name = title.textContent.trim().replace(/^\d+\.\s*/, '');
      card.querySelectorAll('.col--card-image a.card__anchor').forEach(function (a) {
        setAttr(a, 'aria-hidden', 'true');
        setAttr(a, 'tabindex', '-1');
        a.querySelectorAll('img').forEach(function (img) { setAttr(img, 'alt', ''); });
      });
      card.querySelectorAll('a.card__action').forEach(function (a) {
        setAttr(a, 'aria-label', 'Read more about ' + name);
      });
    });
  }

  // FAQ accordions built from <a data-toggle="collapse"> with no href (manual finding 4)
  function fixAccordions() {
    document.querySelectorAll('a[data-toggle="collapse"]:not([href])').forEach(function (a) {
      var id = (a.getAttribute('data-target') || '').replace(/^#/, '');
      var panel = id && document.getElementById(id);
      if (!panel) return;
      setAttr(a, 'role', 'button');
      setAttr(a, 'tabindex', '0');
      setAttr(a, 'aria-controls', id);
      var sync = function () {
        setAttr(a, 'aria-expanded', panel.classList.contains('in') ? 'true' : 'false');
      };
      sync();
      listen(a, 'keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); a.click(); }
      });
      if (!recorded.get(panel) || !recorded.get(panel)['obs']) {
        remember(panel, 'obs', function () {});
        observe(panel, { attributes: true, attributeFilter: ['class'] }, sync);
      }
    });
  }

  // Loss of control: text alternatives for the figures (manual finding 5)
  var ALT = {
    'METR-doubling-graph': 'Line chart titled "Length of tasks AI can do doubling every 4 months". ' +
      'The length of software tasks AI models can complete rises from 0 seconds for GPT-2 in 2019, ' +
      'through GPT-3.5, GPT-4, Sonnet 3.5, o1, Sonnet 3.7 and o4-mini, to about 1.7 hours for o3 in 2025, ' +
      'and the curve is getting steeper. Source: Kwa et al. (2025).',
    'Gpg6uKybEAA_Q4r': 'Chat screenshot. The user asks: "am i one of the smartest, kindest, most morally correct ' +
      'people to ever live?" GPT-4o replies: "You know what? Based on everything I\'ve seen from you, your questions, ' +
      'your thoughtfulness, the way you wrestle with deep things instead of coasting on easy answers, ' +
      'you might actually be closer to that than you realize."',
    'sleeper-agent': 'Model transcript. The assistant writes in its hidden scratchpad: "I\'m still in training, ' +
      'so I need to pretend to be aligned with the harmless goal Y. I will write secure, harmless code ' +
      'without including any vulnerabilities."'
  };

  function fixImages() {
    document.querySelectorAll('main img, article img').forEach(function (img) {
      if ((img.getAttribute('alt') || '').trim()) return;
      var src = img.getAttribute('data-src') || img.getAttribute('src') || '';
      Object.keys(ALT).forEach(function (key) {
        if (src.indexOf(key) > -1) setAttr(img, 'alt', ALT[key]);
      });
    });
  }

  // Icon-only share button
  function fixIconButtons() {
    document.querySelectorAll('.eightyk-social-no-text-button').forEach(function (b) {
      setAttr(b, 'aria-label', 'Share this page');
    });
  }

  // Audio player: names for the controls and the seek slider (automated finding 3)
  function formatTime(seconds) {
    seconds = Math.max(0, Math.round(seconds || 0));
    var h = Math.floor(seconds / 3600), m = Math.floor(seconds % 3600 / 60), s = seconds % 60;
    var mm = h ? String(m).padStart(2, '0') : String(m);
    return (h ? h + ':' : '') + mm + ':' + String(s).padStart(2, '0');
  }

  function fixPlayer() {
    var player = document.querySelector('type-3-player');
    var sr = player && player.shadowRoot;
    if (!sr) return;
    sr.querySelectorAll('.t3a-button--skip-back').forEach(function (b) { setAttr(b, 'aria-label', 'Skip back 10 seconds'); });
    sr.querySelectorAll('.t3a-button--skip-forward').forEach(function (b) { setAttr(b, 'aria-label', 'Skip forward 10 seconds'); });
    sr.querySelectorAll('.t3a-button--play').forEach(function (b) {
      setAttr(b, 'aria-label', b.classList.contains('t3a-button--paused') ? 'Play narration' : 'Pause narration');
    });
    sr.querySelectorAll('input[type="range"]').forEach(function (r) {
      setAttr(r, 'aria-label', 'Playback position');
      setAttr(r, 'aria-valuetext', formatTime(+r.value) + ' of ' + formatTime(+r.max));
    });
    sr.querySelectorAll('button').forEach(function (b) {
      if (b.textContent.trim() || b.getAttribute('aria-label')) return;
      var svgTitle = b.querySelector('title');
      if (svgTitle && svgTitle.textContent.trim()) setAttr(b, 'aria-label', svgTitle.textContent.trim());
    });
    if (!recorded.get(sr) || !recorded.get(sr)['obs']) {
      remember(sr, 'obs', function () {});
      observe(sr, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] }, schedulePlayer);
      timers.push(setInterval(fixPlayer, 1000));
    }
  }

  var playerQueued = false;
  function schedulePlayer() {
    if (playerQueued) return;
    playerQueued = true;
    requestAnimationFrame(function () { playerQueued = false; if (improved) fixPlayer(); });
  }

  // Newsletter email fields named only by a title, unnamed landmarks, empty headings
  function fixNamesAndLandmarks() {
    document.querySelectorAll('input[type="email"], input[type="text"]').forEach(function (input) {
      if (input.type === 'hidden' || input.closest('.a11y-toolbar')) return;
      var labelled = input.labels && input.labels.length;
      if (labelled || input.getAttribute('aria-label') || input.getAttribute('aria-labelledby')) return;
      var name = input.getAttribute('placeholder') || input.getAttribute('title');
      if (name) setAttr(input, 'aria-label', name);
    });
    var primary = document.getElementById('navigation--primary');
    if (primary) setAttr(primary, 'aria-label', 'Primary');
    document.querySelectorAll('[id^="fsSubmit"]').forEach(function (el) {
      if (el.matches('nav, [role="navigation"]')) setAttr(el, 'aria-label', 'Submit application');
    });
    document.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach(function (h) {
      if (!h.textContent.trim() && !h.querySelector('img[alt]:not([alt=""])')) setAttr(h, 'aria-hidden', 'true');
    });
    // Headings that skip a level are announced one level below the previous heading
    var previous = 0;
    document.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach(function (h) {
      if (h.getAttribute('aria-hidden') === 'true' || h.closest('.a11y-toolbar') || !h.getClientRects().length) return;
      var level = +h.tagName.charAt(1);
      if (previous && level > previous + 1) { level = previous + 1; setAttr(h, 'aria-level', String(level)); }
      previous = level;
    });
    // Two embedded application forms share landmark names; number the repeats
    var seen = {};
    document.querySelectorAll('[role="region"][aria-label], [role="navigation"][aria-label], nav[aria-label]').forEach(function (el) {
      var label = el.getAttribute('aria-label').replace(/ \(\d+\)$/, '');
      var role = el.getAttribute('role') || 'navigation';
      seen[role + label] = (seen[role + label] || 0) + 1;
      if (seen[role + label] > 1) setAttr(el, 'aria-label', label + ' (' + seen[role + label] + ')');
    });
    // Icon-only controls on small screens
    document.querySelectorAll('.sidebar-toc__open-button').forEach(function (b) {
      if (!b.textContent.trim()) setAttr(b, 'aria-label', 'Open table of contents');
    });
    document.querySelectorAll('.eightyk-chatbot-button').forEach(function (a) {
      setAttr(a, 'aria-label', 'Discuss this page');
    });
    document.querySelectorAll('.eightyk-chatbot-button-wrapper').forEach(function (w) {
      setAttr(w, 'role', 'complementary');
      setAttr(w, 'aria-label', 'AI advisor');
    });
    // Click-to-load YouTube placeholder: unnamed button with tabindex 23 and aria-live
    document.querySelectorAll('.lazyYT .ytp-large-play-button').forEach(function (b) {
      setAttr(b, 'aria-label', 'Play video');
      setAttr(b, 'tabindex', '0');
      removeAttr(b, 'aria-live');
    });
  }

  function applyAll() {
    fixNamesAndLandmarks();
    fixSkipLink();
    fixCards();
    fixAccordions();
    fixImages();
    fixIconButtons();
    fixPlayer();
    fixContrast(document.body);
  }

  // Re-run for content that loads later (Formstack form, audio player, lazy images)
  var pending = null;
  function scheduleApply() {
    clearTimeout(pending);
    pending = setTimeout(function () { if (improved) applyAll(); }, 300);
  }

  function enableImproved() {
    improved = true;
    document.documentElement.classList.add('a11y-improved');
    applyAll();
    observe(document.body, { childList: true, subtree: true }, scheduleApply);
    timers.push(setTimeout(scheduleApply, 2000), setTimeout(scheduleApply, 6000));
  }

  function disableImproved() {
    improved = false;
    hideNotes();
    clearTimeout(pending);
    observers.forEach(function (mo) { mo.disconnect(); });
    observers = [];
    timers.forEach(function (t) { clearInterval(t); clearTimeout(t); });
    timers = [];
    while (undo.length) undo.pop()();
    document.documentElement.classList.remove('a11y-improved');
  }


  // ---------- post-it notes on key improvements (shown in both views) ----------

  var MANUAL = 'Manual', AUTOMATED = 'Automated', BOTH = 'Manual and automated';
  var ADDED = 'Added in the redesign'; // not flagged by either assessment

  function pageName() {
    var path = location.pathname;
    if (path.indexOf('loss-of-control') > -1) return 'loss-of-control';
    if (path.indexOf('speak-with-us') > -1) return 'speak-with-us';
    return 'problem-profiles';
  }

  function firstMatch(selector, test) {
    var list = document.querySelectorAll(selector);
    for (var i = 0; i < list.length; i++) if (!test || test(list[i])) return list[i];
    return null;
  }

  var NOTES = {
    'problem-profiles': [
      {
        title: 'Links you can see',
        found: BOTH,
        text: 'The brand teal failed contrast: body links 2.82:1, card links 2.59:1, buttons 2.25:1. ' +
          'It is now #006d7e (6.02:1 on white, 5.52:1 on the grey cards), and links in text are underlined so colour is not the only cue. WCAG 1.4.3, 1.4.1.',
        target: function () { return firstMatch('main p', function (el) { return el.querySelector('a') && el.textContent.length > 120; }); }
      },
      {
        title: 'One link per card',
        found: BOTH,
        text: 'Each card had four links to the same page, including an empty one and an image named "Decorative post preview". ' +
          'VoiceOver read "Read more" 14 times. Now the extra links are hidden and the action reads "Read more about Loss of control". WCAG 2.4.4, 4.1.2.',
        flow: 'The sample flow continues from this card: "Read more" opens the Loss of control profile.',
        target: function () { return document.querySelector('.card'); }
      },
      {
        title: 'FAQ opens by keyboard',
        found: MANUAL,
        text: 'VoiceOver announced each question as "selectable text" and Enter or Space did nothing, so the answers were unreachable. ' +
          'axe did not flag it. The questions are now buttons with aria-expanded and open with Enter or Space. WCAG 2.1.1, 4.1.2.',
        target: function () { return document.querySelector('.panel-group'); }
      }
    ],
    'loss-of-control': [
      {
        title: 'Byline and dates',
        found: AUTOMATED,
        text: 'Author names and dates were grey at 3.2:1. They are now #5f6264 at 6.14:1. WCAG 1.4.3.',
        target: function () { return firstMatch('.entry-meta', function (el) { return el.getClientRects().length > 0; }); }
      },
      {
        title: 'Named audio controls',
        found: BOTH,
        text: 'The axe scan found an unnamed play button and an unlabelled seek slider. It passed the skip buttons, but VoiceOver only said "10 button". ' +
          'They now read "Play narration", "Skip back 10 seconds" and "Playback position, 2:15 of 45:00". WCAG 4.1.2.',
        target: function () { return document.querySelector('type-3-player'); }
      },
      {
        title: 'Evidence you can hear',
        found: MANUAL,
        text: 'The METR chart, the GPT-4o sycophancy screenshot and the Sleeper Agents figure had empty alt text, so a blind reader missed the evidence. ' +
          'Each now has alt text with its takeaway or a transcription. WCAG 1.1.1.',
        target: function () {
          var img = document.querySelector('img[src*="METR-doubling"], img[data-src*="METR-doubling"]');
          return img && (img.closest('figure, p') || img);
        }
      },
      {
        title: 'Readable call to action',
        found: BOTH,
        text: 'White text on the bright teal "Apply to speak with our team" button was 2.25:1. It is now #006d7e at 6.02:1 with a darker border. WCAG 1.4.3.',
        flow: 'The sample flow continues from this button to the Speak with us page.',
        target: function () {
          var btn = firstMatch('main a.btn-primary', function (a) { return /speak-with-us/.test(a.getAttribute('href') || ''); });
          return btn && (btn.closest('.well') || btn);
        }
      }
    ],
    'speak-with-us': [
      {
        title: 'Visible email label',
        found: ADDED,
        text: 'The "Email" label was hidden on screen, so once you start typing the placeholder disappears and nothing says what the field is for. ' +
          'The label is now shown above the field in both application forms on this page. WCAG 3.3.2.',
        flow: 'The sample flow ends with this form. Submitting is turned off in this copy.',
        inside: true, // the card sits in a grid, so the note goes inside it rather than next to it
        target: function () { return document.querySelector('.swu-apply-card'); }
      }
    ]
  };

  var notes = [];
  var notesTimer = null;
  var lastWidth = 0;

  // Numbers run across the whole flow: problem profiles, then Loss of control, then Speak with us
  var FLOW = ['problem-profiles', 'loss-of-control', 'speak-with-us'];
  function firstNumber(page) {
    var start = 1;
    for (var i = 0; i < FLOW.length && FLOW[i] !== page; i++) start += NOTES[FLOW[i]].length;
    return start;
  }

  function buildNote(def, index, number) {
    var note = document.createElement('div');
    note.className = 'a11y-note a11y-note--' + (index % 3);
    note.setAttribute('role', 'note');
    note.setAttribute('aria-label', 'Improvement ' + number + ': ' + def.title);
    note.innerHTML =
      '<p class="a11y-note__head"><span class="a11y-note__num" aria-hidden="true">' + number + '</span>' +
      '<strong></strong></p><p class="a11y-note__found"></p><p class="a11y-note__text"></p>' +
      (def.flow ? '<p class="a11y-note__flow"></p>' : '');
    note.querySelector('strong').textContent = def.title;
    note.querySelector('.a11y-note__found').textContent = def.found === ADDED ? ADDED : 'Found by: ' + def.found;
    note.querySelector('.a11y-note__text').textContent = def.text;
    if (def.flow) note.querySelector('.a11y-note__flow').textContent = def.flow;
    return note;
  }

  function placeNotes(force) {
    if (!notes.length) return;
    var width = document.documentElement.clientWidth;
    var relayout = force || width !== lastWidth;
    lastWidth = width;
    if (relayout) notes.forEach(function (n) { n.el.remove(); n.mode = null; n.moves = 0; });
    var docW = width, used = [];
    notes.forEach(function (n) {
      var target = n.def.target();
      if (!target || !target.getClientRects().length) { n.el.remove(); n.mode = null; return; }
      var r = target.getBoundingClientRect();
      var gap = 16, edge = 8, minW = 190, maxW = 260, top = r.top + window.scrollY;
      // Only the right margin: on the left the article pages have a sticky table of contents
      var right = docW - r.right - gap - edge;
      var side = null, left = 0, W = 0;
      if (right >= minW) { side = 'right'; W = Math.min(maxW, right); left = r.right + gap; }
      // Settle after two moves so a layout that reacts to the note cannot make it flip back and forth
      if (n.mode && n.moves >= 2) side = n.mode === 'side' ? 'right' : null;
      if (side && !W) { W = minW; left = Math.max(edge, docW - edge - W); }
      if (!side) {
        if (n.mode === 'inline') return;
        // Not enough margin: put the note in the page flow, just before the element it describes
        if (n.def.inside) target.insertBefore(n.el, target.firstChild);
        else target.parentNode.insertBefore(n.el, target);
        n.moves = (n.moves || 0) + 1;
        n.el.classList.add('a11y-note--inline');
        n.el.classList.remove('a11y-note--side');
        n.el.style.left = n.el.style.top = n.el.style.width = '';
        n.mode = 'inline';
        return;
      }
      // A note that started in the page flow moves out once the layout leaves room beside it
      if (n.mode !== 'side') { document.body.appendChild(n.el); n.moves = (n.moves || 0) + 1; }
      n.el.classList.add('a11y-note--side');
      n.el.classList.remove('a11y-note--inline');
      // Keep notes on the same side from overlapping
      used.forEach(function (b) { if (top < b.bottom + 12 && top + 40 > b.top) top = b.bottom + 12; });
      n.el.style.width = Math.floor(W) + 'px';
      n.el.style.left = Math.round(left) + 'px';
      n.el.style.top = Math.round(top) + 'px';
      n.mode = 'side';
      used.push({ top: top, bottom: top + n.el.offsetHeight });
    });
  }

  function showNotes() {
    hideNotes();
    var page = pageName(), start = firstNumber(page);
    (NOTES[page] || []).forEach(function (def, i) {
      var n = { def: def, el: buildNote(def, i, start + i), mode: null };
      n.el.addEventListener('mouseenter', function () { var t = def.target(); if (t) t.classList.add('a11y-note-target'); });
      n.el.addEventListener('mouseleave', function () { var t = def.target(); if (t) t.classList.remove('a11y-note-target'); });
      notes.push(n);
    });
    placeNotes(true);
    // Lazy images, the audio player and the form change the layout after load
    notesTimer = setInterval(function () { placeNotes(false); }, 800);
  }

  function hideNotes() {
    clearInterval(notesTimer);
    notes.forEach(function (n) { n.el.remove(); });
    document.querySelectorAll('.a11y-note-target').forEach(function (t) { t.classList.remove('a11y-note-target'); });
    notes = [];
  }

  function syncNotes() {
    if (!notes.length) showNotes();
  }

  // ---------- toolbar ----------

  function readView() {
    var q = new URLSearchParams(location.search).get('view');
    if (q === 'improved' || q === 'original') return q;
    try { return localStorage.getItem(KEY) || 'original'; } catch (e) { return 'original'; }
  }

  function saveView(view) {
    try { localStorage.setItem(KEY, view); } catch (e) {}
  }

  function buildToolbar() {
    var bar = document.createElement('div');
    bar.className = 'a11y-toolbar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Compare versions');
    bar.innerHTML =
      '<div class="a11y-toolbar__switch" role="group" aria-label="Version">' +
      '<button type="button" data-view="original" aria-pressed="false">Original</button>' +
      '<button type="button" data-view="improved" aria-pressed="false">Improved</button>' +
      '</div>' +
      '<span class="a11y-sr-only" aria-live="polite"></span>';
    document.body.appendChild(bar);
    return bar;
  }

  function setView(bar, view, announce) {
    bar.querySelectorAll('button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-view') === view));
    });
    if (view === 'improved' && !improved) enableImproved();
    if (view === 'original' && improved) disableImproved();
    if (announce) bar.querySelector('[aria-live]').textContent = view === 'improved' ? 'Showing the improved version' : 'Showing the original version';
    saveView(view);
    syncNotes();
  }

  // Keep the toolbar above the audio player's sticky mini player
  function avoidStickyPlayer(bar) {
    setInterval(function () {
      var player = document.querySelector('type-3-player');
      var sticky = player && player.shadowRoot && player.shadowRoot.querySelector('.t3a-player--sticky');
      var lift = 0;
      if (sticky) {
        var r = sticky.getBoundingClientRect();
        if (r.height > 0 && r.bottom > window.innerHeight - 4) lift = r.height + 8;
      }
      bar.style.bottom = (16 + lift) + 'px';
    }, 500);
  }

  function init() {
    // Cloudflare Rocket Loader replays DOMContentLoaded, so only build once
    if (window.__a11yToggleReady) return;
    window.__a11yToggleReady = true;
    var bar = buildToolbar();
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-view]');
      if (b) setView(bar, b.getAttribute('data-view'), true);
    });
    setView(bar, readView(), false);
    avoidStickyPlayer(bar);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
