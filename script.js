(function () {
  "use strict";

  var root = document.documentElement;
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  /* ---------- Year ---------- */
  var y = $("#year");
  if (y) y.textContent = new Date().getFullYear();

  /* ---------- Theme ---------- */
  function setTheme(t) {
    root.setAttribute("data-theme", t);
    try { localStorage.setItem("theme", t); } catch (e) {}
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", t === "light" ? "#fbfbfa" : "#0b0e12");
  }
  (function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem("theme"); } catch (e) {}
    if (!saved && window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) setTheme("light");
  })();
  $("#themeToggle").addEventListener("click", function () {
    setTheme(root.getAttribute("data-theme") === "light" ? "dark" : "light");
  });

  /* ---------- Mobile menu ---------- */
  var menuBtn = $("#menuToggle");
  var menu = $("#mobileMenu");
  function closeMenu() { menu.hidden = true; menuBtn.setAttribute("aria-expanded", "false"); }
  menuBtn.addEventListener("click", function () {
    var open = menu.hidden;
    menu.hidden = !open;
    menuBtn.setAttribute("aria-expanded", String(open));
  });
  $$("a", menu).forEach(function (a) { a.addEventListener("click", closeMenu); });

  /* ---------- Scroll progress ---------- */
  var bar = $("#progressBar");
  function onScroll() {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Active nav link ---------- */
  var links = $$(".nav__links a");
  if ("IntersectionObserver" in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (l) { l.classList.toggle("active", l.getAttribute("href") === "#" + e.target.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    $$("main section[id]").forEach(function (s) { spy.observe(s); });

    /* Reveal on scroll */
    var revealTargets = $$(".section__head, .tl, .project, .archive, .pub, .skills, .about > *, .contact, .worklog");
    var rev = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); rev.unobserve(e.target); }
      });
    }, { threshold: 0.08 });
    revealTargets.forEach(function (el) { el.classList.add("reveal"); rev.observe(el); });
  }

  /* ---------- Toast + copy email ---------- */
  var toast = $("#toast");
  var toastTimer;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove("show"); }, 1800);
  }
  $$(".copy-email").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var email = btn.getAttribute("data-email");
      var done = function () { showToast("Copied " + email); };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(email).then(done, function () { window.location.href = "mailto:" + email; });
      } else {
        window.location.href = "mailto:" + email;
      }
    });
  });

  /* ---------- PDF preview helpers ---------- */
  // Browsers without an inline PDF viewer (most phones) get a clean fallback instead of a blank frame.
  var canInlinePdf = (function () {
    if (typeof navigator.pdfViewerEnabled === "boolean") return navigator.pdfViewerEnabled;
    return !/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  })();

  function embedPdf(container, src, title) {
    container.innerHTML = "";
    var f = document.createElement("iframe");
    f.src = src + "#view=FitH";
    f.title = title;
    f.loading = "lazy";
    container.appendChild(f);
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function fallback(container, opts) {
    container.innerHTML =
      '<div class="fallback">' +
        (opts.heading ? "<h3>" + esc(opts.heading) + "</h3>" : "") +
        (opts.meta ? '<p style="color:var(--muted);font-size:14px">' + opts.meta + "</p>" : "") +
        (opts.body ? "<p>" + opts.body + "</p>" : "") +
        (opts.note ? '<p class="note">' + opts.note + "</p>" : "") +
        '<div class="cta">' + opts.actions + "</div>" +
      "</div>";
  }

  function openModal(dlg) {
    if (typeof dlg.showModal === "function") dlg.showModal();
    else dlg.setAttribute("open", "");
    document.body.style.overflow = "hidden";
  }
  function closeModal(dlg) {
    if (typeof dlg.close === "function") dlg.close();
    else dlg.removeAttribute("open");
  }
  $$("dialog.modal").forEach(function (dlg) {
    dlg.addEventListener("close", function () { document.body.style.overflow = ""; });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) closeModal(dlg); }); // backdrop click
    $$("[data-close]", dlg).forEach(function (b) { b.addEventListener("click", function () { closeModal(dlg); }); });
  });

  /* ---------- Resume modal ---------- */
  var resumeModal = $("#resumeModal");
  var resumeView = $(".modal__view", resumeModal);
  var resumeSrc = resumeView.getAttribute("data-pdf");
  $$('[data-open="resumeModal"]').forEach(function (btn) {
    btn.addEventListener("click", function () {
      closeMenu();
      if (!resumeView.firstChild) {
        if (canInlinePdf) embedPdf(resumeView, resumeSrc, "Resume preview");
        else fallback(resumeView, {
          heading: "Karthikeyan Sivasubramanian · Resume",
          body: "Your browser can't show PDFs inline. Open or download it below.",
          actions:
            '<a class="btn btn--accent" href="' + resumeSrc + '" target="_blank" rel="noopener">Open PDF ↗</a>' +
            '<a class="btn" href="' + resumeSrc + '" download="Karthikeyan_Sivasubramanian_Resume.pdf">Download</a>'
        });
      }
      openModal(resumeModal);
    });
  });


})();
