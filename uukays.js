/* ==========================================================================
   UKASYAH 'ABDURROHMAN — Legendo-style behaviors (vanilla JS, shared)
   ========================================================================== */
(function () {
    "use strict";

    var body = document.body;
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ---------- Theme manager: light / dark ---------- */
    var THEME_KEY = "uukays-theme";
    var root = document.documentElement;
    var themeQuery = window.matchMedia("(prefers-color-scheme: dark)");

    function readStoredTheme() {
        try { return localStorage.getItem(THEME_KEY); } catch (err) { return null; }
    }

    function applyTheme(theme, persist) {
        root.setAttribute("data-theme", theme);
        if (persist) {
            try { localStorage.setItem(THEME_KEY, theme); } catch (err) {}
        }
        var meta = document.querySelector('meta[name="theme-color"]');
        if (!meta) {
            meta = document.createElement("meta");
            meta.setAttribute("name", "theme-color");
            document.head.appendChild(meta);
        }
        meta.setAttribute("content", theme === "dark" ? "#0A0A09" : "#FFFFFF");
        var btn = document.querySelector(".theme-toggle");
        if (btn) {
            var isDark = theme === "dark";
            btn.setAttribute("aria-pressed", isDark ? "true" : "false");
            btn.setAttribute("aria-label", isDark ? "Aktifkan mode terang" : "Aktifkan mode gelap");
            btn.setAttribute("title", isDark ? "Mode terang" : "Mode gelap");
        }
    }

    applyTheme(root.getAttribute("data-theme") || readStoredTheme() || (themeQuery.matches ? "dark" : "light"), false);

    var toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "theme-toggle";
    toggleBtn.innerHTML =
        '<svg class="tt-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>' +
        '<svg class="tt-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.4M12 19.6V22M4.2 12H2M22 12h-2.2M5.7 5.7 3.9 3.9M20.1 20.1l-1.8-1.8M18.3 5.7l1.8-1.8M3.9 20.1l1.8-1.8"/></svg>';
    toggleBtn.addEventListener("click", function () {
        applyTheme(root.getAttribute("data-theme") === "dark" ? "light" : "dark", true);
    });
    body.appendChild(toggleBtn);
    applyTheme(root.getAttribute("data-theme") || "light", false);

    function onThemeQueryChange(e) {
        if (!readStoredTheme()) applyTheme(e.matches ? "dark" : "light", false);
    }
    if (themeQuery.addEventListener) themeQuery.addEventListener("change", onThemeQueryChange);
    else if (themeQuery.addListener) themeQuery.addListener(onThemeQueryChange);

    /* ---------- Live clock: Purbalingga (WIB) ---------- */
    var heroClockEls = [];
    var footClockEls = [];
    var clockTimeFmt = null;
    var clockDateFmt = null;
    try {
        clockTimeFmt = new Intl.DateTimeFormat("en-GB", {
            timeZone: "Asia/Jakarta",
            hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
        });
        clockDateFmt = new Intl.DateTimeFormat("id-ID", {
            timeZone: "Asia/Jakarta",
            weekday: "long", day: "numeric", month: "long", year: "numeric"
        });
    } catch (err) {}

    function pad2(n) { return n < 10 ? "0" + n : "" + n; }

    function clockNow() {
        var now = new Date();
        var h = pad2(now.getHours());
        var m = pad2(now.getMinutes());
        var s = pad2(now.getSeconds());
        var date = "";
        if (clockTimeFmt) {
            var bag = {};
            clockTimeFmt.formatToParts(now).forEach(function (p) { bag[p.type] = p.value; });
            h = bag.hour || h;
            m = bag.minute || m;
            s = bag.second || s;
        }
        if (clockDateFmt) {
            try { date = clockDateFmt.format(now); } catch (err) {}
        }
        return { h: h, m: m, s: s, date: date };
    }

    function paintClock() {
        var t = clockNow();
        heroClockEls.forEach(function (el) {
            var h = el.querySelector(".hc-h");
            var m = el.querySelector(".hc-m");
            var s = el.querySelector(".hc-s");
            var d = el.querySelector(".hc-date");
            if (h) h.textContent = t.h;
            if (m) m.textContent = t.m;
            if (s) s.textContent = t.s;
            if (d && t.date) d.textContent = t.date;
        });
        footClockEls.forEach(function (el) { el.textContent = t.h + ":" + t.m + ":" + t.s + " WIB"; });
        setTimeout(paintClock, 1000 - (Date.now() % 1000) + 30);
    }

    var heroContent = document.querySelector(".upper-page .hero-content");
    if (heroContent && !heroContent.querySelector(".hero-clock")) {
        var heroClock = document.createElement("div");
        heroClock.className = "hero-clock";
        heroClock.setAttribute("role", "timer");
        heroClock.setAttribute("aria-label", "Jam lokal Purbalingga");
        heroClock.innerHTML =
            '<p class="hc-top"><span class="hc-dot" aria-hidden="true"></span>Purbalingga, Indonesia<span class="hc-slash">/</span><span class="hc-date"></span></p>' +
            '<p class="hc-time" aria-hidden="true"><span class="hc-h">00</span><span class="hc-colon">:</span><span class="hc-m">00</span><span class="hc-colon">:</span><span class="hc-s">00</span><span class="hc-zone">WIB</span></p>';
        heroContent.insertBefore(heroClock, heroContent.firstChild);
        heroClockEls.push(heroClock);
    }
    document.querySelectorAll(".foot-copy").forEach(function (el) {
        var footClock = document.createElement("span");
        footClock.className = "foot-clock";
        el.appendChild(document.createTextNode(" \u00b7 "));
        el.appendChild(footClock);
        footClockEls.push(footClock);
    });
    if (heroClockEls.length || footClockEls.length) paintClock();

    /* ---------- Scroll progress ---------- */
    var progressBar = document.createElement("div");
    progressBar.className = "scroll-progress";
    progressBar.setAttribute("aria-hidden", "true");
    body.appendChild(progressBar);

    /* ---------- Preloader: odometer counter + angled wipe ---------- */
    var preloader = document.querySelector(".preloader");
    if (preloader) {
        var colH = preloader.querySelector(".pre-col-h");
        var colT = preloader.querySelector(".pre-col-t");
        var colO = preloader.querySelector(".pre-col-o");
        var PRE_DURATION = 1900;
        var preStart = 0;
        var preDone = false;
        var setCount = function (v) {
            v = Math.max(0, Math.min(v, 100));
            if (colH) colH.firstElementChild.style.transform = "translateY(" + (v >= 100 ? -1 : 0) + "em)";
            if (colT) colT.firstElementChild.style.transform = "translateY(" + (-Math.floor((v % 100) / 10)) + "em)";
            if (colO) colO.firstElementChild.style.transform = "translateY(" + (-(v % 10)) + "em)";
        };
        var finishPreloader = function () {
            if (preDone) return;
            preDone = true;
            setCount(100);
            preloader.classList.add("is-complete");
            setTimeout(function () { preloader.classList.add("is-wiping"); }, 600);
            setTimeout(function () { preloader.classList.add("is-done"); }, 1400);
        };
        var preTick = function (now) {
            if (!preStart) preStart = now;
            var p = Math.min((now - preStart) / PRE_DURATION, 1);
            setCount(Math.floor((1 - Math.pow(1 - p, 3)) * 99));
            if (p < 1) window.requestAnimationFrame(preTick);
            else finishPreloader();
        };
        if (reduceMotion) {
            setTimeout(finishPreloader, 150);
        } else {
            window.requestAnimationFrame(preTick);
            setTimeout(finishPreloader, 4000);
        }
    }

    /* ---------- Frame borders slide in ---------- */
    setTimeout(function () {
        var borders = document.querySelectorAll(".frame-border.pos-off");
        for (var i = 0; i < borders.length; i++) borders[i].classList.remove("pos-off");
    }, 800);

    /* ---------- Scroll states ---------- */
    var heroTitle = document.querySelector(".home-page-title");
    var ticking = false;
    function onScroll() {
        var y = window.scrollY || window.pageYOffset;
        body.classList.toggle("is-scrolled", y > 400);
        if (heroTitle) heroTitle.classList.toggle("title-hide", y > 100);
        var maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        progressBar.style.transform = "scaleX(" + (maxScroll > 0 ? Math.min(y / maxScroll, 1) : 0) + ")";
        updateEnllax(y);
        updateParallax(y);
        ticking = false;
    }
    window.addEventListener("scroll", function () {
        if (!ticking) { window.requestAnimationFrame(onScroll); ticking = true; }
    }, { passive: true });

    /* ---------- Enllax ghost-word horizontal parallax ---------- */
    var enllaxEls = Array.prototype.slice.call(document.querySelectorAll(".enllax-all"));
    function updateEnllax(y) {
        if (reduceMotion) return;
        enllaxEls.forEach(function (el) {
            var ratio = parseFloat(el.getAttribute("data-enllax-ratio") || "1.6");
            var rect = el.parentElement.getBoundingClientRect();
            var progress = (window.innerHeight - rect.top) / (window.innerHeight + rect.height);
            var shift = (progress - 0.5) * rect.width * ratio;
            el.style.transform = "translateX(calc(-50% + " + shift.toFixed(1) + "px))";
        });
    }

    /* ---------- Parallax depth: hero layers, imagery, facts band ---------- */
    var parallaxMQ = window.matchMedia("(min-width: 881px)");
    var parallaxOn = !reduceMotion && parallaxMQ.matches;
    var heroSection = document.querySelector(".upper-page");
    var parImages = Array.prototype.slice.call(document.querySelectorAll(
        ".about-images img, .work-box img, .news-image img, .karya-cover img, .foto-item img"
    ));
    var splitImage = document.querySelector(".split-image");
    var factsBand = document.querySelector(".facts");

    function parLimit(el) {
        if (el.closest(".foto-item")) return 8;
        if (el.closest(".about-images")) return 12;
        return 12;
    }

    function parSpeed(el) {
        if (el.classList.contains("img-1")) return 0.03;
        if (el.classList.contains("img-2")) return 0.06;
        if (el.classList.contains("img-3")) return 0.042;
        return 0.045;
    }

    function clearParallax() {
        if (heroSection) {
            heroSection.style.removeProperty("--par-mono");
            heroSection.style.removeProperty("--par-grid");
            heroSection.style.removeProperty("--par-content");
        }
        parImages.forEach(function (el) { el.style.removeProperty("--img-par"); });
        if (splitImage) splitImage.style.removeProperty("--img-par");
        if (factsBand) factsBand.style.removeProperty("--par-facts");
    }

    function updateParallax(y) {
        if (!parallaxOn) return;
        var vh = window.innerHeight;
        if (heroSection) {
            var sc = Math.min(y, 900);
            heroSection.style.setProperty("--par-mono", (sc * 0.22).toFixed(1) + "px");
            heroSection.style.setProperty("--par-grid", (sc * 0.1).toFixed(1) + "px");
            heroSection.style.setProperty("--par-content", (sc * 0.14).toFixed(1) + "px");
        }
        for (var i = 0; i < parImages.length; i++) {
            var img = parImages[i];
            var rect = img.getBoundingClientRect();
            if (rect.bottom < -160 || rect.top > vh + 160) continue;
            var center = rect.top + rect.height / 2 - vh / 2;
            var lim = parLimit(img);
            var off = Math.max(-lim, Math.min(lim, -center * parSpeed(img)));
            img.style.setProperty("--img-par", off.toFixed(1) + "px");
        }
        if (splitImage) {
            var sr = splitImage.getBoundingClientRect();
            if (sr.bottom > -200 && sr.top < vh + 200) {
                var scenter = sr.top + sr.height / 2 - vh / 2;
                var soff = Math.max(-24, Math.min(24, -scenter * 0.05));
                splitImage.style.setProperty("--img-par", soff.toFixed(1) + "px");
            }
        }
        if (factsBand) {
            var fr = factsBand.getBoundingClientRect();
            if (fr.bottom > -200 && fr.top < vh + 200) {
                var fcenter = fr.top + fr.height / 2 - vh / 2;
                var foff = Math.max(-16, Math.min(16, fcenter * 0.05));
                factsBand.style.setProperty("--par-facts", foff.toFixed(1) + "px");
            }
        }
    }

    function syncParallax() {
        parallaxOn = !reduceMotion && parallaxMQ.matches;
        if (!parallaxOn) clearParallax();
        else updateParallax(window.scrollY || window.pageYOffset);
    }
    if (parallaxMQ.addEventListener) parallaxMQ.addEventListener("change", syncParallax);
    else if (parallaxMQ.addListener) parallaxMQ.addListener(syncParallax);

    /* ---------- Mobile navigation ---------- */
    var toggle = document.querySelector(".navbar-toggle");
    if (toggle) {
        toggle.addEventListener("click", function () {
            var open = body.classList.toggle("nav-open");
            toggle.setAttribute("aria-expanded", open ? "true" : "false");
        });
        document.querySelectorAll(".navbar-nav a").forEach(function (link) {
            link.addEventListener("click", function () {
                body.classList.remove("nav-open");
                toggle.setAttribute("aria-expanded", "false");
            });
        });
        document.addEventListener("click", function (e) {
            if (body.classList.contains("nav-open") &&
                !e.target.closest(".navbar-nav") && !e.target.closest(".navbar-toggle")) {
                body.classList.remove("nav-open");
                toggle.setAttribute("aria-expanded", "false");
            }
        });
    }

    /* ---------- To top ---------- */
    var toTop = document.querySelector(".to-top");
    if (toTop) {
        toTop.addEventListener("click", function () {
            window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
        });
    }

    /* ---------- Fade-in on scroll ---------- */
    var fadeEls = document.querySelectorAll(".fade-in-element");
    if ("IntersectionObserver" in window && !reduceMotion) {
        var fadeObs = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-visible");
                    fadeObs.unobserve(entry.target);
                }
            });
        }, { rootMargin: "0px 0px -10% 0px", threshold: 0 });
        fadeEls.forEach(function (el) { fadeObs.observe(el); });
    } else {
        fadeEls.forEach(function (el) { el.classList.add("is-visible"); });
    }

    /* ---------- Animated counters ---------- */
    var counters = document.querySelectorAll(".fact-number[data-count]");
    function animateCount(el) {
        var target = parseInt(el.getAttribute("data-count"), 10) || 0;
        if (reduceMotion) { el.textContent = target; return; }
        var start = null;
        var duration = 1800;
        function step(ts) {
            if (!start) start = ts;
            var p = Math.min((ts - start) / duration, 1);
            var eased = 1 - Math.pow(1 - p, 3);
            el.textContent = Math.round(target * eased);
            if (p < 1) window.requestAnimationFrame(step);
        }
        window.requestAnimationFrame(step);
    }
    if ("IntersectionObserver" in window) {
        var countObs = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    animateCount(entry.target);
                    countObs.unobserve(entry.target);
                }
            });
        }, { threshold: 0.5 });
        counters.forEach(function (el) { countObs.observe(el); });
    } else {
        counters.forEach(animateCount);
    }

    /* ---------- Skill bars ---------- */
    var skillLines = document.querySelectorAll(".skill-line i[data-width]");
    if ("IntersectionObserver" in window) {
        var skillObs = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.style.width = entry.target.getAttribute("data-width") + "%";
                    skillObs.unobserve(entry.target);
                }
            });
        }, { threshold: 0.4 });
        skillLines.forEach(function (el) { skillObs.observe(el); });
    } else {
        skillLines.forEach(function (el) { el.style.width = el.getAttribute("data-width") + "%"; });
    }

    /* ---------- Testimonial / hadith slider ---------- */
    var stage = document.querySelector(".testimonial-stage");
    if (stage) {
        var slides = Array.prototype.slice.call(stage.querySelectorAll(".testimonial-slide"));
        var dotsWrap = document.querySelector(".testimonial-dots");
        var current = 0;
        var timer = null;
        function showSlide(n) {
            current = (n + slides.length) % slides.length;
            slides.forEach(function (s, i) { s.classList.toggle("is-active", i === current); });
            if (dotsWrap) {
                Array.prototype.forEach.call(dotsWrap.children, function (d, i) {
                    d.classList.toggle("is-active", i === current);
                });
            }
        }
        function startAuto() {
            if (reduceMotion) return;
            stopAuto();
            timer = setInterval(function () { showSlide(current + 1); }, 6000);
        }
        function stopAuto() { if (timer) clearInterval(timer); }
        if (dotsWrap) {
            slides.forEach(function (_, i) {
                var dot = document.createElement("button");
                dot.type = "button";
                dot.setAttribute("aria-label", "Hadist " + (i + 1));
                dot.addEventListener("click", function () { showSlide(i); startAuto(); });
                dotsWrap.appendChild(dot);
            });
        }
        showSlide(0);
        startAuto();
        stage.addEventListener("mouseenter", stopAuto);
        stage.addEventListener("mouseleave", startAuto);
    }

    /* ---------- News carousel ---------- */
    var carousel = document.querySelector(".news-carousel");
    if (carousel) {
        var track = carousel.querySelector(".news-track");
        var cards = track ? Array.prototype.slice.call(track.children) : [];
        var prevBtn = document.querySelector(".carousel-nav .car-prev");
        var nextBtn = document.querySelector(".carousel-nav .car-next");
        var index = 0;
        function visibleCount() {
            var w = window.innerWidth;
            if (w <= 640) return 1;
            if (w <= 1024) return 2;
            return 3;
        }
        function maxIndex() { return Math.max(0, cards.length - visibleCount()); }
        function cardStep() {
            if (!cards.length) return 0;
            var gap = parseFloat(window.getComputedStyle(track).columnGap || window.getComputedStyle(track).gap) || 0;
            return cards[0].getBoundingClientRect().width + gap;
        }
        function render() {
            index = Math.min(Math.max(index, 0), maxIndex());
            track.style.transform = "translateX(" + (-index * cardStep()) + "px)";
            if (prevBtn) prevBtn.disabled = index <= 0;
            if (nextBtn) nextBtn.disabled = index >= maxIndex();
        }
        if (prevBtn) prevBtn.addEventListener("click", function () { index--; render(); });
        if (nextBtn) nextBtn.addEventListener("click", function () { index++; render(); });
        window.addEventListener("resize", render);
        render();
        setTimeout(render, 900);
    }

    /* ---------- Fullscreen modals ---------- */
    var openModal = null;
    function lockScroll() { body.classList.add("modal-open"); }
    function unlockScroll() { body.classList.remove("modal-open"); }
    document.querySelectorAll("[data-modal-target]").forEach(function (trigger) {
        trigger.addEventListener("click", function (e) {
            e.preventDefault();
            var modal = document.getElementById(trigger.getAttribute("data-modal-target"));
            if (!modal) return;
            modal.classList.add("is-open");
            modal.setAttribute("aria-hidden", "false");
            lockScroll();
            openModal = modal;
            var closeBtn = modal.querySelector(".close-modal");
            if (closeBtn) closeBtn.focus();
        });
    });
    function closeModal(modal) {
        if (!modal) return;
        modal.classList.remove("is-open");
        modal.setAttribute("aria-hidden", "true");
        unlockScroll();
        openModal = null;
    }
    document.querySelectorAll(".modal .close-modal").forEach(function (btn) {
        btn.addEventListener("click", function () { closeModal(btn.closest(".modal")); });
    });

    /* ---------- Lightbox ---------- */
    var lightbox = document.querySelector(".lightbox");
    var lbItems = [];
    var lbIndex = 0;
    function collectGroup(group) {
        return Array.prototype.slice.call(document.querySelectorAll('[data-lightbox="' + group + '"]'));
    }
    function openLightbox(item) {
        var group = item.getAttribute("data-lightbox");
        lbItems = collectGroup(group);
        lbIndex = lbItems.indexOf(item);
        renderLightbox();
        lightbox.classList.add("is-open");
        body.classList.add("lightbox-open");
    }
    function renderLightbox() {
        var item = lbItems[lbIndex];
        if (!item) return;
        var img = lightbox.querySelector("img");
        var cap = lightbox.querySelector("figcaption");
        var count = lightbox.querySelector(".lb-count");
        var src = item.getAttribute("data-full") || (item.querySelector("img") ? item.querySelector("img").src : item.href);
        var caption = item.getAttribute("data-caption") || "";
        img.src = src;
        img.alt = caption;
        cap.textContent = caption;
        count.textContent = (lbIndex + 1) + " / " + lbItems.length;
    }
    function closeLightbox() {
        lightbox.classList.remove("is-open");
        body.classList.remove("lightbox-open");
    }
    function lbStep(dir) {
        lbIndex = (lbIndex + dir + lbItems.length) % lbItems.length;
        renderLightbox();
    }
    if (lightbox) {
        document.querySelectorAll("[data-lightbox]").forEach(function (item) {
            item.addEventListener("click", function (e) {
                e.preventDefault();
                openLightbox(item);
            });
        });
        lightbox.querySelector(".lb-close").addEventListener("click", closeLightbox);
        lightbox.querySelector(".lb-prev").addEventListener("click", function () { lbStep(-1); });
        lightbox.querySelector(".lb-next").addEventListener("click", function () { lbStep(1); });
        lightbox.addEventListener("click", function (e) {
            if (e.target === lightbox) closeLightbox();
        });
    }

    /* ---------- Global keyboard ---------- */
    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") {
            if (lightbox && lightbox.classList.contains("is-open")) closeLightbox();
            else if (openModal) closeModal(openModal);
            else if (body.classList.contains("nav-open")) body.classList.remove("nav-open");
        }
        if (lightbox && lightbox.classList.contains("is-open")) {
            if (e.key === "ArrowLeft") lbStep(-1);
            if (e.key === "ArrowRight") lbStep(1);
        }
    });

    /* ---------- Share: copy link ---------- */
    document.querySelectorAll("[data-copy-link]").forEach(function (btn) {
        btn.addEventListener("click", function (e) {
            e.preventDefault();
            var url = window.location.href;
            function done() {
                var original = btn.innerHTML;
                btn.innerHTML = "&#10003;";
                btn.setAttribute("aria-label", "Tersalin");
                setTimeout(function () { btn.innerHTML = original; }, 1600);
            }
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(url).then(done).catch(done);
            } else {
                var tmp = document.createElement("textarea");
                tmp.value = url; document.body.appendChild(tmp);
                tmp.select();
                try { document.execCommand("copy"); } catch (err) {}
                document.body.removeChild(tmp);
                done();
            }
        });
    });

    /* ---------- Contact form -> mailto ---------- */
    var form = document.querySelector(".contact-form");
    if (form) {
        form.addEventListener("submit", function (e) {
            e.preventDefault();
            var name = form.querySelector('[name="name"]').value.trim();
            var email = form.querySelector('[name="email"]').value.trim();
            var message = form.querySelector('[name="message"]').value.trim();
            var status = form.querySelector(".form-status");
            if (!name || !message) {
                if (status) status.textContent = "Mohon isi nama dan pesan terlebih dahulu.";
                return;
            }
            var subject = encodeURIComponent("Pesan dari " + name + " — Website Ukasyah");
            var bodyText = encodeURIComponent(message + "\n\n— " + name + (email ? " (" + email + ")" : ""));
            window.location.href = "mailto:ukaabtabs@gmail.com?subject=" + subject + "&body=" + bodyText;
            if (status) status.textContent = "Membuka aplikasi email… Terima kasih, " + name + "!";
        });
    }

    /* ---------- Custom cursor: electric plasma trail (canvas) ---------- */
    var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (finePointer && !reduceMotion) {
        var canvas = document.createElement("canvas");
        canvas.className = "plasma-canvas";
        canvas.setAttribute("aria-hidden", "true");
        body.appendChild(canvas);
        var ctx = canvas.getContext("2d");

        var cursorDot = document.createElement("div");
        var cursorRing = document.createElement("div");
        cursorDot.className = "cursor-dot";
        cursorRing.className = "cursor-ring";
        cursorDot.setAttribute("aria-hidden", "true");
        cursorRing.setAttribute("aria-hidden", "true");
        body.appendChild(cursorRing);
        body.appendChild(cursorDot);
        document.documentElement.classList.add("has-plasma");
        body.classList.add("is-cursor-hidden");

        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var W = 0, H = 0;
        function sizeCanvas() {
            W = window.innerWidth; H = window.innerHeight;
            canvas.width = Math.round(W * dpr);
            canvas.height = Math.round(H * dpr);
            canvas.style.width = W + "px";
            canvas.style.height = H + "px";
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        sizeCanvas();
        window.addEventListener("resize", sizeCanvas);

        var mouseX = W / 2, mouseY = H / 2;
        var ringX = mouseX, ringY = mouseY;
        var lastX = mouseX, lastY = mouseY;
        var points = [];
        var sparks = [];
        var lastMove = 0;
        var hovering = false;
        var lastT = performance.now();
        var LIFE = 620;
        var moved = false;

        function isDark() { return document.documentElement.getAttribute("data-theme") === "dark"; }

        function pushPoint(x, y, speed) {
            var now = performance.now();
            points.push({ x: x, y: y, t: now, s: speed });
            if (points.length > 80) points.shift();
        }

        function spawnSparks() {
            for (var i = 0; i < 16; i++) {
                var a = Math.random() * Math.PI * 2;
                var v = 1.2 + Math.random() * 5.5;
                sparks.push({
                    x: mouseX, y: mouseY,
                    vx: Math.cos(a) * v, vy: Math.sin(a) * v,
                    t: performance.now()
                });
            }
        }

        document.addEventListener("mousemove", function (e) {
            var now = performance.now();
            var dx = e.clientX - lastX, dy = e.clientY - lastY;
            var speed = Math.min(Math.sqrt(dx * dx + dy * dy), 60);
            if (speed > 1.2) pushPoint(e.clientX, e.clientY, speed);
            lastX = e.clientX; lastY = e.clientY;
            mouseX = e.clientX; mouseY = e.clientY;
            lastMove = now;
            cursorDot.style.transform = "translate(" + mouseX + "px," + mouseY + "px) translate(-50%,-50%)";
            if (!moved) { moved = true; body.classList.remove("is-cursor-hidden"); }
        }, { passive: true });

        var hoverSel = "a, button, [data-lightbox], input, textarea, select, .foto-item, .karya-cover, .work-box, .service-cell";
        document.addEventListener("mouseover", function (e) {
            var t = e.target.closest(hoverSel);
            if (t && !(e.relatedTarget && t.contains(e.relatedTarget))) { hovering = true; body.classList.add("is-cursor-hover"); }
        });
        document.addEventListener("mouseout", function (e) {
            var t = e.target.closest(hoverSel);
            if (t && !(e.relatedTarget && t.contains(e.relatedTarget))) { hovering = false; body.classList.remove("is-cursor-hover"); }
        });
        document.addEventListener("mousedown", function () {
            body.classList.add("is-cursor-down");
            spawnSparks();
        });
        document.addEventListener("mouseup", function () { body.classList.remove("is-cursor-down"); });
        document.addEventListener("mouseleave", function () { body.classList.add("is-cursor-hidden"); });
        document.addEventListener("mouseenter", function () { if (moved) body.classList.remove("is-cursor-hidden"); });

        function frame(now) {
            lastT = now;
            ringX += (mouseX - ringX) * 0.18;
            ringY += (mouseY - ringY) * 0.18;
            cursorRing.style.transform = "translate(" + ringX.toFixed(1) + "px," + ringY.toFixed(1) + "px) translate(-50%,-50%)";

            while (points.length && now - points[0].t > LIFE) points.shift();
            sparks = sparks.filter(function (p) { return now - p.t < 520; });

            ctx.clearRect(0, 0, W, H);
            var dark = isDark();
            var intensity = hovering ? 1.5 : 1;

            if (points.length > 1) {
                var wob = [];
                var n = points.length;
                for (var i = 0; i < n; i++) {
                    var k = 1 - (now - points[i].t) / LIFE;
                    if (k <= 0) continue;
                    var prev = points[i > 0 ? i - 1 : 0];
                    var next = points[i < n - 1 ? i + 1 : n - 1];
                    var dx = next.x - prev.x, dy = next.y - prev.y;
                    var len = Math.sqrt(dx * dx + dy * dy) || 1;
                    var amp = (1.1 + Math.min(points[i].s, 40) * 0.12) * intensity * k;
                    var off = (Math.sin(now * 0.017 + i * 0.62) + Math.sin(now * 0.052 + i * 1.9) * 0.35) * amp;
                    wob.push({
                        x: points[i].x - (dy / len) * off,
                        y: points[i].y + (dx / len) * off,
                        k: k
                    });
                }
                ctx.lineCap = "round";
                ctx.lineJoin = "round";
                for (var j = 1; j < wob.length; j++) {
                    var a = wob[j - 1], b = wob[j];
                    var kk = (a.k + b.k) * 0.5;
                    /* outer plasma halo */
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.lineTo(b.x, b.y);
                    ctx.strokeStyle = "rgba(235,255,0," + (0.10 * kk * intensity).toFixed(3) + ")";
                    ctx.lineWidth = 7.5 * kk + 1.4;
                    ctx.stroke();
                    /* electric body */
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.lineTo(b.x, b.y);
                    ctx.strokeStyle = "rgba(235,255,0," + (0.82 * kk).toFixed(3) + ")";
                    ctx.lineWidth = 1.7 * kk + 0.5;
                    ctx.stroke();
                    /* hot core */
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.lineTo(b.x, b.y);
                    ctx.strokeStyle = "rgba(255,255,248," + (0.85 * kk).toFixed(3) + ")";
                    ctx.lineWidth = 0.9;
                    ctx.stroke();
                }
            }

            /* live glow under the pointer */
            if (moved && !body.classList.contains("is-cursor-hidden")) {
                var r = (hovering ? 46 : 30) + Math.sin(now * 0.006) * 3;
                var g = ctx.createRadialGradient(mouseX, mouseY, 0, mouseX, mouseY, r);
                g.addColorStop(0, "rgba(235,255,0," + (dark ? 0.22 : 0.13) + ")");
                g.addColorStop(0.55, "rgba(235,255,0," + (dark ? 0.07 : 0.04) + ")");
                g.addColorStop(1, "rgba(235,255,0,0)");
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(mouseX, mouseY, r, 0, Math.PI * 2);
                ctx.fill();
            }

            /* click sparks */
            for (var s = 0; s < sparks.length; s++) {
                var p = sparks[s];
                var life = 1 - (now - p.t) / 520;
                var px = p.x + p.vx * (1 - life) * 14;
                var py = p.y + p.vy * (1 - life) * 14;
                ctx.beginPath();
                ctx.arc(px, py, 1.2 * life + 0.3, 0, Math.PI * 2);
                ctx.fillStyle = "rgba(235,255,0," + (0.9 * life).toFixed(3) + ")";
                ctx.fill();
            }

            window.requestAnimationFrame(frame);
        }
        window.requestAnimationFrame(frame);
    }

    /* Initial paint */
    onScroll();
})();