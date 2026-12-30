"use strict";
/* tickwork docs: search, code tabs, copy, scroll-spy, theme/version/variant. */
(function () {
  var root = document.documentElement;
  root.classList.add("js");

  function store(key, value) {
    try { if (value === undefined) return localStorage.getItem(key); localStorage.setItem(key, value); }
    catch (e) { return null; }
  }

  /* ---------- preferences ---------- */
  var variant = store("tw-variant") || "modern";
  var mode = store("tw-mode") || (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  var version = store("tw-version") || "v2";
  var lang = store("tw-lang") || "curl";
  root.dataset.variant = variant;
  root.dataset.mode = mode;
  root.dataset.version = version;

  function syncControls() {
    var v = document.getElementById("variant-select");
    var ver = document.getElementById("version-select");
    var m = document.getElementById("mode-toggle");
    if (v) v.value = root.dataset.variant;
    if (ver) ver.value = root.dataset.version;
    if (m) {
      var dark = root.dataset.mode === "dark";
      m.textContent = dark ? "Light" : "Dark";
      m.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
      m.setAttribute("aria-pressed", String(dark));
    }
    document.querySelectorAll("[data-version-label]").forEach(function (el) {
      el.textContent = root.dataset.version;
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    syncControls();
    var v = document.getElementById("variant-select");
    var ver = document.getElementById("version-select");
    var m = document.getElementById("mode-toggle");
    if (v) v.addEventListener("change", function () { root.dataset.variant = v.value; store("tw-variant", v.value); });
    if (ver) ver.addEventListener("change", function () {
      root.dataset.version = ver.value; store("tw-version", ver.value); syncControls();
    });
    if (m) m.addEventListener("click", function () {
      root.dataset.mode = root.dataset.mode === "dark" ? "light" : "dark";
      store("tw-mode", root.dataset.mode); syncControls();
    });

    /* mobile drawer */
    var burger = document.getElementById("burger");
    var scrim = document.querySelector(".scrim");
    function closeNav() { document.body.classList.remove("nav-open"); if (burger) burger.setAttribute("aria-expanded", "false"); }
    if (burger) burger.addEventListener("click", function () {
      var open = document.body.classList.toggle("nav-open");
      burger.setAttribute("aria-expanded", String(open));
    });
    if (scrim) scrim.addEventListener("click", closeNav);
    document.querySelectorAll(".sidebar a").forEach(function (a) { a.addEventListener("click", closeNav); });

    initHighlight();
    initTabs();
    initCopy();
    initAnchors();
    initScrollSpy();
    initSearch();
    initUptime();
    initRunner();
  });

  /* ---------- syntax highlighting (hand-rolled) ---------- */
  function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  var TOKEN = /(\/\/[^\n]*|#[^\n]*)|("(?:[^"\\]|\\.)*")(?=\s*:)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|\b(\d+(?:\.\d+)?)\b|\b(const|let|var|await|async|function|return|import|from|new|if|else|for|while|true|false|null|None|True|False|def|print|with|as|in|not|and|or)\b/g;
  function highlight(src) {
    var out = "", last = 0, match;
    TOKEN.lastIndex = 0;
    while ((match = TOKEN.exec(src)) !== null) {
      out += escapeHtml(src.slice(last, match.index));
      var cls = match[1] ? "tok-com" : match[2] ? "tok-key" : match[3] ? "tok-str" : match[4] ? "tok-num" : "tok-kw";
      out += '<span class="' + cls + '">' + escapeHtml(match[0]) + "</span>";
      last = match.index + match[0].length;
      if (match[0].length === 0) TOKEN.lastIndex++;
    }
    return out + escapeHtml(src.slice(last));
  }
  function initHighlight() {
    document.querySelectorAll("pre code[data-lang]").forEach(function (code) {
      code.innerHTML = highlight(code.textContent.replace(/\n$/, ""));
    });
  }

  /* ---------- code tabs ---------- */
  function setLang(next, focus) {
    lang = next; store("tw-lang", next);
    document.querySelectorAll("[data-tabs]").forEach(function (group) {
      group.querySelectorAll(".tabs button").forEach(function (btn) {
        var on = btn.dataset.lang === next;
        btn.setAttribute("aria-selected", String(on));
        btn.tabIndex = on ? 0 : -1;
        if (on && focus && group.contains(document.activeElement)) btn.focus();
      });
      group.querySelectorAll("[data-lang-panel]").forEach(function (panel) {
        panel.hidden = panel.dataset.langPanel !== next;
      });
    });
  }
  function initTabs() {
    document.querySelectorAll("[data-tabs]").forEach(function (group) {
      group.querySelectorAll(".tabs button").forEach(function (btn) {
        btn.addEventListener("click", function () { setLang(btn.dataset.lang, false); });
        btn.addEventListener("keydown", function (e) {
          var langs = ["curl", "js", "python"];
          var i = langs.indexOf(btn.dataset.lang);
          if (e.key === "ArrowRight") { e.preventDefault(); setLang(langs[(i + 1) % 3], true); }
          if (e.key === "ArrowLeft") { e.preventDefault(); setLang(langs[(i + 2) % 3], true); }
        });
      });
    });
    setLang(lang, false);
  }

  /* ---------- copy buttons ---------- */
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
  function initCopy() {
    document.querySelectorAll(".copy-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var block = btn.closest(".code");
        var visible = block.querySelector("pre:not([hidden]) code") || block.querySelector("code");
        copyText(visible.textContent.trim()).then(function () {
          btn.textContent = "Copied"; btn.classList.add("copied");
          setTimeout(function () { btn.textContent = "Copy"; btn.classList.remove("copied"); }, 1600);
        }).catch(function () {
          btn.textContent = "Failed";
          setTimeout(function () { btn.textContent = "Copy"; }, 1600);
        });
      });
    });
  }

  /* ---------- heading anchors + scroll-spy ---------- */
  function initAnchors() {
    document.querySelectorAll("main h2[id], main h3[id]").forEach(function (h) {
      var a = document.createElement("a");
      a.className = "anchor"; a.href = "#" + h.id;
      a.textContent = "#";
      a.setAttribute("aria-label", "Link to section: " + h.textContent.trim());
      h.appendChild(a);
    });
  }
  function initScrollSpy() {
    var links = Array.prototype.slice.call(document.querySelectorAll(".toc a[href^='#']"));
    if (!links.length || !("IntersectionObserver" in window)) return;
    var byId = {};
    links.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });
    var visible = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { visible[en.target.id] = en.isIntersecting; });
      var current = null;
      links.forEach(function (a) { if (!current && visible[a.getAttribute("href").slice(1)]) current = a; });
      links.forEach(function (a) { a.classList.toggle("active", a === current); });
    }, { rootMargin: "-80px 0px -65% 0px" });
    Object.keys(byId).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) io.observe(el);
    });
  }

  /* ---------- search ---------- */
  var INDEX = [
    { t: "Documentation home", s: "index.html", a: "", k: "start overview jobs queues schedule" },
    { t: "Quickstart: schedule your first job", s: "quickstart.html", a: "", k: "install api key first job five minutes" },
    { t: "Get an API key", s: "quickstart.html", a: "api-key", k: "auth token bearer secret" },
    { t: "Schedule a job", s: "quickstart.html", a: "schedule", k: "create job run_at delay payload" },
    { t: "Receive the webhook", s: "quickstart.html", a: "webhook", k: "callback signature verify delivery" },
    { t: "Retry and dead letter behaviour", s: "quickstart.html", a: "retries", k: "backoff failure dead letter max attempts" },
    { t: "API reference", s: "reference.html", a: "", k: "endpoints rest base url" },
    { t: "Authentication", s: "reference.html", a: "authentication", k: "bearer token api key header" },
    { t: "Idempotency keys", s: "reference.html", a: "idempotency", k: "duplicate safe retry key header" },
    { t: "Pagination", s: "reference.html", a: "pagination", k: "cursor limit list page" },
    { t: "Rate limits", s: "reference.html", a: "rate-limits", k: "429 quota requests per second" },
    { t: "Create a job: POST /v2/jobs", s: "reference.html", a: "create-job", k: "schedule enqueue delay cron payload" },
    { t: "Get a job: GET /v2/jobs/{id}", s: "reference.html", a: "get-job", k: "status attempts result fetch" },
    { t: "List jobs: GET /v2/jobs", s: "reference.html", a: "list-jobs", k: "filter state queue cursor" },
    { t: "Cancel a job: DELETE /v2/jobs/{id}", s: "reference.html", a: "cancel-job", k: "delete stop remove pending" },
    { t: "Create a queue: POST /v2/queues", s: "reference.html", a: "create-queue", k: "concurrency fifo ordering" },
    { t: "List queues: GET /v2/queues", s: "reference.html", a: "list-queues", k: "depth lag oldest job" },
    { t: "Register a webhook: POST /v2/webhooks", s: "reference.html", a: "create-webhook", k: "endpoint secret events signing" },
    { t: "List deliveries: GET /v2/deliveries", s: "reference.html", a: "list-deliveries", k: "webhook attempts response code" },
    { t: "Errors", s: "reference.html", a: "errors", k: "400 401 404 409 422 429 500 problem" },
    { t: "Changelog", s: "changelog.html", a: "", k: "releases versions v2 v1 breaking" },
    { t: "Status", s: "status.html", a: "", k: "uptime incidents operational outage" },
    { t: "Cron expressions", s: "reference.html", a: "create-job", k: "recurring schedule timezone dst" },
    { t: "Version 1 migration notes", s: "changelog.html", a: "v200", k: "upgrade breaking run_at schedule_at" }
  ];
  function searchIndex(query, index) {
    var q = String(query || "").trim().toLowerCase();
    if (!q) return (index || INDEX).slice(0, 8);
    var terms = q.split(/\s+/);
    return (index || INDEX).map(function (entry) {
      var title = entry.t.toLowerCase(), keys = entry.k.toLowerCase(), score = 0;
      terms.forEach(function (term) {
        if (title === term) score += 40;
        else if (title.indexOf(term) === 0) score += 24;
        else if (title.indexOf(term) > -1) score += 14;
        if (keys.indexOf(term) > -1) score += 6;
      });
      return { entry: entry, score: score };
    }).filter(function (r) { return r.score > 0; })
      .sort(function (a, b) { return b.score - a.score; })
      .slice(0, 9)
      .map(function (r) { return r.entry; });
  }
  window.TickworkSearch = { search: searchIndex, index: INDEX, highlight: highlight };

  function initSearch() {
    var dialog = document.getElementById("search-dialog");
    if (!dialog) return;
    var input = dialog.querySelector("input");
    var list = dialog.querySelector(".search-results");
    var empty = dialog.querySelector(".search-empty");
    var selected = 0, results = [];
    function render() {
      results = searchIndex(input.value);
      selected = Math.min(selected, Math.max(results.length - 1, 0));
      list.innerHTML = "";
      empty.hidden = results.length > 0;
      results.forEach(function (r, i) {
        var li = document.createElement("li");
        if (i === selected) li.className = "sel";
        var a = document.createElement("a");
        a.href = r.s + (r.a ? "#" + r.a : "");
        var t = document.createElement("span"); t.className = "t"; t.textContent = r.t;
        var s = document.createElement("span"); s.className = "s"; s.textContent = r.s + (r.a ? "#" + r.a : "");
        a.appendChild(t); a.appendChild(s); li.appendChild(a); list.appendChild(li);
      });
      input.setAttribute("aria-expanded", String(results.length > 0));
    }
    function open() {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
      input.value = ""; selected = 0; render();
      setTimeout(function () { input.focus(); }, 30);
    }
    document.querySelectorAll("[data-open-search]").forEach(function (btn) {
      btn.addEventListener("click", open);
    });
    input.addEventListener("input", function () { selected = 0; render(); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); selected = Math.min(selected + 1, results.length - 1); render(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); selected = Math.max(selected - 1, 0); render(); }
      else if (e.key === "Enter" && results[selected]) {
        var r = results[selected];
        window.location.href = r.s + (r.a ? "#" + r.a : "");
      }
    });
    dialog.addEventListener("click", function (e) {
      var rect = dialog.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialog.close();
    });
    document.addEventListener("keydown", function (e) {
      var typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); open(); }
      else if (e.key === "/" && !typing) { e.preventDefault(); open(); }
      else if (e.key === "Escape") document.body.classList.remove("nav-open");
    });
  }

  /* ---------- status uptime bars (fixed fictional dataset) ---------- */
  function initUptime() {
    document.querySelectorAll("[data-uptime]").forEach(function (el) {
      var seed = parseInt(el.dataset.uptime, 10) || 7;
      var html = "";
      for (var day = 89; day >= 0; day--) {
        var n = (seed * 31 + day * 17) % 97;
        var cls = n === 13 ? "down" : (n % 23 === 5 ? "warn" : "");
        var label = cls === "down" ? "outage" : cls === "warn" ? "degraded" : "operational";
        html += '<i class="' + cls + '" title="' + day + " days ago: " + label + '"></i>';
      }
      el.innerHTML = html;
      el.setAttribute("role", "img");
      el.setAttribute("aria-label", "90 day uptime history, mostly operational. Full incident list below.");
    });
  }

  /* ---------- mock request runner (canned response, no network) ---------- */
  function initRunner() {
    var btn = document.getElementById("run-request");
    if (!btn) return;
    var out = document.getElementById("run-output");
    var line = document.getElementById("run-status");
    btn.addEventListener("click", function () {
      btn.disabled = true; btn.textContent = "Sending";
      line.textContent = "POST https://api.tickwork.dev/v2/jobs";
      setTimeout(function () {
        var body = {
          id: "job_8f3ka92md71x",
          queue: "emails",
          state: "scheduled",
          run_at: "2027-01-05T09:00:00Z",
          attempts: 0,
          max_attempts: 5,
          created_at: "2027-01-04T22:14:03Z"
        };
        out.hidden = false;
        out.querySelector("code").innerHTML = highlight(JSON.stringify(body, null, 2));
        line.innerHTML = "<b>201 Created</b> in 84 ms (simulated, no request left this page)";
        btn.disabled = false; btn.textContent = "Send test request";
      }, 420);
    });
  }
})();
