/* INST631 Mission 2 redesign concept: shared behaviour (vanilla JS, no build step) */
(function () {
  "use strict";

  /* ---------- Annotation layer ---------- */
  var STORE_KEY = "inst631-annotations";
  var toggle = document.querySelector(".anno-toggle");
  var markers = [];

  function readPref() {
    var q = new URLSearchParams(location.search).get("annotations");
    if (q === "off") return false;
    if (q === "on") return true;
    try { return localStorage.getItem(STORE_KEY) !== "off"; } catch (e) { return true; }
  }

  function placeMarkers() {
    markers.forEach(function (m) { m.el.remove(); });
    markers = [];
    if (document.body.classList.contains("anno-off")) return;
    var taken = [];
    document.querySelectorAll("[data-anno]").forEach(function (target) {
      var rect = target.getBoundingClientRect();
      if (!rect.width && !rect.height) return; // hidden, e.g. a closed panel
      var nums = target.getAttribute("data-anno").split(",");
      nums.forEach(function (num, i) {
        var badge = document.createElement("span");
        badge.className = "anno-marker";
        badge.setAttribute("aria-hidden", "true");
        badge.textContent = num.trim();
        // prefer the margin to the left of the element so text is not covered
        var outside = rect.left - 40 - (nums.length - 1 - i) * 36;
        var x = (outside >= 4 ? outside : rect.left - 14 + i * 36) + window.scrollX;
        var y = rect.top + window.scrollY + (outside >= 4 ? 0 : -14);
        // nudge markers that would sit on top of each other
        taken.forEach(function (p) {
          if (Math.abs(p.x - x) < 34 && Math.abs(p.y - y) < 34) { x = p.x + 36; }
        });
        x = Math.max(4 + window.scrollX, x);
        y = Math.max(4, y);
        taken.push({ x: x, y: y });
        badge.style.left = x + "px";
        badge.style.top = y + "px";
        document.body.appendChild(badge);
        markers.push({ el: badge });
      });
      target.classList.add("anno-outline");
    });
  }

  function setAnnotations(on) {
    document.body.classList.toggle("anno-off", !on);
    if (toggle) {
      toggle.setAttribute("aria-pressed", on ? "true" : "false");
      var state = toggle.querySelector(".state");
      if (state) state.textContent = on ? "(on)" : "(off)";
    }
    try { localStorage.setItem(STORE_KEY, on ? "on" : "off"); } catch (e) { /* file:// may block storage */ }
    requestAnimationFrame(placeMarkers);
  }

  if (toggle) {
    toggle.addEventListener("click", function () {
      setAnnotations(toggle.getAttribute("aria-pressed") !== "true");
    });
  }
  if (new URLSearchParams(location.search).get("export") === "1") document.body.classList.add("export");
  setAnnotations(readPref());
  window.addEventListener("resize", function () { requestAnimationFrame(placeMarkers); });
  window.addEventListener("load", placeMarkers);
  window.inst631PlaceMarkers = placeMarkers;

  /* ---------- Mobile menu (keyboard operable, Escape closes) ---------- */
  var menuBtn = document.querySelector(".menu-button");
  var nav = document.getElementById("primary-nav");
  if (menuBtn && nav) {
    menuBtn.addEventListener("click", function () {
      var open = menuBtn.getAttribute("aria-expanded") === "true";
      menuBtn.setAttribute("aria-expanded", String(!open));
      nav.classList.toggle("is-open", !open);
      placeMarkers();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menuBtn.getAttribute("aria-expanded") === "true") {
        menuBtn.setAttribute("aria-expanded", "false");
        nav.classList.remove("is-open");
        menuBtn.focus();
        placeMarkers();
      }
    });
  }

  /* ---------- FAQ accordion: real <button>s with aria-expanded and aria-controls ---------- */
  document.querySelectorAll(".faq-trigger").forEach(function (btn) {
    var panel = document.getElementById(btn.getAttribute("aria-controls"));
    var label = btn.querySelector(".faq-state-text");
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!open));
      panel.hidden = open;
      if (label) label.textContent = open ? "Show" : "Hide";
      placeMarkers();
    });
  });

  /* ---------- Audio player with named controls ---------- */
  var player = document.querySelector("[data-player]");
  if (player) {
    var total = Number(player.getAttribute("data-duration")) || 4717;
    var pos = 0, timer = null, speeds = [1, 1.25, 1.5, 2, 0.75], speedIdx = 0;
    var playBtn = player.querySelector("[data-play]");
    var back = player.querySelector("[data-back]");
    var fwd = player.querySelector("[data-fwd]");
    var range = player.querySelector("input[type=range]");
    var timeOut = player.querySelector("[data-time]");
    var speedBtn = player.querySelector("[data-speed]");
    var chapter = player.querySelector("select");

    function fmt(s) {
      s = Math.max(0, Math.round(s));
      var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
      var mm = h ? String(m).padStart(2, "0") : String(m);
      return (h ? h + ":" : "") + mm + ":" + String(sec).padStart(2, "0");
    }
    function spoken(s) {
      s = Math.round(s);
      var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60, parts = [];
      if (h) parts.push(h + (h === 1 ? " hour" : " hours"));
      if (m) parts.push(m + (m === 1 ? " minute" : " minutes"));
      if (sec || !parts.length) parts.push(sec + (sec === 1 ? " second" : " seconds"));
      return parts.join(" ");
    }
    function render() {
      range.value = String(Math.round(pos));
      range.setAttribute("aria-valuetext", fmt(pos) + " of " + fmt(total) + " (" + spoken(pos) + " elapsed)");
      timeOut.textContent = fmt(pos) + " / " + fmt(total);
    }
    function setPlaying(on) {
      playBtn.setAttribute("aria-label", on ? "Pause" : "Play");
      playBtn.querySelector(".i-play").hidden = on;
      playBtn.querySelector(".i-pause").hidden = !on;
      clearInterval(timer);
      if (on) {
        timer = setInterval(function () {
          pos = Math.min(total, pos + speeds[speedIdx]);
          render();
          if (pos >= total) setPlaying(false);
        }, 1000);
      }
    }
    range.max = String(total);
    playBtn.addEventListener("click", function () { setPlaying(playBtn.getAttribute("aria-label") === "Play"); });
    back.addEventListener("click", function () { pos = Math.max(0, pos - 10); render(); });
    fwd.addEventListener("click", function () { pos = Math.min(total, pos + 10); render(); });
    range.addEventListener("input", function () { pos = Number(range.value); render(); });
    speedBtn.addEventListener("click", function () {
      speedIdx = (speedIdx + 1) % speeds.length;
      speedBtn.querySelector("[data-speed-value]").textContent = speeds[speedIdx] + "x";
    });
    if (chapter) chapter.addEventListener("change", function () { pos = Number(chapter.value); render(); });
    render();
  }

  /* ---------- Application form: labelled fields, inline errors, status message ---------- */
  var form = document.querySelector("[data-apply-form]");
  if (form) {
    var email = form.querySelector("#apply-email");
    var err = form.querySelector("#apply-email-error");
    var status = document.getElementById("apply-status");
    var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    function showError(msg) {
      err.querySelector("span").textContent = msg;
      err.hidden = false;
      email.setAttribute("aria-invalid", "true");
      email.setAttribute("aria-describedby", "apply-email-hint apply-email-error");
    }
    function clearError() {
      err.hidden = true;
      email.removeAttribute("aria-invalid");
      email.setAttribute("aria-describedby", "apply-email-hint");
    }
    email.addEventListener("input", function () { if (email.getAttribute("aria-invalid") === "true" && EMAIL_RE.test(email.value.trim())) clearError(); });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = email.value.trim();
      status.className = "form-status";
      status.textContent = "";
      if (!v) {
        showError("Enter your email address, for example name@example.com.");
      } else if (!EMAIL_RE.test(v)) {
        showError("That email address is missing an @ or a domain. Use the format name@example.com.");
      } else {
        clearError();
        status.classList.add("is-success");
        status.textContent = "Step 1 of 2 done. In the real flow we would email a link to " + v + " to finish your application (about 10 minutes). This mock does not send anything.";
        status.focus();
        placeMarkers();
        return;
      }
      status.classList.add("is-error");
      status.textContent = "There is 1 problem with your application. Fix the email address field to continue.";
      email.focus();
      placeMarkers();
    });

    // ?demo=error shows the error state on load (used for the annotated screenshot)
    if (new URLSearchParams(location.search).get("demo") === "error") {
      form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event("submit", { cancelable: true }));
    }
  }
})();
