"use strict";
/* tickwork docs v3: search, code tabs, copy, scroll-spy, theme/version,
   drawer physics, status strip, runner, keyboard layer. Zero dependencies. */
(function () {
  var root = document.documentElement;
  root.classList.add("js");
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function store(key, value) {
    try { if (value === undefined) return localStorage.getItem(key); localStorage.setItem(key, value); }
    catch (e) { return null; }
  }
  function escapeHtml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  /* ---------- preferences + chrome ---------- */
  var mode = store("tw-mode");
  if (mode !== "dark" && mode !== "light")
    mode = (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  var version = store("tw-version");
  if (version !== "v1" && version !== "v2") version = "v2";
  var lang = store("tw-lang");
  if (["curl", "js", "python"].indexOf(lang) < 0) lang = "curl";
  root.dataset.mode = mode;
  root.dataset.version = version;
  var isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || "");

  function syncControls() {
    var ver = document.getElementById("version-select");
    var m = document.getElementById("mode-toggle");
    if (ver) ver.value = root.dataset.version;
    if (m) {
      var dark = root.dataset.mode === "dark";
      var lbl = m.querySelector(".mode-lbl");
      if (lbl) lbl.textContent = dark ? "Light" : "Dark"; else m.textContent = dark ? "Light" : "Dark";
      m.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
      m.setAttribute("aria-pressed", String(dark));
    }
    if (ver) {
      var narrow = window.matchMedia("(max-width: 820px)").matches;
      Array.prototype.forEach.call(ver.options, function (o) {
        o.textContent = narrow ? o.value : (o.value === "v2" ? "v2 current" : "v1 legacy");
      });
    }
    document.querySelectorAll("[data-kbd-search]").forEach(function (el) {
      el.textContent = isMac ? "⌘K" : "Ctrl K";
    });
  }
  if (window.matchMedia) window.matchMedia("(max-width: 820px)").addEventListener("change", syncControls);

  document.addEventListener("DOMContentLoaded", function () {
    syncControls();
    var ver = document.getElementById("version-select");
    var m = document.getElementById("mode-toggle");
    if (ver) ver.addEventListener("change", function () {
      root.dataset.version = ver.value; store("tw-version", ver.value); syncControls();
    });
    if (m) m.addEventListener("click", function () {
      root.dataset.mode = root.dataset.mode === "dark" ? "light" : "dark";
      store("tw-mode", root.dataset.mode); syncControls();
    });
    initDrawer();
    initHighlight();
    initTabs();
    initCopy();
    initAnchors();
    initScrollSpy();
    initSearch();
    initUptime();
    initRunner();
    initKeyboard();
    initSteps();
    flashHashTarget();
  });

  /* ---------- drawer: drag/flick/rubber-band, trap, focus return ---------- */
  function initDrawer() {
    var burger = document.getElementById("burger");
    var sidebar = document.querySelector(".sidebar");
    var scrim = document.querySelector(".scrim");
    if (!burger || !sidebar) return;
    sidebar.setAttribute("tabindex", "-1");
    var lastFocus = null;
    function isOpen() { return document.body.classList.contains("nav-open"); }
    function open() {
      lastFocus = document.activeElement;
      document.body.classList.add("nav-open");
      burger.setAttribute("aria-expanded", "true");
      burger.setAttribute("aria-label", "Close documentation menu");
      sidebar.focus({ preventScroll: true });
    }
    function close(returnFocus) {
      if (!isOpen()) return;
      document.body.classList.remove("nav-open");
      burger.setAttribute("aria-expanded", "false");
      burger.setAttribute("aria-label", "Open documentation menu");
      sidebar.style.transform = "";
      if (returnFocus !== false) burger.focus({ preventScroll: true });
    }
    burger.addEventListener("click", function () { isOpen() ? close() : open(); });
    if (scrim) scrim.addEventListener("click", function () { close(); });
    sidebar.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { close(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (!isOpen()) return;
      if (e.key === "Escape") { e.preventDefault(); close(); }
      if (e.key === "Tab") {
        var focusables = [burger].concat(Array.prototype.slice.call(sidebar.querySelectorAll("a")));
        var i = focusables.indexOf(document.activeElement);
        e.preventDefault();
        var next = e.shiftKey
          ? focusables[(i - 1 + focusables.length) % focusables.length]
          : focusables[(i + 1) % focusables.length];
        next.focus();
      }
    });
    /* drag to close */
    var drag = null, suppressClick = false;
    sidebar.addEventListener("pointerdown", function (e) {
      if (!isOpen() || window.innerWidth > 820) return;
      drag = { x: e.clientX, y: e.clientY, dx: 0, t: performance.now(), vx: 0, active: false };
    });
    sidebar.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.active && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        drag.active = true;
        sidebar.setPointerCapture(e.pointerId);
        sidebar.style.transition = "none";
      }
      if (!drag.active) return;
      var now = performance.now();
      drag.vx = (dx - drag.dx) / Math.max(now - drag.t, 1);
      drag.dx = dx; drag.t = now;
      var shown = dx < 0 ? dx : Math.min(dx * 0.3, 28); /* rubber band past open */
      sidebar.style.transform = "translateX(" + shown + "px)";
    });
    function endDrag() {
      if (!drag) return;
      var wasActive = drag.active, dx = drag.dx, vx = drag.vx;
      drag = null;
      if (!wasActive) return;
      suppressClick = true;
      setTimeout(function () { suppressClick = false; }, 50);
      sidebar.style.transition = "";
      if (dx < -70 || vx < -0.45) close();
      else sidebar.style.transform = ""; /* spring settle via CSS transition */
    }
    sidebar.addEventListener("pointerup", endDrag);
    sidebar.addEventListener("pointercancel", endDrag);
    sidebar.addEventListener("click", function (e) {
      if (suppressClick) { e.preventDefault(); e.stopPropagation(); }
    }, true);
  }

  /* ---------- syntax highlighting: URL-aware, comment contexts, key line ---------- */
  var KEY_LINE = /"run_at"|run_at:|runAt:|"cron"|cron:|timingSafeEqual|compare_digest|Tickwork-Signature/;
  function highlight(src, langName) {
    var comment = langName === "js" ? "\\/\\/[^\\n]*"
      : (langName === "python" || langName === "bash") ? "#[^\\n]*" : null;
    var parts = [
      "(https?:\\/\\/[^\\s\"'`]+)",                                  /* 1 url */
      "(\"(?:[^\"\\\\]|\\\\.)*\")(?=\\s*:)",                        /* 2 json key */
      "(\"(?:[^\"\\\\]|\\\\.)*\"|'(?:[^'\\\\]|\\\\.)*'|`(?:[^`\\\\]|\\\\.)*`)", /* 3 string */
      comment ? "(" + comment + ")" : null,                          /* 4 comment */
      "\\b(\\d+(?:\\.\\d+)?)\\b",                                    /* 5 number */
      "\\b(const|let|var|await|async|function|return|import|from|new|if|else|for|while|true|false|null|None|True|False|def|print|with|as|in|not|and|or|export)\\b" /* 6 keyword */
    ].filter(Boolean);
    /* group indices shift when there is no comment alternative */
    var re = new RegExp(parts.join("|"), "g");
    var out = "", last = 0, match;
    while ((match = re.exec(src)) !== null) {
      out += escapeHtml(src.slice(last, match.index));
      var cls;
      if (match[1]) cls = "tok-url";
      else if (match[2]) cls = "tok-key";
      else if (match[3]) cls = "tok-str";
      else if (comment && match[4]) cls = "tok-com";
      else if (match[comment ? 5 : 4]) cls = "tok-num";
      else cls = "tok-kw";
      out += '<span class="' + cls + '">' + escapeHtml(match[0]) + "</span>";
      last = match.index + match[0].length;
      if (match[0].length === 0) re.lastIndex++;
    }
    return out + escapeHtml(src.slice(last));
  }
  function renderCode(code, src, langName) {
    var lines = src.replace(/\n$/, "").split("\n");
    var keyIdx = -1;
    for (var i = 0; i < lines.length; i++) {
      if (KEY_LINE.test(lines[i])) { keyIdx = i; break; }
    }
    code.innerHTML = lines.map(function (line, i) {
      var html = highlight(line, langName) || " ";
      return '<span class="cline' + (i === keyIdx ? " key" : "") + '">' + html + "</span>";
    }).join("");
  }
  function initHighlight() {
    document.querySelectorAll("pre code[data-lang]").forEach(function (code) {
      renderCode(code, code.textContent, code.dataset.lang);
    });
    /* horizontal-scroll edge fade */
    document.querySelectorAll(".code pre").forEach(function (pre) {
      var block = pre.closest(".code");
      function update() {
        var can = pre.scrollWidth > pre.clientWidth + 4;
        block.classList.toggle("can-scroll", can);
        block.classList.toggle("at-end", !can || pre.scrollLeft + pre.clientWidth >= pre.scrollWidth - 4);
      }
      pre.addEventListener("scroll", update, { passive: true });
      window.addEventListener("resize", update);
      update();
    });
  }

  /* ---------- code tabs: sliding indicator, panel FLIP, synced+persisted ---------- */
  function groupLang(group, next) {
    var tabs = Array.prototype.slice.call(group.querySelectorAll(".tabs button"));
    var has = tabs.some(function (b) { return b.dataset.lang === next; });
    return has ? next : tabs[0].dataset.lang;
  }
  function moveIndicator(group, animate) {
    var tabsEl = group.querySelector(".tabs");
    var ind = tabsEl.querySelector(".tab-ind");
    var sel = tabsEl.querySelector('button[aria-selected="true"]');
    if (!ind || !sel) return;
    if (!animate || reduced) ind.style.transition = "none";
    ind.style.width = sel.offsetWidth + "px";
    ind.style.transform = "translateX(" + sel.offsetLeft + "px)";
    if (!animate || reduced) requestAnimationFrame(function () { ind.style.transition = ""; });
  }
  function setLang(next, focus, animate) {
    lang = next; store("tw-lang", next);
    document.querySelectorAll("[data-tabs]").forEach(function (group) {
      var eff = groupLang(group, next);
      var oldPanel = group.querySelector("[data-lang-panel]:not([hidden])");
      var oldH = oldPanel ? oldPanel.offsetHeight : 0;
      group.querySelectorAll(".tabs button").forEach(function (btn) {
        var on = btn.dataset.lang === eff;
        btn.setAttribute("aria-selected", String(on));
        btn.tabIndex = on ? 0 : -1;
        if (on && focus && group.contains(document.activeElement)) btn.focus();
      });
      var newPanel = null;
      group.querySelectorAll("[data-lang-panel]").forEach(function (panel) {
        panel.hidden = panel.dataset.langPanel !== eff;
        if (!panel.hidden) newPanel = panel;
      });
      moveIndicator(group, animate);
      if (animate && !reduced && oldPanel && newPanel && oldPanel !== newPanel) {
        var newH = newPanel.offsetHeight;
        if (oldH && newH && oldH !== newH) {
          group.animate(
            [{ height: group.offsetHeight - newH + oldH + "px" }, { height: group.offsetHeight + "px" }],
            { duration: 200, easing: "cubic-bezier(.25,.74,.22,.99)" }
          );
        }
        newPanel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 130, easing: "ease-out" });
      }
    });
  }
  function initTabs() {
    document.querySelectorAll("[data-tabs]").forEach(function (group) {
      var tabsEl = group.querySelector(".tabs");
      var ind = document.createElement("span");
      ind.className = "tab-ind"; ind.setAttribute("aria-hidden", "true");
      tabsEl.insertBefore(ind, tabsEl.firstChild);
      tabsEl.classList.add("has-ind");
      group.querySelectorAll(".tabs button").forEach(function (btn) {
        btn.addEventListener("click", function () { setLang(btn.dataset.lang, false, true); });
        btn.addEventListener("keydown", function (e) {
          var btns = Array.prototype.slice.call(group.querySelectorAll(".tabs button"));
          var i = btns.indexOf(btn), target = null;
          if (e.key === "ArrowRight") target = btns[(i + 1) % btns.length];
          else if (e.key === "ArrowLeft") target = btns[(i - 1 + btns.length) % btns.length];
          else if (e.key === "Home") target = btns[0];
          else if (e.key === "End") target = btns[btns.length - 1];
          if (target) { e.preventDefault(); setLang(target.dataset.lang, true, true); }
        });
      });
    });
    setLang(lang, false, false);
    window.addEventListener("resize", function () {
      document.querySelectorAll("[data-tabs]").forEach(function (g) { moveIndicator(g, false); });
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () {
      document.querySelectorAll("[data-tabs]").forEach(function (g) { moveIndicator(g, false); });
    });
  }

  /* ---------- copy: check morph, live region, press + failure shake ---------- */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy") ? resolve() : reject(new Error("copy failed")); }
      catch (err) { reject(err); }
      ta.remove();
    });
  }
  var CHECK = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12.5 9.5 18 20 6.5"/></svg>';
  function initCopy() {
    var live = document.createElement("span");
    live.className = "sr-only"; live.setAttribute("aria-live", "polite");
    document.body.appendChild(live);
    document.querySelectorAll(".copy-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var block = btn.closest(".code");
        var visible = block.querySelector("pre:not([hidden]) code") || block.querySelector("code");
        copyText(visible.textContent.replace(/[ ]+\n/g, "\n").trim()).then(function () {
          btn.innerHTML = CHECK + "Copied"; btn.classList.add("copied");
          live.textContent = "Code copied to clipboard";
          setTimeout(function () { btn.textContent = "Copy"; btn.classList.remove("copied"); }, 1600);
        }).catch(function () {
          btn.textContent = "Failed";
          if (!reduced) btn.animate(
            [{ transform: "translateX(0)" }, { transform: "translateX(-2px)" }, { transform: "translateX(2px)" }, { transform: "translateX(0)" }],
            { duration: 180, easing: "ease-in-out" });
          live.textContent = "Copy failed";
          setTimeout(function () { btn.textContent = "Copy"; }, 1600);
        });
      });
    });
  }

  /* ---------- anchors: copy-link morph + arrival flash ---------- */
  function flashHeading(h) {
    if (!h || reduced) return;
    h.classList.remove("flash");
    void h.offsetWidth;
    h.classList.add("flash");
    setTimeout(function () { h.classList.remove("flash"); }, 950);
  }
  function flashHashTarget() {
    if (!location.hash) return;
    var el = null;
    try { el = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) { el = null; }
    if (el) setTimeout(function () { flashHeading(el); }, 350);
  }
  window.addEventListener("hashchange", flashHashTarget);
  function initAnchors() {
    document.querySelectorAll("main h2[id], main h3[id]").forEach(function (h) {
      var a = document.createElement("a");
      a.className = "anchor"; a.href = "#" + h.id;
      a.textContent = "#";
      a.setAttribute("aria-label", "Copy link to section: " + h.textContent.trim());
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var url = location.origin + location.pathname + "#" + h.id;
        history.replaceState(null, "", "#" + h.id);
        copyText(url).then(function () {
          a.textContent = "Copied"; a.classList.add("copied");
          setTimeout(function () { a.textContent = "#"; a.classList.remove("copied"); }, 1200);
        }).catch(function () {});
        flashHeading(h);
      });
      h.appendChild(a);
    });
  }

  /* ---------- scroll-spy: last-passed, gliding indicator ---------- */
  function initScrollSpy() {
    var toc = document.querySelector(".toc");
    if (!toc) return;
    var links = Array.prototype.slice.call(toc.querySelectorAll("a[href^='#']"));
    if (!links.length) return;
    var ul = toc.querySelector("ul");
    var ind = document.createElement("span");
    ind.className = "toc-ind"; ind.setAttribute("aria-hidden", "true");
    ul.appendChild(ind);
    ul.classList.add("has-ind");
    var targets = links.map(function (a) {
      return { a: a, el: document.getElementById(a.getAttribute("href").slice(1)) };
    }).filter(function (t) { return t.el; });
    var current = null, indY = 0, indH = 0, raf = null;
    function glide() {
      if (!current) return;
      var ty = current.a.offsetTop, th = current.a.offsetHeight;
      if (reduced) { indY = ty; indH = th; }
      else {
        indY += (ty - indY) * 0.18;
        indH += (th - indH) * 0.18;
        if (Math.abs(ty - indY) > 0.4 || Math.abs(th - indH) > 0.4) raf = requestAnimationFrame(glide);
      }
      ind.style.transform = "translateY(" + indY + "px)";
      ind.style.height = indH + "px";
      ind.style.opacity = "1";
    }
    function update() {
      var line = window.scrollY + 140;
      var found = targets[0];
      targets.forEach(function (t) {
        var top = t.el.getBoundingClientRect().top + window.scrollY;
        if (top <= line) found = t;
      });
      /* near page bottom, last section wins even if short */
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        found = targets[targets.length - 1];
      }
      if (found !== current) {
        current = found;
        links.forEach(function (a) { a.classList.toggle("active", a === current.a); });
        if (raf) cancelAnimationFrame(raf);
        glide();
      }
    }
    var ticking = false;
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; update(); }); }
    }, { passive: true });
    window.addEventListener("resize", function () { if (current) { indY = current.a.offsetTop; glide(); } });
    /* seed indicator at first item without a long glide */
    if (targets[0]) { indY = targets[0].a.offsetTop; indH = targets[0].a.offsetHeight; }
    update();
  }

  /* ---------- search: structured index, fuzzy, grouped, recents ---------- */
  /* [title, page, anchor, kind, snippet, keywords] */
  var INDEX = [
    ["Documentation home","index.html","","Start","Schedule jobs, receive signed webhooks, retry with backoff","overview jobs queues schedule"],
    ["Quickstart","quickstart.html","","Start","From API key to a delivered webhook in five minutes","install first job five minutes"],
    ["Get an API key","quickstart.html","api-key","Start","Test keys deliver to a sandbox log; live keys to your webhook","auth token bearer secret tw_test tw_live"],
    ["Install an SDK","quickstart.html","install","Start","JavaScript and Python SDKs, or plain HTTPS with curl","npm pip package"],
    ["Schedule a job","quickstart.html","schedule","Start","Create a job in a queue with run_at or cron","create run_at delay payload"],
    ["Receive the webhook","quickstart.html","webhook","Start","Verify the Tickwork-Signature header before trusting the body","callback signature verify delivery hmac"],
    ["Watch a retry happen","quickstart.html","retries","Start","Backoff, jitter, and the dead letter list","backoff failure dead letter max attempts replay"],
    ["How delivery works","index.html","how-it-works","Start","Schedule, queue, deliver, retry: the four stages","queue fifo concurrency"],
    ["Endpoints","index.html","endpoints","Start","Eight endpoints cover the whole surface","rest api list"],
    ["Guarantees","index.html","guarantees","Start","At-least-once delivery, timing, ordering, payload retention","at least once ordering encryption"],
    ["API reference","reference.html","","Reference","Base URL, JSON everywhere, ISO 8601 UTC times","endpoints rest base url"],
    ["Authentication","reference.html","authentication","Reference","Bearer key on every request; 401 when missing or revoked","bearer token api key header unauthorized"],
    ["Idempotency keys","reference.html","idempotency","Reference","Same key and body returns the original response for 24 hours","duplicate safe retry key header conflict"],
    ["Pagination","reference.html","pagination","Reference","limit plus next_cursor until it comes back null","cursor limit list page envelope"],
    ["Rate limits","reference.html","rate-limits","Reference","600 requests a minute; honour Retry-After on 429","429 quota requests per second burst"],
    ["Create a job","reference.html","create-job","Reference","POST /v2/jobs — one-off or recurring with cron","post schedule enqueue delay cron payload"],
    ["Get a job","reference.html","get-job","Reference","GET /v2/jobs/{id} — state, attempts, last error","get status attempts result fetch"],
    ["List jobs","reference.html","list-jobs","Reference","GET /v2/jobs — filter by queue or state","get filter state queue cursor"],
    ["Cancel a job","reference.html","cancel-job","Reference","DELETE /v2/jobs/{id} — 409 while running","delete stop remove pending job_running"],
    ["Create a queue","reference.html","create-queue","Reference","POST /v2/queues — concurrency and FIFO ordering","post concurrency fifo ordering paused"],
    ["List queues","reference.html","list-queues","Reference","GET /v2/queues — depth, lag, oldest waiting job","get depth lag oldest"],
    ["Register a webhook","reference.html","create-webhook","Reference","POST /v2/webhooks — signing secret shown once","post endpoint secret events signing rotate"],
    ["List deliveries","reference.html","list-deliveries","Reference","GET /v2/deliveries — one record per attempt","get webhook attempts response code duration"],
    ["Errors","reference.html","errors","Reference","One envelope: stable code, human message, request_id","400 401 404 409 422 429 500 envelope problem"],
    ["Changelog","changelog.html","","Project","Every API change, newest first; breaking only in majors","releases versions v2 v1 breaking"],
    ["Status","status.html","","Project","Component uptime for 90 days and recent incidents","uptime incidents operational outage degraded"],
    ["Components","status.html","components","Project","API, scheduler, webhook delivery, dashboard","uptime bars percent"],
    ["Recent incidents","status.html","incidents","Project","What happened, when, and for how long","outage postmortem duration"],
    ["What the numbers mean","status.html","sla","Project","How uptime is measured and the contractual target","sla target percent minutes"],
    ["Version 1 migration","changelog.html","v200","Project","schedule_at becomes run_at; retries becomes max_attempts","upgrade breaking v1 legacy rename"]
  ];
  var FIELDS = [
    ["queue","create-job","Queue name, 1 to 64 characters; created on first use"],
    ["run_at","create-job","Absolute due time in UTC, at most one year ahead"],
    ["delay_seconds","create-job","Due time as an offset from now, 0 to 31536000"],
    ["cron","create-job","Five-field cron expression, minimum interval one minute"],
    ["timezone","create-job","IANA timezone for cron; DST gaps skip, overlaps run once"],
    ["payload","create-job","JSON object delivered as the webhook body, max 256 KB"],
    ["max_attempts","create-job","Delivery attempts before the job goes dead, 1 to 25"],
    ["group_key","create-job","Ordering group inside a FIFO queue"],
    ["dedupe_key","create-job","Returns the pending job with this key instead of a duplicate"],
    ["state","list-jobs","One of scheduled, running, succeeded, failed, dead, cancelled"],
    ["created_after","list-jobs","Only jobs created after this time"],
    ["limit","list-jobs","Page size, 1 to 100, default 50"],
    ["cursor","list-jobs","Opaque pagination cursor, expires after one hour"],
    ["next_cursor","pagination","Follow until null to page through a list"],
    ["name","create-queue","Queue name, same rules as the job queue field"],
    ["concurrency","create-queue","Maximum deliveries in flight, 1 to 500, default 10"],
    ["fifo","create-queue","Order jobs by group_key; cannot change after creation"],
    ["paused","create-queue","Hold all deliveries while jobs accumulate"],
    ["url","create-webhook","HTTPS endpoint; answer within 10 seconds"],
    ["events","create-webhook","Currently only job.due"],
    ["description","create-webhook","Free text shown in the delivery log"],
    ["lag_seconds","list-queues","Age of the oldest due job; the number to alert on"],
    ["depth","list-queues","Jobs waiting in the queue"],
    ["job_id","list-deliveries","Filter deliveries to one job"],
    ["attempt","list-deliveries","Attempt number for a delivery record"],
    ["duration_ms","list-deliveries","How long your webhook took to reply"],
    ["request_id","errors","Quote it when you write in about a 500"],
    ["schedule_at","v200","v1 field name for run_at"],
    ["retries","v200","v1 field: attempts after the first"]
  ];
  FIELDS.forEach(function (f) {
    var page = f[1] === "v200" ? "changelog.html" : "reference.html";
    INDEX.push([f[0], page, f[1], "Reference", f[2], "field parameter " + f[0].replace(/_/g, " ")]);
  });
  var HEADERS = [
    ["Authorization","authentication","Bearer API key on every request"],
    ["Idempotency-Key","idempotency","Makes job and queue creation safe to retry"],
    ["Tickwork-Signature","webhook","HMAC-SHA256 of the raw body, hex encoded","quickstart.html","webhook signature verify hmac"],
    ["Tickwork-Job-Id","webhook","Job id on every delivery; use it as an idempotency key","quickstart.html"],
    ["Tickwork-Attempt","webhook","Attempt number on every delivery","quickstart.html"],
    ["RateLimit-Limit","rate-limits","Requests allowed per minute"],
    ["RateLimit-Remaining","rate-limits","Requests left in the current window"],
    ["RateLimit-Reset","rate-limits","When the rate limit window resets"],
    ["Retry-After","rate-limits","Seconds to wait after a 429"]
  ];
  HEADERS.forEach(function (h) {
    INDEX.push([h[0], h[3] || "reference.html", h[1], "Reference", h[2], "header " + h[0].replace(/-/g, " ") + (h[4] ? " " + h[4] : "")]);
  });
  var ERRORS = [
    ["400 bad_request","error-400","Body is not valid JSON, or a field has the wrong type"],
    ["401 unauthorized","error-401","Missing, malformed or revoked API key"],
    ["404 not_found","error-404","No such job, queue or webhook on this account"],
    ["409 job_running","error-409","Tried to cancel or replay a job mid-delivery"],
    ["409 idempotency_conflict","error-409-idempotency","Key reused with a different body"],
    ["413 payload_too_large","error-413","Payload over 256 KB; send a reference instead"],
    ["422 validation_failed","error-422","A field failed a rule; the envelope names the field"],
    ["429 rate_limited","error-429","Over quota; honour the Retry-After header"],
    ["500 internal","error-500","Our fault; quote the request_id"]
  ];
  ERRORS.forEach(function (e) {
    INDEX.push([e[0], "reference.html", e[1], "Reference", e[2], "error status code " + e[0]]);
  });
  var CONCEPTS = [
    ["Cron expressions","reference.html","create-job","Five fields plus an IANA timezone; DST handled","recurring schedule timezone dst monday"],
    ["Dead letter list","quickstart.html","retries","Jobs that exhausted attempts, payload intact, ready to replay","dead failed replay exhausted"],
    ["Backoff and jitter","quickstart.html","retries","30 seconds doubling, up to 20 percent jitter, capped at an hour","retry delay exponential"],
    ["FIFO ordering","reference.html","create-queue","Same group_key runs in creation order","fifo order group sequence"],
    ["Sandbox test keys","reference.html","authentication","tw_test_ keys deliver to a sandbox log, safe for CI","test sandbox ci tw_test"],
    ["Replay a dead job","changelog.html","v230","POST /v2/jobs/{id}/replay with a fresh attempt budget","replay dead reschedule"],
    ["Webhook secret rotation","reference.html","create-webhook","Register the same URL again; old secret valid 24 hours","rotate secret signing"],
    ["Payload limits","reference.html","create-job","256 KB serialized; store blobs elsewhere, send a reference","size limit 413 blob"],
    ["At-least-once delivery","index.html","guarantees","Handlers should treat the job id as an idempotency key","duplicate twice guarantee"],
    ["Queue lag alerting","reference.html","list-queues","Alert on lag, not depth","lag depth alert monitoring"],
    ["Job states","reference.html","create-job","scheduled, running, succeeded, failed, dead, cancelled","state lifecycle status"],
    ["Delivery log","reference.html","list-deliveries","Every attempt with response code and duration","log audit attempts history"]
  ];
  CONCEPTS.forEach(function (c) { INDEX.push([c[0], c[1], c[2], "Reference", c[3], c[4]]); });
  [["v2.4.0","v240","dedupe_key and queue lag"],["v2.3.0","v230","Dead letter replay, backoff cap raised"],
   ["v2.2.0","v220","FIFO queues and paused flag"],["v2.1.0","v210","Idempotency keys, RateLimit headers"],
   ["v2.0.0","v200","Breaking: renamed fields, error envelope, cron"],["v1.4.0","v140","Per-queue concurrency in v1"]
  ].forEach(function (v) {
    INDEX.push([v[0], "changelog.html", v[1], "Project", v[2], "release version changelog " + v[0]]);
  });

  function norm(s) { return String(s).toLowerCase().replace(/[_\-\s]+/g, ""); }
  function subsequence(needle, hay) {
    var i = 0;
    for (var j = 0; j < hay.length && i < needle.length; j++) {
      if (hay[j] === needle[i]) i++;
    }
    return i === needle.length;
  }
  function scoreEntry(entry, terms) {
    var title = entry[0].toLowerCase(), titleN = norm(entry[0]);
    var hay = (entry[0] + " " + entry[4] + " " + entry[5]).toLowerCase();
    var hayN = norm(hay);
    var total = 0;
    for (var k = 0; k < terms.length; k++) {
      var term = terms[k], termN = norm(term), s = 0;
      if (title === term || titleN === termN) s = 100;
      else if (title.indexOf(term) === 0 || titleN.indexOf(termN) === 0) s = 70;
      else if (new RegExp("\\b" + term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(title)) s = 55;
      else if (title.indexOf(term) > -1 || titleN.indexOf(termN) > -1) s = 45;
      else if (hay.indexOf(term) > -1) s = 25;
      else if (termN.length > 2 && subsequence(termN, titleN)) s = 18;
      if (!s) return 0;
      total += s;
    }
    return total;
  }
  function searchIndex(query) {
    var q = String(query || "").trim().toLowerCase();
    if (!q) return [];
    var terms = q.split(/\s+/);
    return INDEX.map(function (entry) { return { entry: entry, score: scoreEntry(entry, terms) }; })
      .filter(function (r) { return r.score > 0; })
      .sort(function (a, b) { return b.score - a.score; })
      .slice(0, 12);
  }
  window.TickworkSearch = { search: searchIndex, index: INDEX, highlight: highlight };

  function initSearch() {
    var dialog = document.getElementById("search-dialog");
    if (!dialog) return;
    var input = dialog.querySelector("input");
    var list = dialog.querySelector(".search-results");
    var empty = dialog.querySelector(".search-empty");
    var clearBtn = dialog.querySelector(".search-clear");
    var live = dialog.querySelector("#search-live");
    var selbar = document.createElement("span");
    selbar.className = "search-selbar"; selbar.setAttribute("aria-hidden", "true");
    list.appendChild(selbar);
    var selected = 0, flat = [], opener = null, closing = false;

    function hrefOf(entry) { return entry[1] + (entry[2] ? "#" + entry[2] : ""); }
    function recents() {
      try { return JSON.parse(store("tw-recents") || "[]"); } catch (e) { return []; }
    }
    function saveRecent(entry) {
      var href = hrefOf(entry);
      var listR = recents().filter(function (r) {
        return (typeof r === "string" ? r : r.h) !== href || (typeof r !== "string" && r.t !== entry[0]);
      });
      listR.unshift({ h: href, t: entry[0] });
      store("tw-recents", JSON.stringify(listR.slice(0, 5)));
    }
    function markTitle(title, query) {
      var terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
        .sort(function (a, b) { return b.length - a.length; });
      if (!terms.length) return escapeHtml(title);
      var lower = title.toLowerCase(), out = "", i = 0;
      while (i < title.length) {
        var hit = null;
        for (var k = 0; k < terms.length; k++) {
          if (lower.indexOf(terms[k], i) === i) { hit = terms[k]; break; }
        }
        if (hit) { out += "<mark>" + escapeHtml(title.slice(i, i + hit.length)) + "</mark>"; i += hit.length; }
        else { out += escapeHtml(title[i]); i++; }
      }
      return out;
    }
    function render() {
      var q = input.value.trim();
      clearBtn.hidden = !q;
      var oldH = list.offsetHeight;
      Array.prototype.slice.call(list.querySelectorAll("li")).forEach(function (li) { li.remove(); });
      flat = [];
      var groups = []; /* [{name, items:[{entry, term?}]}] */
      if (!q) {
        var rec = recents().map(function (r) {
          var href = typeof r === "string" ? r : r.h;
          var title = typeof r === "string" ? null : r.t;
          return INDEX.filter(function (e) {
            return hrefOf(e) === href && (!title || e[0] === title);
          })[0];
        }).filter(Boolean);
        if (rec.length) groups.push({ name: "Recent", items: rec.map(function (e) { return { entry: e }; }) });
        groups.push({ name: "Try searching", items: ["422", "run_at", "webhook signature", "cron", "dead letter"].map(function (t) {
          return { term: t };
        }) });
      } else {
        var results = searchIndex(q);
        var byKind = {};
        results.forEach(function (r) {
          (byKind[r.entry[3]] = byKind[r.entry[3]] || []).push(r);
        });
        groups = Object.keys(byKind).map(function (kind) {
          return { name: kind, best: byKind[kind][0].score, items: byKind[kind].map(function (r) { return { entry: r.entry }; }) };
        }).sort(function (a, b) { return b.best - a.best; });
      }
      var idx = 0;
      groups.forEach(function (group) {
        var head = document.createElement("li");
        head.className = "group-head"; head.setAttribute("role", "presentation");
        head.textContent = group.name;
        list.appendChild(head);
        group.items.forEach(function (item) {
          var li = document.createElement("li");
          li.id = "search-opt-" + idx;
          li.setAttribute("role", "option");
          li.dataset.index = idx;
          var a = document.createElement("a");
          a.tabIndex = -1;
          if (item.term) {
            a.href = "#";
            a.innerHTML = '<span class="t">' + escapeHtml(item.term) + '</span><span class="s">Search for ' + escapeHtml(item.term) + "</span>";
            li.dataset.term = item.term;
          } else {
            a.href = hrefOf(item.entry);
            a.innerHTML = '<span class="t">' + markTitle(item.entry[0], q) + '</span><span class="s">' + escapeHtml(item.entry[4]) + "</span>";
          }
          li.appendChild(a);
          list.appendChild(li);
          flat.push({ li: li, entry: item.entry || null, term: item.term || null });
          idx++;
        });
      });
      empty.hidden = flat.length > 0;
      selected = Math.min(selected, Math.max(flat.length - 1, 0));
      paintSelection(false);
      input.setAttribute("aria-expanded", String(flat.length > 0));
      if (live) live.textContent = q
        ? (flat.length ? flat.length + " result" + (flat.length === 1 ? "" : "s") : "No results")
        : "";
      if (!reduced && dialog.open && oldH && list.offsetHeight !== oldH) {
        list.animate([{ height: oldH + "px" }, { height: list.offsetHeight + "px" }],
          { duration: 180, easing: "cubic-bezier(.25,.74,.22,.99)" });
      }
    }
    function paintSelection(scroll) {
      flat.forEach(function (item, i) {
        item.li.classList.toggle("sel", i === selected);
        item.li.setAttribute("aria-selected", String(i === selected));
      });
      var cur = flat[selected];
      input.setAttribute("aria-activedescendant", cur ? cur.li.id : "");
      if (cur) {
        selbar.style.opacity = "1";
        selbar.style.height = cur.li.offsetHeight + "px";
        selbar.style.transform = "translateY(" + cur.li.offsetTop + "px)";
        if (scroll) cur.li.scrollIntoView({ block: "nearest" });
      } else selbar.style.opacity = "0";
    }
    function choose(item) {
      if (!item) return;
      if (item.term) {
        input.value = item.term; selected = 0; render(); input.focus();
        return;
      }
      saveRecent(item.entry);
      closeDialog();
      window.location.href = hrefOf(item.entry);
    }
    function open(fromEl) {
      opener = fromEl || document.activeElement;
      closing = false;
      if (typeof dialog.showModal === "function") { if (!dialog.open) dialog.showModal(); }
      else dialog.setAttribute("open", "");
      input.value = ""; selected = 0; render();
      setTimeout(function () { input.focus(); }, 30);
    }
    function closeDialog() {
      if (!dialog.open || closing) return;
      closing = true;
      var doneOnce = false;
      var done = function () {
        if (doneOnce) return;
        doneOnce = true;
        dialog.close();
        var target = (opener && opener !== document.body && opener.focus)
          ? opener : document.querySelector("[data-open-search]");
        if (target) target.focus({ preventScroll: true });
      };
      if (reduced) { done(); return; }
      var anim = dialog.animate(
        [{ opacity: 1, transform: "translateY(0)" }, { opacity: 0, transform: "translateY(6px)" }],
        { duration: 120, easing: "ease-in" });
      anim.onfinish = done;
      setTimeout(done, 160);
    }
    document.querySelectorAll("[data-open-search]").forEach(function (btn) {
      btn.addEventListener("click", function () { open(btn); });
    });
    var closeBtn = dialog.querySelector(".search-close");
    if (closeBtn) closeBtn.addEventListener("click", closeDialog);
    input.addEventListener("input", function () { selected = 0; render(); });
    clearBtn.addEventListener("click", function () {
      input.value = ""; selected = 0; render(); input.focus();
    });
    dialog.querySelectorAll(".try-term").forEach(function (btn) {
      btn.addEventListener("click", function () {
        input.value = btn.dataset.term; selected = 0; render(); input.focus();
      });
    });
    list.addEventListener("mousemove", function (e) {
      var li = e.target.closest("li[data-index]");
      if (li && Number(li.dataset.index) !== selected) {
        selected = Number(li.dataset.index); paintSelection(false);
      }
    });
    list.addEventListener("click", function (e) {
      var li = e.target.closest("li[data-index]");
      if (!li) return;
      e.preventDefault();
      choose(flat[Number(li.dataset.index)]);
    });
    input.addEventListener("keydown", function (e) {
      if (!flat.length) return;
      if (e.key === "ArrowDown") { e.preventDefault(); selected = (selected + 1) % flat.length; paintSelection(true); }
      else if (e.key === "ArrowUp") { e.preventDefault(); selected = (selected - 1 + flat.length) % flat.length; paintSelection(true); }
      else if (e.key === "Home") { e.preventDefault(); selected = 0; paintSelection(true); }
      else if (e.key === "End") { e.preventDefault(); selected = flat.length - 1; paintSelection(true); }
      else if (e.key === "Enter") { e.preventDefault(); choose(flat[selected]); }
    });
    dialog.addEventListener("cancel", function (e) { e.preventDefault(); closeDialog(); });
    dialog.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.preventDefault(); closeDialog(); } });
    dialog.addEventListener("click", function (e) {
      var rect = dialog.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) closeDialog();
    });
    window.TickworkSearch.open = open;
    window.TickworkSearch.close = closeDialog;
    window.TickworkSearch.isOpen = function () { return dialog.open; };
  }

  /* ---------- status strip: one dataset, computed %, tooltip, keyboard ---------- */
  var UPTIME = {
    api:       { down: [18], warn: [44, 9] },
    scheduler: { down: [74], warn: [30] },
    webhook:   { down: [51], warn: [23, 2, 1, 0] },
    dashboard: { down: [], warn: [32, 15] }
  };
  var UPTIME_END = new Date(2026, 11, 30); /* 30 Dec 2026, matches page copy */
  function dayLabel(daysAgo, state) {
    var d = new Date(UPTIME_END.getTime() - daysAgo * 86400000);
    var months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    return d.getDate() + " " + months[d.getMonth()] + " " + d.getFullYear() + " · " + state;
  }
  function initUptime() {
    document.querySelectorAll("[data-uptime]").forEach(function (el) {
      var data = UPTIME[el.dataset.uptime] || { down: [], warn: [] };
      var days = [];
      for (var ago = 89; ago >= 0; ago--) {
        var state = data.down.indexOf(ago) > -1 ? "outage"
          : data.warn.indexOf(ago) > -1 ? "degraded" : "operational";
        days.push({ ago: ago, state: state });
      }
      var counts = { operational: 0, degraded: 0, outage: 0 };
      days.forEach(function (d) { counts[d.state]++; });
      /* degraded day counts 99% uptime, outage day 96%: percentage is
         computed from the same dataset that draws the bars. */
      var pct = (counts.operational * 100 + counts.degraded * 99 + counts.outage * 96) / 90;
      el.innerHTML = days.map(function (d, i) {
        var cls = d.state === "outage" ? "down" : d.state === "degraded" ? "warn" : "";
        return '<i class="' + cls + '" style="--i:' + i + '" data-ago="' + d.ago + '" data-state="' + d.state + '"></i>';
      }).join("");
      var section = el.closest(".component");
      var pctEl = section && section.querySelector("[data-uptime-pct]");
      if (pctEl) pctEl.textContent = pct.toFixed(2) + "% uptime";
      var summary = section && section.querySelector(".uptime-summary");
      if (summary) {
        summary.textContent = counts.operational + " operational · " + counts.degraded + " degraded" +
          (counts.outage ? " · " + counts.outage + " outage" : "") + " in the last 90 days";
      }
      el.setAttribute("tabindex", "0");
      el.setAttribute("role", "img");
      el.setAttribute("aria-label",
        (section ? section.querySelector("h3").textContent + ": " : "") +
        counts.operational + " operational, " + counts.degraded + " degraded, " + counts.outage +
        " outage days in the last 90 days. Use left and right arrow keys to inspect days.");
      var live = document.createElement("span");
      live.className = "sr-only"; live.setAttribute("aria-live", "polite");
      el.after(live);
      var tip = document.createElement("span");
      tip.className = "uptime-tip"; tip.setAttribute("aria-hidden", "true");
      section.appendChild(tip);
      var bars = Array.prototype.slice.call(el.querySelectorAll("i"));
      var focusIdx = days.length - 1, tipX = 0, tipTargetX = 0, tipRaf = null;
      function showTip(i, announce) {
        focusIdx = Math.max(0, Math.min(days.length - 1, i));
        bars.forEach(function (b, j) { b.classList.toggle("focused", j === focusIdx); });
        var d = days[focusIdx];
        tip.textContent = dayLabel(d.ago, d.state);
        tip.classList.add("show");
        var secRect = section.getBoundingClientRect();
        var barRect = bars[focusIdx].getBoundingClientRect();
        tipTargetX = barRect.left - secRect.left + barRect.width / 2;
        tip.style.top = (el.offsetTop - 34) + "px";
        if (reduced) { tipX = tipTargetX; placeTip(); }
        else if (!tipRaf) tipRaf = requestAnimationFrame(lagTip);
        if (announce) live.textContent = tip.textContent;
      }
      function placeTip() {
        var half = tip.offsetWidth / 2;
        var x = Math.max(half, Math.min(section.clientWidth - half, tipX));
        tip.style.transform = "translateX(" + (x - half) + "px)";
      }
      function lagTip() {
        tipX += (tipTargetX - tipX) * 0.22;
        placeTip();
        if (Math.abs(tipTargetX - tipX) > 0.5) tipRaf = requestAnimationFrame(lagTip);
        else tipRaf = null;
      }
      function hideTip() {
        tip.classList.remove("show");
        bars.forEach(function (b) { b.classList.remove("focused"); });
      }
      function indexFromEvent(e) {
        var rect = el.getBoundingClientRect();
        var ratio = (e.clientX - rect.left) / rect.width;
        return Math.max(0, Math.min(days.length - 1, Math.floor(ratio * days.length)));
      }
      el.addEventListener("pointermove", function (e) { showTip(indexFromEvent(e), false); });
      el.addEventListener("pointerdown", function (e) { showTip(indexFromEvent(e), true); });
      el.addEventListener("pointerleave", hideTip);
      el.addEventListener("focus", function () { showTip(focusIdx, false); });
      el.addEventListener("blur", hideTip);
      el.addEventListener("keydown", function (e) {
        if (e.key === "ArrowLeft") { e.preventDefault(); showTip(focusIdx - 1, true); }
        else if (e.key === "ArrowRight") { e.preventDefault(); showTip(focusIdx + 1, true); }
        else if (e.key === "Home") { e.preventDefault(); showTip(0, true); }
        else if (e.key === "End") { e.preventDefault(); showTip(days.length - 1, true); }
        else if (e.key === "Escape") { hideTip(); el.blur(); }
      });
      if (!reduced && "IntersectionObserver" in window) {
        el.classList.add("will-animate");
        var io = new IntersectionObserver(function (entries) {
          if (entries[0].isIntersecting) { el.classList.add("in"); io.disconnect(); }
        }, { threshold: 0.4 });
        io.observe(el);
      }
    });
  }

  /* ---------- mock runner: 201 / 422 / reset, count-up, stagger ---------- */
  function initRunner() {
    var btn = document.getElementById("run-request");
    if (!btn) return;
    var invalidBtn = document.getElementById("run-invalid");
    var resetBtn = document.getElementById("run-reset");
    var out = document.getElementById("run-output");
    var fname = document.getElementById("run-fname");
    var line = document.getElementById("run-status");
    var code = out.querySelector("code");
    var defaultLine = line.textContent;
    function run(kind) {
      btn.disabled = true; if (invalidBtn) invalidBtn.disabled = true;
      var active = kind === "invalid" ? invalidBtn : btn;
      var label = active.textContent;
      active.textContent = "Sending";
      active.classList.add("sending");
      line.textContent = "POST https://api.tickwork.dev/v2/jobs";
      setTimeout(function () {
        var body = kind === "invalid"
          ? { error: { code: "validation_failed", message: "run_at must be in the future.", field: "run_at", request_id: "req_01J9ZK4M8Q2W7X" } }
          : { id: "job_8f3ka92md71x", queue: "emails", state: "scheduled", run_at: "2027-01-05T09:00:00Z", attempts: 0, max_attempts: 5, created_at: "2027-01-04T22:14:03Z" };
        var wasHidden = out.hidden;
        out.hidden = false;
        if (fname) fname.textContent = kind === "invalid" ? "422 Unprocessable Entity" : "201 Created";
        renderCode(code, JSON.stringify(body, null, 2), "json");
        if (!reduced) {
          code.querySelectorAll(".cline").forEach(function (cl, i) {
            cl.animate([{ opacity: 0, transform: "translateY(3px)" }, { opacity: 1, transform: "none" }],
              { duration: 220, delay: i * 30, easing: "cubic-bezier(.16,1,.3,1)", fill: "backwards" });
          });
          if (wasHidden) {
            out.animate([{ height: "0px", opacity: 0 }, { height: out.offsetHeight + "px", opacity: 1 }],
              { duration: 240, easing: "cubic-bezier(.25,.74,.22,.99)" });
          }
        }
        var ms = 60 + Math.floor(Math.random() * 61);
        var status = kind === "invalid" ? "422 Unprocessable Entity" : "201 Created";
        var cls = kind === "invalid" ? ' class="err"' : "";
        var t0 = performance.now();
        (function count(now) {
          var p = reduced ? 1 : Math.min(1, (now - t0) / 300);
          var shown = Math.round(ms * (1 - Math.pow(1 - p, 3)));
          line.innerHTML = "<b" + cls + ">" + status + "</b> in " + shown + " ms (simulated, no request left this page)";
          if (p < 1) requestAnimationFrame(count);
        })(t0);
        btn.disabled = false; if (invalidBtn) invalidBtn.disabled = false;
        active.textContent = label; active.classList.remove("sending");
        if (resetBtn) resetBtn.hidden = false;
        var rect = out.getBoundingClientRect();
        if (rect.bottom > window.innerHeight || rect.top < 70) {
          out.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
        }
      }, reduced ? 60 : 420);
    }
    btn.addEventListener("click", function () { run("ok"); });
    if (invalidBtn) invalidBtn.addEventListener("click", function () { run("invalid"); });
    if (resetBtn) resetBtn.addEventListener("click", function () {
      out.hidden = true;
      line.textContent = defaultLine;
      resetBtn.hidden = true;
    });
  }

  /* ---------- keyboard layer: search, shortcuts dialog, page keys, g-chords ---------- */
  function initKeyboard() {
    var order = ["index.html", "quickstart.html", "reference.html", "changelog.html", "status.html"];
    var here = location.pathname.split("/").pop() || "index.html";
    var idx = order.indexOf(here);
    var shortcuts = null, gPending = 0;
    function openShortcuts() {
      if (!shortcuts) {
        shortcuts = document.createElement("dialog");
        shortcuts.className = "search shortcuts";
        shortcuts.setAttribute("aria-label", "Keyboard shortcuts");
        var mod = isMac ? "⌘K" : "Ctrl K";
        shortcuts.innerHTML =
          '<div class="search-box"><strong>Keyboard shortcuts</strong><button class="search-close" type="button" aria-label="Close shortcuts"><kbd>esc</kbd></button></div>' +
          '<ul class="shortcut-list">' +
          "<li><span>Search</span><span><kbd>" + mod + "</kbd> or <kbd>/</kbd></span></li>" +
          "<li><span>Previous / next page</span><span><kbd>[</kbd> <kbd>]</kbd></span></li>" +
          "<li><span>Go to Docs / Quickstart / Reference / Changelog / Status</span><span><kbd>g</kbd> then <kbd>d</kbd> <kbd>q</kbd> <kbd>r</kbd> <kbd>c</kbd> <kbd>s</kbd></span></li>" +
          "<li><span>This dialog</span><span><kbd>?</kbd></span></li>" +
          "</ul>";
        document.body.appendChild(shortcuts);
        shortcuts.querySelector(".search-close").addEventListener("click", function () { shortcuts.close(); });
        shortcuts.addEventListener("keydown", function (e) { if (e.key === "Escape") shortcuts.close(); });
        shortcuts.addEventListener("click", function (e) {
          var rect = shortcuts.getBoundingClientRect();
          if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) shortcuts.close();
        });
      }
      if (typeof shortcuts.showModal === "function") shortcuts.showModal();
      else shortcuts.setAttribute("open", "");
    }
    document.addEventListener("keydown", function (e) {
      var el = document.activeElement;
      var typing = el && (/INPUT|TEXTAREA|SELECT/.test(el.tagName) || el.isContentEditable);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (window.TickworkSearch.isOpen && window.TickworkSearch.isOpen()) window.TickworkSearch.close();
        else if (window.TickworkSearch.open) window.TickworkSearch.open(el);
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (document.querySelector("dialog[open]")) return;
      if (e.key === "/") {
        e.preventDefault();
        if (window.TickworkSearch.open) window.TickworkSearch.open(el);
      } else if (e.key === "?") {
        e.preventDefault(); openShortcuts();
      } else if (e.key === "[" && idx > 0) {
        location.href = order[idx - 1];
      } else if (e.key === "]" && idx > -1 && idx < order.length - 1) {
        location.href = order[idx + 1];
      } else if (e.key === "g") {
        gPending = Date.now();
      } else if (gPending && Date.now() - gPending < 600) {
        var dest = { d: "index.html", q: "quickstart.html", r: "reference.html", c: "changelog.html", s: "status.html" }[e.key];
        gPending = 0;
        if (dest) location.href = dest;
      }
    });
  }

  /* ---------- quickstart tick-off ---------- */
  function initSteps() {
    var steps = document.querySelector(".steps");
    if (!steps) return;
    var items = Array.prototype.slice.call(steps.querySelectorAll(":scope > li"));
    var saved = [];
    try { saved = JSON.parse(store("tw-steps") || "[]"); } catch (e) { saved = []; }
    var progress = document.createElement("p");
    progress.className = "step-progress small";
    progress.setAttribute("aria-live", "polite");
    steps.after(progress);
    function paint() {
      var done = items.filter(function (li) { return li.classList.contains("done"); }).length;
      progress.textContent = done ? done + " of " + items.length + " done" : "";
      store("tw-steps", JSON.stringify(items.map(function (li, i) {
        return li.classList.contains("done") ? i : -1;
      }).filter(function (i) { return i > -1; })));
    }
    items.forEach(function (li, i) {
      var label = document.createElement("label");
      label.className = "step-check";
      var box = document.createElement("input");
      box.type = "checkbox";
      box.checked = saved.indexOf(i) > -1;
      if (box.checked) li.classList.add("done");
      box.setAttribute("aria-label", "Mark step " + (i + 1) + " done");
      label.appendChild(box);
      label.appendChild(document.createTextNode("Done"));
      li.appendChild(label);
      box.addEventListener("change", function () {
        li.classList.toggle("done", box.checked);
        paint();
      });
    });
    paint();
  }
})();
