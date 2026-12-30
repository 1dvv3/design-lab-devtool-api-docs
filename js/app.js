"use strict";
/* tickwork reference manual — hard stuff.
   Back-of-book index search, synced code tabs, copy states, edition switch,
   mock runner, status day ticks, scroll-spy, anchors, syntax highlighting.
   Zero dependencies, no network, native scroll. DOM contract:
   design-lab/v2-plans/devtool-api-docs-CONTRACTS.md */
(function () {
  var root = document.documentElement;
  root.classList.add("js");
  /* v2 has one style; drop the v1 skin preference if a returning reader has it */
  try { localStorage.removeItem("tw-variant"); } catch (e) {}

  var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function store(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key);
      localStorage.setItem(key, value);
    } catch (e) { return null; }
  }
  function emit(name, detail) {
    document.dispatchEvent(new CustomEvent(name, { detail: detail }));
  }
  function escapeHtml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* aria-live announcer (visually hidden; inline style so it works even
     before the layout stylesheet defines .tw-visually-hidden) */
  var live = null;
  function announce(msg) {
    if (!live) {
      live = document.createElement("p");
      live.className = "tw-visually-hidden";
      live.setAttribute("aria-live", "polite");
      live.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;" +
        "clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;";
      document.body.appendChild(live);
    }
    live.textContent = "";
    setTimeout(function () { live.textContent = msg; }, 30);
  }

  /* ---------- preferences: lighting (mode) + edition ---------- */
  var mode = store("tw-mode") ||
    (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  var edition = store("tw-version") === "v1" ? "v1" : "v2";
  var lang = store("tw-lang") || "curl";
  if (["curl", "js", "python"].indexOf(lang) < 0) lang = "curl";
  root.dataset.mode = mode;

  function applyEdition(next, announceIt) {
    edition = next === "v1" ? "v1" : "v2";
    root.dataset.version = edition;
    root.dataset.edition = edition;
    store("tw-version", edition);
    document.querySelectorAll("#version-select, #edition-select, [data-edition-select]")
      .forEach(function (sel) { sel.value = edition; });
    document.querySelectorAll("[data-edition]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(btn.dataset.edition === edition));
      btn.classList.toggle("active", btn.dataset.edition === edition);
    });
    document.querySelectorAll("[data-version-label], [data-edition-label]")
      .forEach(function (el) { el.textContent = edition; });
    document.querySelectorAll(".v1only, .v2only, [data-edition-only]").forEach(function (el) {
      var only = el.dataset.editionOnly ||
        (el.classList.contains("v1only") ? "v1" : "v2");
      el.hidden = only !== edition;
    });
    document.querySelectorAll("[data-edition-warning]").forEach(function (el) {
      el.hidden = edition !== "v1";
    });
    emit("tickwork:edition", edition);
    if (announceIt) announce(edition === "v1"
      ? "Showing the v1 edition. Field names differ: schedule_at, data, retries."
      : "Showing the v2 edition.");
  }

  function applyMode(next) {
    mode = next === "dark" ? "dark" : "light";
    root.dataset.mode = mode;
    store("tw-mode", mode);
    document.querySelectorAll("#mode-toggle, [data-mode-toggle]").forEach(function (btn) {
      var dark = mode === "dark";
      btn.textContent = dark ? "Light" : "Dark";
      btn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
      btn.setAttribute("aria-pressed", String(dark));
    });
    emit("tickwork:mode", mode);
  }

  function initPreferences() {
    applyMode(mode);
    applyEdition(edition, false);
    document.querySelectorAll("#version-select, #edition-select, [data-edition-select]")
      .forEach(function (sel) {
        sel.addEventListener("change", function () { applyEdition(sel.value, true); });
      });
    document.querySelectorAll("[data-edition]").forEach(function (btn) {
      btn.addEventListener("click", function () { applyEdition(btn.dataset.edition, true); });
    });
    document.querySelectorAll("#mode-toggle, [data-mode-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyMode(root.dataset.mode === "dark" ? "light" : "dark");
      });
    });
  }

  /* ---------- contents drawer (basic; polish owns trap/animation) ---------- */
  function initDrawer() {
    var toggles = document.querySelectorAll("#burger, [data-contents-toggle]");
    var scrim = document.querySelector(".scrim");
    var lastToggle = null;
    function close(returnFocus) {
      if (!document.body.classList.contains("nav-open")) return;
      document.body.classList.remove("nav-open");
      toggles.forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
      if (returnFocus && lastToggle) lastToggle.focus();
    }
    toggles.forEach(function (btn) {
      btn.addEventListener("click", function () {
        lastToggle = btn;
        var open = document.body.classList.toggle("nav-open");
        btn.setAttribute("aria-expanded", String(open));
        if (open) {
          var first = document.querySelector("#contents a, #contents button, #contents select");
          if (first) first.focus();
        }
      });
    });
    if (scrim) scrim.addEventListener("click", function () { close(true); });
    document.querySelectorAll(".sidebar a, .contents a").forEach(function (a) {
      a.addEventListener("click", function () { close(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") close(true);
      if (e.key === "Tab" && document.body.classList.contains("nav-open")) {
        var drawer = document.getElementById("contents");
        if (!drawer) return;
        var items = drawer.querySelectorAll("a[href], button:not([disabled]), select, input, [tabindex]:not([tabindex='-1'])");
        if (!items.length) return;
        var first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        else if (!drawer.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ---------- syntax highlighting (hand-rolled, 5 token classes) ---------- */
  var TOKEN = /(\/\/[^\n]*|#[^\n]*)|("(?:[^"\\]|\\.)*")(?=\s*:)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|\b(\d+(?:\.\d+)?)\b|\b(const|let|var|await|async|function|return|import|from|new|if|else|for|while|true|false|null|None|True|False|def|print|with|as|in|not|and|or|export)\b/g;
  function highlight(src) {
    var out = "", last = 0, match;
    TOKEN.lastIndex = 0;
    while ((match = TOKEN.exec(src)) !== null) {
      out += escapeHtml(src.slice(last, match.index));
      var cls = match[1] ? "tok-com" : match[2] ? "tok-key" : match[3] ? "tok-str"
        : match[4] ? "tok-num" : "tok-kw";
      out += '<span class="' + cls + '">' + escapeHtml(match[0]) + "</span>";
      last = match.index + match[0].length;
      if (match[0].length === 0) TOKEN.lastIndex++;
    }
    return out + escapeHtml(src.slice(last));
  }
  function initHighlight() {
    document.querySelectorAll("pre code[data-lang]").forEach(function (code) {
      if (code.dataset.highlighted) return;
      code.dataset.highlighted = "1";
      code.innerHTML = highlight(code.textContent.replace(/\n$/, ""));
    });
  }

  /* ---------- code tabs: synced across the page, persisted ---------- */
  function setLang(next, focus) {
    if (["curl", "js", "python"].indexOf(next) < 0) return;
    lang = next;
    store("tw-lang", next);
    document.querySelectorAll("[data-tabs]").forEach(function (group) {
      var tabs = Array.prototype.slice.call(group.querySelectorAll(".tabs [data-lang], [role='tab'][data-lang]"));
      var panels = Array.prototype.slice.call(group.querySelectorAll("[data-lang-panel]"));
      var has = panels.some(function (p) { return p.dataset.langPanel === next; });
      if (!has) return; /* a curl-only listing keeps showing curl */
      tabs.forEach(function (btn) {
        var on = btn.dataset.lang === next;
        btn.setAttribute("aria-selected", String(on));
        btn.tabIndex = on ? 0 : -1;
        btn.classList.toggle("active", on);
        if (on && focus && group.contains(document.activeElement)) btn.focus();
      });
      panels.forEach(function (panel) {
        panel.hidden = panel.dataset.langPanel !== next;
      });
    });
    emit("tickwork:lang", next);
  }
  function initTabs() {
    document.querySelectorAll("[data-tabs]").forEach(function (group, gi) {
      var tabs = Array.prototype.slice.call(group.querySelectorAll(".tabs [data-lang], [role='tab'][data-lang]"));
      tabs.forEach(function (btn, ti) {
        if (!btn.id) btn.id = "tab-" + gi + "-" + btn.dataset.lang;
        btn.setAttribute("role", "tab");
        var panel = group.querySelector('[data-lang-panel="' + btn.dataset.lang + '"]');
        if (panel) {
          if (!panel.id) panel.id = "panel-" + gi + "-" + btn.dataset.lang;
          btn.setAttribute("aria-controls", panel.id);
          panel.setAttribute("role", "tabpanel");
          panel.setAttribute("aria-labelledby", btn.id);
        }
        btn.addEventListener("click", function () { setLang(btn.dataset.lang, false); });
        btn.addEventListener("keydown", function (e) {
          var langs = tabs.map(function (t) { return t.dataset.lang; });
          var i = langs.indexOf(btn.dataset.lang);
          if (e.key === "ArrowRight") { e.preventDefault(); setLang(langs[(i + 1) % langs.length], true); }
          else if (e.key === "ArrowLeft") { e.preventDefault(); setLang(langs[(i + langs.length - 1) % langs.length], true); }
          else if (e.key === "Home") { e.preventDefault(); setLang(langs[0], true); }
          else if (e.key === "End") { e.preventDefault(); setLang(langs[langs.length - 1], true); }
          void ti;
        });
      });
    });
    setLang(lang, false);
  }

  /* ---------- copy: width-locked Copy / Copied / Failed ---------- */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext !== false) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.cssText = "position:fixed;opacity:0;";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy") ? resolve() : reject(new Error("copy failed")); }
      catch (err) { reject(err); }
      ta.remove();
    });
  }
  function initCopy() {
    document.querySelectorAll(".copy-btn").forEach(function (btn) {
      /* width-lock: measure the widest state label once, keep that width */
      var original = btn.textContent.trim() || "Copy";
      btn.textContent = "Copied";
      var w = btn.offsetWidth;
      btn.textContent = original;
      if (w) btn.style.minWidth = w + "px";
      var timer = null;
      btn.addEventListener("click", function () {
        var text = "";
        var target = btn.dataset.copyTarget && document.querySelector(btn.dataset.copyTarget);
        var block = btn.closest(".code, .listing, [data-listing], figure");
        var code = target || (block &&
          (block.querySelector("[data-lang-panel]:not([hidden]) code") ||
           block.querySelector("pre:not([hidden]) code") ||
           block.querySelector("code")));
        if (code) text = code.textContent.trim();
        function settle(label, ok) {
          btn.textContent = label;
          btn.classList.toggle("copied", ok);
          btn.classList.toggle("failed", !ok);
          announce(ok ? "Code copied to clipboard." : "Copy failed. Select the code and copy it manually.");
          clearTimeout(timer);
          timer = setTimeout(function () {
            btn.textContent = original;
            btn.classList.remove("copied", "failed");
          }, 1600);
        }
        if (!text) { settle("Failed", false); return; }
        copyText(text).then(function () { settle("Copied", true); },
                            function () { settle("Failed", false); });
      });
    });
  }

  /* ---------- heading anchors: copy link to §x.y ---------- */
  function initAnchors() {
    document.querySelectorAll("main h2[id], main h3[id]").forEach(function (h) {
      if (h.querySelector(".anchor")) return;
      var sec = h.dataset.section ||
        (h.textContent.trim().match(/^(\d+(?:\.\d+)?)\b/) || [])[1];
      var a = document.createElement("a");
      a.className = "anchor";
      a.href = "#" + h.id;
      a.textContent = "§";
      a.setAttribute("aria-label", sec
        ? "Copy link to section " + sec
        : "Copy link to this section: " + h.textContent.trim());
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var url = window.location.href.split("#")[0] + "#" + h.id;
        try { history.replaceState(null, "", "#" + h.id); } catch (err) {}
        copyText(url).then(function () {
          a.classList.add("copied");
          announce("Link to " + (sec ? "section " + sec : "this section") + " copied.");
          setTimeout(function () { a.classList.remove("copied"); }, 1600);
        }, function () {
          window.location.hash = h.id;
        });
      });
      h.appendChild(a);
    });
  }

  /* ---------- scroll-spy: current section marker in the contents ---------- */
  function initScrollSpy() {
    var links = Array.prototype.slice.call(
      document.querySelectorAll(".contents a[href^='#'], .toc a[href^='#'], [data-spy] a[href^='#']"));
    if (!links.length || !("IntersectionObserver" in window)) return;
    var seen = {};
    var ids = [];
    links.forEach(function (a) {
      var id = a.getAttribute("href").slice(1);
      if (id && !seen[id]) { seen[id] = true; ids.push(id); }
    });
    var visible = {};
    function paint() {
      var current = null;
      ids.forEach(function (id) { if (!current && visible[id]) current = id; });
      if (!current) return; /* keep the last marker rather than blanking */
      links.forEach(function (a) {
        var on = a.getAttribute("href") === "#" + current;
        a.classList.toggle("active", on);
        if (on) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
      });
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { visible[en.target.id] = en.isIntersecting; });
      paint();
    }, { rootMargin: "-72px 0px -62% 0px" });
    ids.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) io.observe(el);
    });
  }

  /* ---------- quickstart tick-offs, persisted ---------- */
  function initChecks() {
    var boxes = document.querySelectorAll("input[type='checkbox'][data-check]");
    if (!boxes.length) return;
    var saved = {};
    try { saved = JSON.parse(store("tw-checks") || "{}"); } catch (e) {}
    boxes.forEach(function (box) {
      box.checked = !!saved[box.dataset.check];
      box.addEventListener("change", function () {
        saved[box.dataset.check] = box.checked;
        store("tw-checks", JSON.stringify(saved));
      });
    });
  }

  /* ---------- the index: Ctrl+K / "/" back-of-book search ----------
     Entries: term, section, page, anchor, snippet, keywords, edition
     (null = both editions, "v1"/"v2" = that edition only). */
  function E(term, sec, page, anchor, snippet, keywords, ver) {
    return { t: term, sec: sec, s: page, a: anchor || "", d: snippet,
             k: keywords || "", v: ver || null };
  }
  var INDEX = [
    /* chapters & sections */
    E("Introduction", "1", "index.html", "", "Front matter, contents, and your first job.", "home overview start contents"),
    E("Your first job", "1.1", "index.html", "first-job", "One request schedules a job in the emails queue.", "create schedule example"),
    E("How delivery works", "1.2", "index.html", "how-it-works", "Schedule, queue, deliver, retry: the four stages.", "delivery pipeline stages"),
    E("Endpoints", "1.3", "index.html", "endpoints", "Every endpoint in the manual, in order.", "api list routes"),
    E("Guarantees", "1.4", "index.html", "guarantees", "What tickwork promises about timing and attempts.", "sla promise at least once"),
    E("Quickstart", "2", "quickstart.html", "", "Key, install, schedule, webhook, retry: five sections.", "getting started tutorial five minutes"),
    E("Get an API key", "2.1", "quickstart.html", "api-key", "Test keys deliver to a sandbox log; live keys to your webhook.", "auth token bearer secret tw_test tw_live"),
    E("Install an SDK", "2.2", "quickstart.html", "install", "JavaScript and Python SDKs, or plain HTTPS.", "npm pip package https"),
    E("Schedule a job (quickstart)", "2.3", "quickstart.html", "schedule", "Create a job in the emails queue, due in the future, in UTC.", "create run_at delay"),
    E("Receive the webhook", "2.4", "quickstart.html", "webhook", "Verify the signature before you trust the body.", "callback signature verify delivery job.due"),
    E("Watch a retry happen", "2.5", "quickstart.html", "retries", "Fail a delivery on purpose and read the delivery log.", "backoff failure dead letter attempts"),
    E("API reference", "3", "reference.html", "", "Base URL api.tickwork.dev; JSON over HTTPS; times in UTC.", "endpoints rest base url"),
    E("Authentication", "3.1", "reference.html", "authentication", "Bearer key on every request; 401 when missing or revoked.", "bearer token api key header unauthorized"),
    E("Idempotency keys", "3.2", "reference.html", "idempotency", "Same key, same body, 24 hours: the original response.", "duplicate safe retry key header conflict", "v2"),
    E("Pagination", "3.3", "reference.html", "pagination", "At most 100 items; follow next_cursor until it is null.", "cursor limit list page envelope"),
    E("Rate limits", "3.3", "reference.html", "rate-limits", "600 requests a minute, burst 60 a second; honour Retry-After.", "429 quota requests per second burst"),
    E("Create a job", "3.4", "reference.html", "create-job", "POST /v2/jobs — one-off, delayed, or recurring with cron.", "schedule enqueue delay cron payload post jobs"),
    E("Get a job", "3.5", "reference.html", "get-job", "GET /v2/jobs/{id} — state, attempts, last error.", "status attempts result fetch"),
    E("List jobs", "3.6", "reference.html", "list-jobs", "GET /v2/jobs — newest first, filter by queue and state.", "filter state queue cursor"),
    E("Cancel a job", "3.7", "reference.html", "cancel-job", "DELETE /v2/jobs/{id} — scheduled or failed jobs only.", "delete stop remove pending running"),
    E("Create a queue", "3.8", "reference.html", "create-queue", "POST /v2/queues — set concurrency or FIFO before traffic.", "concurrency fifo ordering paused"),
    E("List queues", "3.9", "reference.html", "list-queues", "GET /v2/queues — depth, lag, running count per queue.", "depth lag oldest job"),
    E("Register a webhook", "3.10", "reference.html", "create-webhook", "POST /v2/webhooks — signing secret shown once.", "endpoint secret events signing rotate"),
    E("List deliveries", "3.11", "reference.html", "list-deliveries", "GET /v2/deliveries — one record per attempt.", "webhook attempts response code log"),
    E("Errors", "3.12", "reference.html", "errors", "One envelope everywhere; branch on code, not message.", "400 401 404 409 413 422 429 500 problem envelope"),
    E("Revision history", "4", "changelog.html", "", "Every edition and what changed in it.", "changelog releases versions breaking"),
    E("v2.4.0", "4.2", "changelog.html", "v240", "Latest edition, 8 Dec 2026.", "release notes newest"),
    E("Migrating from v1", "4.6", "changelog.html", "v200", "run_at replaces schedule_at; payload replaces data.", "upgrade breaking migration v1 v2"),
    E("Service bulletins", "5", "status.html", "", "Current state, components, incidents, what the numbers mean.", "status uptime operational outage degraded"),
    E("Components", "5.2", "status.html", "components", "API, scheduler, webhook delivery, dashboard: 90 days each.", "uptime bars history"),
    E("Recent incidents", "5.3", "status.html", "incidents", "Dated log with durations, including the ones we caused.", "outage postmortem duration"),
    E("What the numbers mean", "5.4", "status.html", "sla", "How uptime is measured and what a missed month costs us.", "sla target 99.9 measurement"),

    /* fields */
    E("run_at", "3.4", "reference.html", "create-job", "Absolute due time, ISO 8601 UTC, in the future, within a year.", "due time schedule when timestamp", "v2"),
    E("schedule_at", "3.4", "reference.html", "create-job", "The v1 name for run_at.", "due time schedule when timestamp", "v1"),
    E("delay_seconds", "3.4", "reference.html", "create-job", "Due time as an offset from now, 0 to 31536000.", "delay offset later seconds"),
    E("cron", "3.4", "reference.html", "create-job", "Five-field expression, e.g. 0 9 * * MON; minimum one minute.", "recurring schedule expression timezone dst monday"),
    E("timezone", "3.4", "reference.html", "create-job", "IANA zone for cron; DST gaps skip, overlaps run once.", "iana dst daylight saving lord howe sydney"),
    E("payload", "3.4", "reference.html", "create-job", "JSON object delivered as the webhook body; max 256 KB.", "body data json delivered", "v2"),
    E("data", "3.4", "reference.html", "create-job", "The v1 name for payload.", "body payload json delivered", "v1"),
    E("max_attempts", "3.4", "reference.html", "create-job", "Delivery attempts before the job goes dead; 1 to 25, default 5.", "retries attempts dead letter budget", "v2"),
    E("retries", "3.4", "reference.html", "create-job", "v1 field: attempts after the first, so retries 4 is five total.", "max_attempts attempts dead letter", "v1"),
    E("queue", "3.4", "reference.html", "create-job", "Queue name, 1–64 chars: lowercase, digits, hyphens.", "name emails invoices"),
    E("group_key", "3.4", "reference.html", "create-job", "Ordering group inside a FIFO queue; same key, creation order.", "fifo ordering group", "v2"),
    E("dedupe_key", "3.4", "reference.html", "create-job", "A pending job with this key is returned instead of duplicated.", "duplicate dedupe idempotent create", "v2"),
    E("concurrency", "3.8", "reference.html", "create-queue", "Deliveries in flight at once, 1 to 500, default 10.", "parallel in flight limit"),
    E("fifo", "3.8", "reference.html", "create-queue", "Order by group_key; fixed at creation.", "ordering first in first out"),
    E("paused", "3.8", "reference.html", "create-queue", "Hold deliveries; jobs still accept and accumulate.", "pause hold stop queue"),
    E("state", "3.6", "reference.html", "list-jobs", "scheduled, running, succeeded, failed, dead, cancelled.", "status filter lifecycle"),
    E("attempts", "3.5", "reference.html", "get-job", "How many deliveries have been tried so far.", "count tries last_error"),
    E("next_cursor", "3.3", "reference.html", "pagination", "Opaque cursor; follow until null; expires after an hour.", "pagination page cursor"),
    E("limit", "3.3", "reference.html", "pagination", "Page size, 1 to 100, default 50.", "page size pagination"),
    E("lag_seconds", "3.9", "reference.html", "list-queues", "Age of the oldest due job. Alert on lag, not depth.", "queue health oldest waiting"),
    E("depth", "3.9", "reference.html", "list-queues", "Jobs waiting in the queue, future jobs included.", "queue size waiting"),
    E("events", "3.10", "reference.html", "create-webhook", "Currently only job.due; unknown events are rejected.", "job.due webhook subscribe"),
    E("secret", "3.10", "reference.html", "create-webhook", "Signing secret, shown once; rotation overlaps 24 hours.", "whsec signing rotate webhook"),
    E("request_id", "3.12", "reference.html", "errors", "Quote it when you write in about a 500.", "error support trace id"),
    E("job_id", "3.11", "reference.html", "list-deliveries", "Filter deliveries to reconstruct one job's attempts.", "delivery log filter"),

    /* headers */
    E("Authorization", "3.1", "reference.html", "authentication", "Bearer <key> on every request.", "header bearer api key auth"),
    E("Idempotency-Key", "3.2", "reference.html", "idempotency", "Up to 255 chars, scoped to your account, kept 24 hours.", "header duplicate safe create", "v2"),
    E("Tickwork-Signature", "2.4", "quickstart.html", "webhook", "HMAC of the body; verify before trusting a delivery.", "header webhook hmac verify signing"),
    E("X-Tickwork-Sig", "4.6", "changelog.html", "v200", "The v1 signature header, replaced by Tickwork-Signature.", "header webhook hmac verify", "v1"),
    E("Tickwork-Job-Id", "2.4", "quickstart.html", "webhook", "Which job this delivery belongs to.", "header webhook delivery"),
    E("Tickwork-Attempt", "2.4", "quickstart.html", "webhook", "Attempt number for this delivery, starting at 1.", "header webhook retry count"),
    E("RateLimit-Limit", "3.3", "reference.html", "rate-limits", "Your per-minute quota, on every response.", "header quota rate limit"),
    E("RateLimit-Remaining", "3.3", "reference.html", "rate-limits", "Requests left in the current window.", "header quota rate limit"),
    E("RateLimit-Reset", "3.3", "reference.html", "rate-limits", "When the window resets.", "header quota rate limit"),
    E("Retry-After", "3.3", "reference.html", "rate-limits", "Seconds to wait after a 429. Honour it.", "header 429 backoff wait"),

    /* error codes */
    E("400 bad_request", "3.12", "reference.html", "errors", "Body is not valid JSON, or a field has the wrong type.", "error invalid json type"),
    E("401 unauthorized", "3.12", "reference.html", "errors", "Missing, malformed or revoked API key.", "error auth key revoked"),
    E("404 not_found", "3.12", "reference.html", "errors", "No such job, queue or webhook on this account.", "error missing unknown id"),
    E("409 job_running", "3.12", "reference.html", "errors", "Cancel or replay tried mid-delivery; retry later.", "error conflict cancel running"),
    E("409 idempotency_conflict", "3.12", "reference.html", "errors", "Idempotency key reused with a different body.", "error conflict key reuse", "v2"),
    E("413 payload_too_large", "3.12", "reference.html", "errors", "Payload over 256 KB; send a reference instead.", "error size limit blob"),
    E("422 validation_failed", "3.12", "reference.html", "errors", "A field failed a rule; the envelope names the field.", "error validation field rule future"),
    E("429 rate_limited", "3.12", "reference.html", "errors", "Over quota; honour the Retry-After header.", "error quota throttle retry"),
    E("500 internal", "3.12", "reference.html", "errors", "Our fault; retry with backoff, quote the request_id.", "error server fault retry"),

    /* concepts */
    E("Dead letter", "2.5", "quickstart.html", "retries", "A job that exhausts max_attempts goes dead, and stays readable.", "dead failed exhausted replay"),
    E("Backoff", "2.5", "quickstart.html", "retries", "Retries space out; tickwork-caused delay costs no attempts.", "retry spacing exponential jitter"),
    E("Replay", "4.2", "changelog.html", "v240", "POST /v2/jobs/{id}/replay re-queues a dead job.", "dead retry again requeue", "v2"),
    E("Daylight saving", "3.4", "reference.html", "create-job", "Cron gaps skip the occurrence; overlaps run once. Lord Howe included.", "dst timezone cron half hour lord howe"),
    E("Test keys", "2.1", "quickstart.html", "api-key", "tw_test_ keys deliver to a sandbox log, never your webhook.", "sandbox tw_test tw_live live keys"),
    E("Webhook delivery, degraded", "5.2", "status.html", "components", "One region retrying through a congested egress path; jobs deliver late, not never.", "status incident delay region")
  ];

  function scoreEntry(entry, terms) {
    var term = entry.t.toLowerCase();
    var keys = entry.k.toLowerCase();
    var snippet = entry.d.toLowerCase();
    var score = 0;
    for (var i = 0; i < terms.length; i++) {
      var q = terms[i], hit = 0;
      if (term === q) hit = 100;                       /* exact field/header/code */
      else if (term.indexOf(q) === 0) hit = 64;
      else if (term.indexOf(q) > -1) hit = 44;
      if ((" " + keys + " ").indexOf(" " + q + " ") > -1) hit = Math.max(hit, 34);
      else if (keys.indexOf(q) > -1) hit = Math.max(hit, 22);
      if (snippet.indexOf(q) > -1) hit = Math.max(hit, 10);
      if (entry.sec === q || ("§" + entry.sec) === q) hit = Math.max(hit, 30);
      if (!hit) return 0;                              /* every term must match */
      score += hit;
    }
    if (entry.v && entry.v !== edition) score -= 6;    /* other edition sinks, still shown */
    return score;
  }

  function searchIndex(query) {
    var q = String(query || "").trim().toLowerCase();
    if (!q) {
      /* empty query: browse the index, alphabetical like the back of a book */
      return INDEX.slice().sort(function (a, b) {
        return a.t.toLowerCase() < b.t.toLowerCase() ? -1 : 1;
      });
    }
    var terms = q.split(/\s+/);
    return INDEX.map(function (entry) {
      return { entry: entry, score: scoreEntry(entry, terms) };
    }).filter(function (r) { return r.score > 0; })
      .sort(function (a, b) {
        return b.score - a.score ||
          (a.entry.t.toLowerCase() < b.entry.t.toLowerCase() ? -1 : 1);
      })
      .slice(0, 24)
      .map(function (r) { return r.entry; });
  }

  /* highlight query terms in already-plain text; escape first, mark after */
  function markMatches(text, terms) {
    var out = escapeHtml(text);
    terms.filter(Boolean)
      .sort(function (a, b) { return b.length - a.length; })
      .forEach(function (term) {
        var safe = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        out = out.replace(new RegExp("(" + safe + ")(?![^<]*>)", "gi"), "<mark>$1</mark>");
      });
    return out;
  }

  var searchApi = { open: function () {}, close: function () {} };
  function initSearch() {
    var dialog = document.getElementById("search-dialog");
    if (!dialog) return;
    var input = dialog.querySelector("input");
    var list = dialog.querySelector(".search-results");
    var empty = dialog.querySelector(".search-empty");
    if (!input || !list) return;
    if (!list.id) list.id = "search-results";
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-label", "Index entries");
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-controls", list.id);
    input.setAttribute("aria-expanded", "false");

    var selected = 0, results = [], opener = null;

    function rowId(i) { return "index-row-" + i; }
    function render() {
      var terms = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      results = searchIndex(input.value);
      selected = Math.max(0, Math.min(selected, results.length - 1));
      list.innerHTML = "";
      if (empty) {
        empty.hidden = results.length > 0;
        if (!results.length) {
          empty.textContent = "No index entry for “" + input.value.trim() +
            "”. Try a field name (run_at), a header (Tickwork-Signature), or an error code (422).";
        }
      }
      results.forEach(function (r, i) {
        var li = document.createElement("li");
        if (i === selected) li.className = "sel";
        var a = document.createElement("a");
        a.className = "index-row" + (i === selected ? " sel" : "");
        a.id = rowId(i);
        a.href = r.s + (r.a ? "#" + r.a : "");
        a.setAttribute("role", "option");
        a.setAttribute("aria-selected", String(i === selected));
        var term = document.createElement("span");
        term.className = "index-term t";
        term.innerHTML = markMatches(r.t, terms);
        if (r.v) {
          var ver = document.createElement("span");
          ver.className = "index-ver";
          ver.textContent = " (" + r.v + ")";
          term.appendChild(ver);
        }
        var sec = document.createElement("span");
        sec.className = "index-sec s";
        sec.textContent = "§" + r.sec;
        var snip = document.createElement("span");
        snip.className = "index-snippet snippet";
        snip.innerHTML = markMatches(r.d, terms);
        a.appendChild(term);
        a.appendChild(sec);
        a.appendChild(snip);
        a.addEventListener("mouseenter", function () {
          if (selected !== i) { selected = i; paintSelection(false); }
        });
        a.addEventListener("click", function (e) { go(r, e); });
        li.appendChild(a);
        list.appendChild(li);
      });
      input.setAttribute("aria-expanded", String(results.length > 0));
      if (results.length) input.setAttribute("aria-activedescendant", rowId(selected));
      else input.removeAttribute("aria-activedescendant");
    }
    function paintSelection(scroll) {
      Array.prototype.forEach.call(list.querySelectorAll(".index-row"), function (row, i) {
        row.classList.toggle("sel", i === selected);
        if (row.parentElement) row.parentElement.classList.toggle("sel", i === selected);
        row.setAttribute("aria-selected", String(i === selected));
        if (i === selected && scroll) row.scrollIntoView({ block: "nearest" });
      });
      if (results.length) input.setAttribute("aria-activedescendant", rowId(selected));
    }
    function move(delta) {
      if (!results.length) return;
      selected = Math.max(0, Math.min(selected + delta, results.length - 1));
      paintSelection(true);
    }
    function go(r, e) {
      var here = window.location.pathname.split("/").pop() || "index.html";
      if (r.s === here && r.a) {
        if (e) e.preventDefault();
        close();
        var target = document.getElementById(r.a);
        if (target) {
          try { history.replaceState(null, "", "#" + r.a); } catch (err) {}
          target.scrollIntoView({ block: "start" });
          target.setAttribute("tabindex", "-1");
          target.focus({ preventScroll: true });
        }
      } else if (!e) {
        window.location.href = r.s + (r.a ? "#" + r.a : "");
      }
      /* plain click on another page: let the anchor do its work */
    }
    function open(fromEl) {
      opener = fromEl || document.activeElement;
      if (!dialog.open) {
        if (typeof dialog.showModal === "function") dialog.showModal();
        else dialog.setAttribute("open", "");
      }
      input.value = "";
      selected = 0;
      render();
      input.focus();
      input.select();
    }
    function close() {
      if (dialog.open) dialog.close();
      else dialog.removeAttribute("open");
    }
    searchApi.open = open;
    searchApi.close = close;

    dialog.addEventListener("close", function () {
      input.setAttribute("aria-expanded", "false");
      if (opener && document.contains(opener) && opener !== document.body) opener.focus();
      opener = null;
    });
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) close(); /* backdrop */
    });
    document.querySelectorAll("[data-open-search]").forEach(function (btn) {
      btn.addEventListener("click", function () { open(btn); });
    });
    input.addEventListener("input", function () { selected = 0; render(); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
      else if (e.key === "PageDown") { e.preventDefault(); move(8); }
      else if (e.key === "PageUp") { e.preventDefault(); move(-8); }
      else if (e.key === "Home") { e.preventDefault(); selected = 0; paintSelection(true); }
      else if (e.key === "End") { e.preventDefault(); selected = results.length - 1; paintSelection(true); }
      else if (e.key === "Enter" && results[selected]) { e.preventDefault(); go(results[selected], null); }
      else if (e.key === "Escape") { e.preventDefault(); close(); }
      /* explicit: input[type=search] otherwise swallows Esc to clear itself */
    });
    document.addEventListener("keydown", function (e) {
      var el = document.activeElement;
      var typing = el && (/INPUT|TEXTAREA|SELECT/.test(el.tagName) || el.isContentEditable);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (dialog.open) close(); else open(el);
      } else if (e.key === "/" && !typing && !dialog.open) {
        e.preventDefault();
        open(el);
      }
    });
  }

  /* ---------- status day ticks: 90 days, real dates, keyboard-focusable ----------
     Fixed fictional dataset (seeded per component), ending on the bulletin's
     sample date unless data-uptime-end says otherwise. Honesty rule: a
     component the page calls degraded shows degraded recent ticks. */
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
                "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function fmtDate(d) {
    return d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear();
  }
  function initUptime() {
    document.querySelectorAll("[data-uptime]").forEach(function (el) {
      var seed = parseInt(el.dataset.uptime, 10) || 7;
      var endParts = (el.dataset.uptimeEnd || "2026-12-30").split("-").map(Number);
      var end = new Date(endParts[0], (endParts[1] || 1) - 1, endParts[2] || 1);
      var component = el.dataset.component ||
        ((el.closest("section, .component, li, tr") || {}).querySelector &&
         ((el.closest("section, .component, li, tr").querySelector("h3, h2, th, strong") || {}).textContent || "").trim()) ||
        "Component";
      var current = el.dataset.current ||
        (/webhook/i.test(component) ? "degraded" : "");
      var counts = { operational: 0, degraded: 0, outage: 0 };
      var ticks = [];
      el.innerHTML = "";
      el.setAttribute("role", "group");
      el.setAttribute("aria-label", component + ": 90 days to " + fmtDate(end) +
        ". Arrow keys move by day.");

      var readout = el.parentElement &&
        el.parentElement.querySelector("[data-uptime-readout], [data-tick-readout]");
      if (!readout) {
        readout = document.createElement("p");
        readout.className = "uptime-readout tick-readout";
        readout.setAttribute("data-uptime-readout", "");
        el.insertAdjacentElement("afterend", readout);
      }
      readout.setAttribute("aria-live", "polite");
      var defaultReadout = readout.textContent.trim();
      function show(tick) {
        readout.textContent = tick
          ? tick.dataset.date + ": " + tick.dataset.state +
            (tick.classList.contains("is-today") ? " (today, sample date)" : "")
          : defaultReadout;
      }

      for (var back = 89; back >= 0; back--) {
        var date = new Date(end.getFullYear(), end.getMonth(), end.getDate() - back);
        var n = (seed * 31 + back * 17) % 97;
        var state = n === 13 ? "outage" : (n % 23 === 5 ? "degraded" : "operational");
        if (back === 0 && current) state = current === "down" ? "outage" : "degraded";
        if (back <= 2 && current === "degraded" && state === "operational") state = "degraded";
        counts[state]++;
        var tick = document.createElement("button");
        tick.type = "button";
        tick.className = "day-tick" +
          (state === "outage" ? " down" : state === "degraded" ? " warn" : "") +
          (back === 0 ? " is-today" : "");
        tick.dataset.date = fmtDate(date);
        tick.dataset.state = state;
        tick.title = fmtDate(date) + ": " + state;
        tick.setAttribute("aria-label", component + ", " + fmtDate(date) + ": " + state);
        tick.tabIndex = back === 0 ? 0 : -1; /* roving: one tab stop per strip */
        var bar = document.createElement("i");
        bar.className = (state === "outage" ? "down" : state === "degraded" ? "warn" : "") +
          (back === 0 ? " today" : "");
        bar.setAttribute("aria-hidden", "true");
        tick.appendChild(bar);
        (function (t) {
          t.addEventListener("mouseenter", function () { show(t); });
          t.addEventListener("focus", function () { show(t); });
          t.addEventListener("mouseleave", function () { show(null); });
          t.addEventListener("blur", function () { show(null); });
        })(tick);
        ticks.push(tick);
        el.appendChild(tick);
      }
      el.addEventListener("keydown", function (e) {
        var i = ticks.indexOf(document.activeElement);
        if (i < 0) return;
        var next = null;
        if (e.key === "ArrowRight") next = Math.min(i + 1, ticks.length - 1);
        else if (e.key === "ArrowLeft") next = Math.max(i - 1, 0);
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = ticks.length - 1;
        if (next !== null) {
          e.preventDefault();
          ticks.forEach(function (t) { t.tabIndex = -1; });
          ticks[next].tabIndex = 0;
          ticks[next].focus();
        }
      });
      var summary = document.createElement("span");
      summary.className = "tw-visually-hidden";
      summary.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;" +
        "clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;";
      summary.textContent = component + ", 90 days to " + fmtDate(end) + ": " +
        counts.operational + " operational, " + counts.degraded + " degraded, " +
        counts.outage + " outage days. Full incident log below.";
      el.appendChild(summary);
    });
  }

  /* ---------- mock runner: worked example, labelled simulated ----------
     201 and 422 variants, reset, edition-aware field names. No network. */
  function initRunner() {
    var btn = document.getElementById("run-request");
    if (!btn) return;
    var out = document.getElementById("run-output");
    var line = document.getElementById("run-status");
    if (!out || !line) return;
    line.setAttribute("role", "status");
    line.setAttribute("aria-live", "polite");
    var initialLine = line.textContent;
    var initialLabel = btn.textContent;

    var btn422 = document.getElementById("run-request-422") ||
      document.querySelector("[data-run-variant='422']");
    if (!btn422) {
      btn422 = document.createElement("button");
      btn422.type = "button";
      btn422.id = "run-request-422";
      btn422.className = "btn runner-btn";
      btn422.textContent = "Send one that fails (422)";
      btn.insertAdjacentElement("afterend", btn422);
    }
    var reset = document.getElementById("run-reset") ||
      document.querySelector("[data-run-reset]");
    if (!reset) {
      reset = document.createElement("button");
      reset.type = "button";
      reset.id = "run-reset";
      reset.className = "btn runner-btn";
      reset.textContent = "Reset";
      reset.hidden = true;
      btn422.insertAdjacentElement("afterend", reset);
    }

    var timer = null;
    function bodies() {
      if (edition === "v1") {
        return {
          ok: { id: "job_8f3ka92md71x", queue: "emails", state: "scheduled",
                schedule_at: "2027-01-05T09:00:00Z", attempts: 0, retries: 4,
                created_at: "2027-01-04T22:14:03Z" },
          err: { error: { code: "validation_failed",
                          message: "schedule_at must be in the future.",
                          field: "schedule_at", request_id: "req_01J9ZK4M8Q2W7X" } }
        };
      }
      return {
        ok: { id: "job_8f3ka92md71x", queue: "emails", state: "scheduled",
              run_at: "2027-01-05T09:00:00Z", attempts: 0, max_attempts: 5,
              created_at: "2027-01-04T22:14:03Z" },
        err: { error: { code: "validation_failed",
                        message: "run_at must be in the future.",
                        field: "run_at", request_id: "req_01J9ZK4M8Q2W7X" } }
      };
    }
    function send(fail) {
      var path = "/v" + (edition === "v1" ? "1" : "2") + "/jobs";
      [btn, btn422].forEach(function (b) { b.disabled = true; });
      btn.setAttribute("aria-busy", "true");
      if (!fail) btn.textContent = "Sending";
      line.textContent = "POST https://api.tickwork.dev" + path +
        (fail ? "  (run_at in the past, on purpose)" : "");
      clearTimeout(timer);
      timer = setTimeout(function () {
        var body = fail ? bodies().err : bodies().ok;
        var code = out.querySelector("code");
        if (code) {
          code.innerHTML = highlight(JSON.stringify(body, null, 2));
          code.dataset.highlighted = "1";
        }
        out.hidden = false;
        var title = out.querySelector("[data-runner-title]");
        if (title) title.textContent = fail
          ? "Response — 422 Unprocessable Entity (simulated)"
          : "Response — 201 Created (simulated)";
        line.innerHTML = fail
          ? "<b>422 Unprocessable Entity</b> in 61 ms (simulated, no request left this page)"
          : "<b>201 Created</b> in 84 ms (simulated, no request left this page)";
        [btn, btn422].forEach(function (b) { b.disabled = false; });
        btn.removeAttribute("aria-busy");
        btn.textContent = initialLabel;
        reset.hidden = false;
      }, reducedMotion ? 60 : 420);
    }
    btn.addEventListener("click", function () { send(false); });
    btn422.addEventListener("click", function () { send(true); });
    reset.addEventListener("click", function () {
      clearTimeout(timer);
      out.hidden = true;
      var code = out.querySelector("code");
      if (code) code.textContent = "";
      line.textContent = initialLine;
      btn.textContent = initialLabel;
      [btn, btn422].forEach(function (b) { b.disabled = false; });
      btn.removeAttribute("aria-busy");
      reset.hidden = true;
      btn.focus();
    });
  }

  /* ---------- boot + public API for the harness ---------- */
  function boot() {
    initPreferences();
    initDrawer();
    initHighlight();
    initTabs();
    initCopy();
    initAnchors();
    initScrollSpy();
    initChecks();
    initSearch();
    initUptime();
    initRunner();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  window.TickworkDocs = {
    search: searchIndex,
    index: INDEX,
    highlight: highlight,
    setEdition: function (v) { applyEdition(v, false); },
    setLang: function (l) { setLang(l, false); },
    openSearch: function () { searchApi.open(null); },
    closeSearch: function () { searchApi.close(); },
    get edition() { return edition; },
    get lang() { return lang; }
  };
  /* v1 name, kept so old harness snippets keep working */
  window.TickworkSearch = window.TickworkDocs;
})();
