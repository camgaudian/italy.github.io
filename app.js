(function () {
  "use strict";

  // Departure: Saturday, May 29, 2027 at 8:20 PM Central (CDT, UTC-5).
  var DEPARTURE = new Date("2027-05-29T20:20:00-05:00");
  var DEPARTURE_ZONE = "America/Chicago";

  var $ = function (id) { return document.getElementById(id); };

  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage unavailable */ } },
    remove: function (k) { try { localStorage.removeItem(k); } catch (e) { /* storage unavailable */ } }
  };

  /* ---------------- Countdown ---------------- */

  var els = {
    days: $("cd-days"), hours: $("cd-hours"), mins: $("cd-mins"), secs: $("cd-secs"),
    daysLabel: $("cd-days-label"), countdown: $("countdown"), done: $("done")
  };
  var pad = function (n) { return n < 10 ? "0" + n : String(n); };
  var finished = false;
  var timer;

  function render() {
    var now = new Date();
    var ms = DEPARTURE - now;

    if (ms <= 0) {
      if (!finished) finish(true);
      return;
    }

    var s = Math.floor(ms / 1000);
    var days = Math.floor(s / 86400);
    els.days.textContent = days;
    els.daysLabel.textContent = days === 1 ? "day" : "days";
    els.hours.textContent = pad(Math.floor((s % 86400) / 3600));
    els.mins.textContent = pad(Math.floor((s % 3600) / 60));
    els.secs.textContent = pad(s % 60);
  }

  function finish(celebrate) {
    finished = true;
    clearInterval(timer);
    els.countdown.hidden = true;
    els.done.hidden = false;
    document.title = "Buon viaggio! · Andiamo in Italia";
    if (celebrate) confetti();
  }

  function showLocalTime() {
    try {
      var viewerZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      var opts = { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" };
      var central = DEPARTURE.toLocaleString("en-US", Object.assign({ timeZone: DEPARTURE_ZONE }, opts));
      var local = DEPARTURE.toLocaleString("en-US", Object.assign({ timeZone: viewerZone }, opts));
      if (central !== local) {
        var el = $("local-time");
        el.textContent = "That's " + local.replace(",", "") + " where you are.";
        el.hidden = false;
      }
    } catch (e) { /* Intl not available; skip */ }
  }

  if (DEPARTURE - new Date() <= 0) {
    finish(false);
  } else {
    render();
    timer = setInterval(render, 1000);
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && !finished) render();
    });
  }
  showLocalTime();

  /* ---------------- Confetti ---------------- */

  function confetti() {
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var canvas = $("confetti");
    var ctx = canvas.getContext("2d");
    var dpr = window.devicePixelRatio || 1;
    var w = canvas.width = innerWidth * dpr;
    var h = canvas.height = innerHeight * dpr;
    var colors = ["#008C45", "#FFFFFF", "#CD212A", "#F6D99B"];
    var bits = [];
    for (var i = 0; i < 180; i++) {
      bits.push({
        x: Math.random() * w, y: -Math.random() * h * 0.6,
        vx: (Math.random() - 0.5) * 2 * dpr, vy: (2 + Math.random() * 3) * dpr,
        r: (4 + Math.random() * 5) * dpr, a: Math.random() * Math.PI, va: (Math.random() - 0.5) * 0.2,
        c: colors[i % colors.length]
      });
    }
    var start = performance.now();
    (function frame(t) {
      ctx.clearRect(0, 0, w, h);
      bits.forEach(function (b) {
        b.x += b.vx; b.y += b.vy; b.a += b.va;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.a);
        ctx.fillStyle = b.c;
        ctx.strokeStyle = "rgba(0,0,0,.08)";
        ctx.fillRect(-b.r / 2, -b.r / 4, b.r, b.r / 2);
        ctx.strokeRect(-b.r / 2, -b.r / 4, b.r, b.r / 2);
        ctx.restore();
      });
      if (t - start < 7000) requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, w, h);
    })(start);
  }

  /* ---------------- Phrase of the day ---------------- */

  var phrases = window.PHRASES || [];
  var reduceMotion = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var dayNumber = function () {
    var d = new Date();
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  };
  var todayIndex = dayNumber() % phrases.length;
  var phraseIndex = todayIndex;
  var phraseCard = document.querySelector(".phrase");
  var body = $("phrase-body");
  var itEl = $("phrase-it");
  var countEl = $("phrase-count");

  // Render the Italian phrase as one span per word so words can light up while spoken.
  function fillPhrase(target, p) {
    var it = target.querySelector(".phrase-it");
    it.textContent = "";
    var pos = 0;
    p.it.split(" ").forEach(function (word, i) {
      if (i) it.appendChild(document.createTextNode(" "));
      var span = document.createElement("span");
      span.className = "w";
      span.textContent = word;
      span.setAttribute("data-start", pos);
      it.appendChild(span);
      pos += word.length + 1;
    });
    target.querySelector("#phrase-say, .js-say").textContent = p.say;
    target.querySelector("#phrase-en, .js-en").textContent = p.en;
    target.querySelector("#phrase-tip-text, .js-tip-text").textContent = p.tip || "";
    target.querySelector("#tip-btn, .js-tip-btn").hidden = !p.tip;
  }

  // Tip popover: tap the bulb to open; tap it again, tap elsewhere, or press Esc to close.
  var tipBtn = $("tip-btn");
  var tipEl = $("phrase-tip");
  function setTip(open) {
    tipEl.classList.toggle("open", open);
    tipBtn.setAttribute("aria-expanded", open ? "true" : "false");
    tipBtn.setAttribute("aria-label", open ? "Hide travel tip" : "Show travel tip");
  }
  tipBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    setTip(!tipEl.classList.contains("open"));
  });
  document.addEventListener("click", function (e) {
    if (tipEl.classList.contains("open") && !tipEl.contains(e.target)) setTip(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && tipEl.classList.contains("open")) { setTip(false); tipBtn.focus(); }
  });

  function showPhrase() {
    var p = phrases[phraseIndex];
    if (!p) return;
    fillPhrase(body, p);
    $("phrase-heading").textContent = phraseIndex === todayIndex ? "Phrase of the day" : "Travel phrase";
    countEl.textContent = (phraseIndex + 1) + " of " + phrases.length;
  }

  // Lock the text area to the tallest phrase at the current width.
  function lockHeight() {
    var probe = body.cloneNode(true);
    probe.removeAttribute("id");
    probe.removeAttribute("aria-live");
    probe.querySelectorAll("[id]").forEach(function (el) {
      el.className += " js-" + el.id.replace("phrase-", "");
      el.removeAttribute("id");
    });
    probe.className = "phrase-body";
    probe.style.cssText = "position:absolute;visibility:hidden;left:0;top:0;height:auto;width:" + body.clientWidth + "px";
    phraseCard.appendChild(probe);
    var max = 0;
    phrases.forEach(function (p) {
      fillPhrase(probe, p);
      max = Math.max(max, probe.offsetHeight);
    });
    probe.remove();
    body.style.height = max + "px";
  }

  var switching = false;
  function go(dir) {
    if (switching) return;
    stopSpeaking();
    setTip(false);
    phraseIndex = (phraseIndex + (dir === "next" ? 1 : -1) + phrases.length) % phrases.length;
    if (reduceMotion) { showPhrase(); return; }
    switching = true;
    body.classList.add("leave-" + dir);
    countEl.classList.add("fade");
    setTimeout(function () {
      showPhrase();
      body.classList.remove("leave-" + dir);
      body.classList.add("enter-" + dir);
      void body.offsetWidth; // apply the start position before animating in
      body.classList.remove("enter-" + dir);
      countEl.classList.remove("fade");
      setTimeout(function () { switching = false; }, 120);
    }, 170);
  }

  $("phrase-prev").addEventListener("click", function () { go("prev"); });
  $("phrase-next").addEventListener("click", function () { go("next"); });

  // Swipe left/right on the card to change phrases.
  var touchX = null, touchY = null;
  phraseCard.addEventListener("touchstart", function (e) {
    touchX = e.touches[0].clientX; touchY = e.touches[0].clientY;
  }, { passive: true });
  phraseCard.addEventListener("touchend", function (e) {
    if (touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    var dy = e.changedTouches[0].clientY - touchY;
    touchX = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? "next" : "prev");
  }, { passive: true });

  showPhrase();
  lockHeight();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(lockHeight);
  if ("ResizeObserver" in window) {
    var lastWidth = 0;
    new ResizeObserver(function () {
      if (body.clientWidth !== lastWidth) { lastWidth = body.clientWidth; lockHeight(); }
    }).observe(phraseCard);
  }

  // "Hear it": only offered when the device has an Italian voice.
  var speakBtn = $("phrase-speak");
  var speakText = speakBtn.querySelector(".speak-text");

  function setSpeaking(on) {
    speakBtn.classList.toggle("is-speaking", on);
    speakBtn.setAttribute("aria-pressed", on ? "true" : "false");
    speakText.textContent = on ? "Playing" : "Hear it";
    itEl.classList.toggle("speaking", on);
    if (!on) {
      itEl.classList.remove("no-boundary");
      itEl.querySelectorAll(".w").forEach(function (w) { w.classList.remove("said", "now"); });
    }
  }

  function stopSpeaking() {
    if ("speechSynthesis" in window && speechSynthesis.speaking) speechSynthesis.cancel();
    setSpeaking(false);
  }

  if ("speechSynthesis" in window) {
    var italianVoice = null;
    var findVoice = function () {
      var voices = speechSynthesis.getVoices();
      italianVoice = voices.filter(function (v) { return /^it([-_]|$)/i.test(v.lang); })[0] || null;
      speakBtn.hidden = !italianVoice;
    };
    findVoice();
    if (speechSynthesis.addEventListener) speechSynthesis.addEventListener("voiceschanged", findVoice);

    speakBtn.addEventListener("click", function () {
      if (speakBtn.classList.contains("is-speaking")) { stopSpeaking(); return; }
      speechSynthesis.cancel();
      var words = itEl.querySelectorAll(".w");
      var u = new SpeechSynthesisUtterance(phrases[phraseIndex].it.replace(/…/g, " "));
      u.lang = "it-IT";
      if (italianVoice) u.voice = italianVoice;
      u.rate = 0.85;
      var gotBoundary = false;
      // Not every voice reports word positions; fall back to a gentle shimmer.
      var fallback = setTimeout(function () { if (!gotBoundary) itEl.classList.add("no-boundary"); }, 700);
      u.onboundary = function (e) {
        if (e.name && e.name !== "word") return;
        gotBoundary = true;
        itEl.classList.remove("no-boundary");
        words.forEach(function (w) {
          var start = +w.getAttribute("data-start");
          var end = start + w.textContent.length;
          w.classList.toggle("now", e.charIndex >= start && e.charIndex < end);
          w.classList.toggle("said", start <= e.charIndex);
        });
      };
      u.onend = u.onerror = function () { clearTimeout(fallback); setSpeaking(false); };
      setSpeaking(true);
      speechSynthesis.speak(u);
    });
  }

  /* ---------------- Add to home screen ---------------- */

  var ICON = {
    share: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M8 10H6v11h12V10h-2"/></svg>',
    plus: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>',
    dotsV: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/></svg>',
    dotsH: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg>',
    menu: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    install: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 7v6M9 10l3 3 3-3M8 21h8"/></svg>'
  };

  var PLATFORMS = {
    "ios-safari": {
      label: "iPhone or iPad (Safari)",
      steps: [
        "Tap the <b>Share</b> button " + ICON.share + ' in the toolbar.<span class="note">On iOS 26, tap the <b>More</b> button ' + ICON.dotsH + " next to the address bar first, then tap <b>Share</b>.</span>",
        "Scroll down and tap <b>Add to Home Screen</b> " + ICON.plus + '.<span class="note">If you don\'t see it, tap <b>View More</b> or <b>Edit Actions</b> to find it.</span>',
        "Leave <b>Open as Web App</b> switched on if you see it, then tap <b>Add</b>."
      ]
    },
    "ios-other": {
      label: "iPhone or iPad (Chrome, Edge, or Firefox)",
      steps: [
        "Tap the <b>Share</b> button " + ICON.share + '.<span class="note">In Chrome and Edge it\'s in the address bar. In Firefox, open the menu ' + ICON.menu + " and tap <b>Share</b>.</span>",
        "Tap <b>Add to Home Screen</b> " + ICON.plus + ". You may need to tap <b>More</b> or scroll to find it.",
        "Tap <b>Add</b>.",
      ]
    },
    "android-chrome": {
      label: "Android (Chrome)",
      steps: [
        "Tap the menu button " + ICON.dotsV + " in the top-right corner.",
        "Tap <b>Add to home screen</b>.",
        "Choose <b>Install</b> if it's offered, then confirm with <b>Install</b> or <b>Add</b>."
      ]
    },
    "android-samsung": {
      label: "Android (Samsung Internet)",
      steps: [
        "Tap the menu button " + ICON.menu + " in the bottom toolbar.",
        "Tap <b>Add page to</b>, then <b>Home screen</b>.",
        "Tap <b>Add</b>."
      ]
    },
    "android-firefox": {
      label: "Android (Firefox)",
      steps: [
        "Tap the menu button " + ICON.dotsV + ".",
        "Tap <b>Add to Home screen</b>. It may be listed as <b>Add app to Home screen</b>.",
        "Tap <b>Add</b>."
      ]
    },
    "desktop-chrome": {
      label: "Computer (Chrome)",
      steps: [
        "Click the install icon " + ICON.install + " at the right end of the address bar.",
        "Or open the menu " + ICON.dotsV + ", then go to <b>Cast, save, and share</b> and choose <b>Install page as app</b>.",
        "Click <b>Install</b>. The countdown opens in its own window."
      ]
    },
    "desktop-edge": {
      label: "Computer (Edge)",
      steps: [
        "Click the install icon " + ICON.install + " in the address bar.",
        "Or open the menu " + ICON.dotsH + ", then go to <b>Apps</b> and choose <b>Install this site as an app</b>.",
        "Click <b>Install</b>."
      ]
    },
    "mac-safari": {
      label: "Mac (Safari)",
      steps: [
        "In the menu bar, choose <b>File</b>, then <b>Add to Dock</b>.",
        "Or click the <b>Share</b> button " + ICON.share + " and choose <b>Add to Dock</b>.",
        "Click <b>Add</b>. The countdown appears in your Dock."
      ]
    },
    "desktop-firefox": {
      label: "Computer (Firefox)",
      steps: [
        "Firefox on desktop can't install sites as apps, so bookmark this page instead.",
        "Press <b>Ctrl+D</b> (or <b>Cmd+D</b> on a Mac) to bookmark it.",
        "Or open the page in Chrome, Edge, or Safari and follow the steps for that browser."
      ]
    },
    "other": {
      label: "Another browser",
      steps: [
        "Open your browser's menu or <b>Share</b> button.",
        "Look for <b>Add to Home Screen</b>, <b>Install app</b>, or <b>Add to Dock</b>.",
        "If none of these appear, bookmark the page instead."
      ]
    }
  };

  function detectPlatform() {
    var ua = navigator.userAgent;
    var isIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    if (isIOS) return /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua) ? "ios-other" : "ios-safari";
    if (/Android/.test(ua)) {
      if (/SamsungBrowser/.test(ua)) return "android-samsung";
      if (/Firefox/.test(ua)) return "android-firefox";
      return "android-chrome";
    }
    if (/Edg\//.test(ua)) return "desktop-edge";
    if (/Firefox\//.test(ua)) return "desktop-firefox";
    if (/Chrome\/|Chromium\//.test(ua)) return "desktop-chrome";
    if (/Macintosh/.test(ua) && /Safari\//.test(ua)) return "mac-safari";
    return "other";
  }

  var isStandalone =
    (window.matchMedia && (matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: window-controls-overlay)").matches)) ||
    window.navigator.standalone === true;

  var chip = $("install-chip");
  var dialog = $("install-dialog");
  var installBtn = $("install-btn");
  var reopen = $("install-reopen");
  var select = $("install-device");
  var DISMISS_KEY = "italia.installDismissed";
  var deferredPrompt = null;

  function renderSteps(key) {
    var p = PLATFORMS[key] || PLATFORMS.other;
    $("install-steps").innerHTML = p.steps.map(function (s) { return "<li>" + s + "</li>"; }).join("");
  }

  function setChipVisible(show) {
    chip.hidden = !show;
    reopen.hidden = show;
  }

  function openDialog() {
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  }
  function closeDialog() {
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
  }

  if (!isStandalone) {
    Object.keys(PLATFORMS).forEach(function (key) {
      var opt = document.createElement("option");
      opt.value = key;
      opt.textContent = PLATFORMS[key].label;
      select.appendChild(opt);
    });
    var detected = detectPlatform();
    select.value = detected;
    renderSteps(detected);
    select.addEventListener("change", function () { renderSteps(select.value); });

    setChipVisible(store.get(DISMISS_KEY) !== "1");

    $("install-open").addEventListener("click", openDialog);
    reopen.addEventListener("click", openDialog);
    $("install-close").addEventListener("click", closeDialog);
    // Tapping the dimmed backdrop closes the sheet.
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) closeDialog();
    });
    $("install-dismiss").addEventListener("click", function () {
      store.set(DISMISS_KEY, "1");
      setChipVisible(false);
    });

    // Chromium browsers can show their own install dialog from a button.
    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault();
      deferredPrompt = e;
      installBtn.hidden = false;
    });
    installBtn.addEventListener("click", function () {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      deferredPrompt.userChoice.finally(function () {
        deferredPrompt = null;
        installBtn.hidden = true;
      });
    });
    window.addEventListener("appinstalled", function () {
      closeDialog();
      chip.hidden = true;
      reopen.hidden = true;
    });
  }

  /* ---------------- Offline support ---------------- */

  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () { /* offline support unavailable */ });
    });
  }
})();
