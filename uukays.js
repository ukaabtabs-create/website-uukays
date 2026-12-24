/* ==========================================================================
   UKASYAH 'ABDURROHMAN — Legendo-style behaviors (vanilla JS, shared)
   ========================================================================== */
(function () {
    "use strict";

    var body = document.body;

    /* Older browsers may not expose matchMedia or requestAnimationFrame. */
    function safeMatchMedia(query) {
        if (typeof window.matchMedia === "function") return window.matchMedia(query);
        return {
            matches: false,
            addEventListener: function () {},
            removeEventListener: function () {},
            addListener: function () {},
            removeListener: function () {}
        };
    }
    /* Keep a continuous animation timeline across clock source changes. */
    var lastAnimationTime = 0;
    var lastClockSample = null;
    var lastClockSource = null;
    function animationClockNow() {
        var sample = Date.now();
        var source = "date";
        try {
            if (window.performance && typeof window.performance.now === "function") {
                var perfSample = window.performance.now();
                if (typeof perfSample === "number" && isFinite(perfSample)) {
                    sample = perfSample;
                    source = "performance";
                }
            }
        } catch (err) {}
        if (lastClockSample !== null && source === lastClockSource) {
            lastAnimationTime += Math.max(0, sample - lastClockSample);
        }
        lastClockSample = sample;
        lastClockSource = source;
        return lastAnimationTime;
    }
    var nativeRequestFrame = window.requestAnimationFrame;
    /* Use the same clock for frame callbacks and animation start times, even
       when a browser exposes RAF but not Performance.now(). */
    var requestFrame = typeof nativeRequestFrame === "function" && typeof window.cancelAnimationFrame === "function"
        ? function (callback) { return nativeRequestFrame.call(window, function () { callback(animationClockNow()); }); }
        : function (callback) { return setTimeout(function () { callback(animationClockNow()); }, 16); };

    function cancelFrame(id) {
        // Match the cancellation mechanism to the scheduler actually used.
        if (typeof nativeRequestFrame === "function" && typeof window.cancelAnimationFrame === "function") {
            window.cancelAnimationFrame(id);
        } else {
            clearTimeout(id);
        }
    }
    var reduceMotion = safeMatchMedia("(prefers-reduced-motion: reduce)").matches;
    var saveData = !!(navigator.connection && navigator.connection.saveData);
    var lowPower = saveData || (navigator.deviceMemory && navigator.deviceMemory <= 2);

    /* ---------- Theme manager: light / dark ---------- */
    var THEME_KEY = "uukays-theme";
    var root = document.documentElement;
    var themeQuery = safeMatchMedia("(prefers-color-scheme: dark)");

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
            btn.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
            btn.setAttribute("title", isDark ? "Light mode" : "Dark mode");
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
        clockDateFmt = new Intl.DateTimeFormat("en-GB", {
            timeZone: "Asia/Jakarta",
            weekday: "long", day: "numeric", month: "long", year: "numeric"
        });
    } catch (err) {}

    function pad2(n) { return n < 10 ? "0" + n : "" + n; }

    function clockNow() {
        var now = new Date();
        // WIB is UTC+7 year-round, independent of the visitor's timezone.
        var wib = new Date(now.getTime() + 7 * 60 * 60 * 1000);
        var h = pad2(wib.getUTCHours());
        var m = pad2(wib.getUTCMinutes());
        var s = pad2(wib.getUTCSeconds());
        var date = "";
        if (clockTimeFmt && typeof clockTimeFmt.formatToParts === "function") {
            try {
                var bag = {};
                clockTimeFmt.formatToParts(now).forEach(function (p) { bag[p.type] = p.value; });
                h = bag.hour || h;
                m = bag.minute || m;
                s = bag.second || s;
            } catch (err) {}
        }
        if (clockDateFmt) {
            try { date = clockDateFmt.format(now); } catch (err) {}
        }
        if (!date) {
            // Keep the date visible when Intl or the Jakarta timezone is unavailable.
            var days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
            var months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
            date = days[wib.getUTCDay()] + ", " + wib.getUTCDate() + " " + months[wib.getUTCMonth()] + " " + wib.getUTCFullYear();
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
        heroClock.setAttribute("aria-label", "Local time in Purbalingga, Indonesia");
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

    /* ---------- Intro sound: once per visit, right after loading hits 100% ---------- */
    var INTRO_SRC = "hihu.mp3";
    var introDone = false;
    try { introDone = sessionStorage.getItem("uukays-intro") === "1"; } catch (e) {}
    function markIntro() { try { sessionStorage.setItem("uukays-intro", "1"); } catch (e) {} }
    var introArmed = false;
    function armIntroGesture() {
        if (introArmed) return;
        introArmed = true;
        var events = ["pointerdown", "keydown", "touchend", "click"];
        var armed = function () {
            events.forEach(function (ev) { document.removeEventListener(ev, armed, true); });
            introArmed = false;
            playIntroSound(true);
        };
        events.forEach(function (ev) { document.addEventListener(ev, armed, true); });
    }
    function playIntroSound(fromGesture) {
        if (introDone) return;
        introDone = true;
        function failed() {
            introDone = false;
            if (!fromGesture) armIntroGesture();
        }
        var pr;
        try {
            var audio = new Audio(INTRO_SRC);
            audio.volume = 0.85;
            pr = audio.play();
        } catch (err) {
            failed();
            return;
        }
        if (pr && typeof pr.then === "function") pr.then(markIntro).catch(failed);
        else markIntro();
    }

    /* ---------- Preloader: odometer counter + angled wipe ---------- */
    var preloader = document.querySelector(".preloader");
    var hasSeenLoader = false;
    try { hasSeenLoader = sessionStorage.getItem("uukays-loader-seen") === "1"; } catch (err) {}
    if (preloader && hasSeenLoader) {
        preloader.classList.add("is-complete", "is-wiping", "is-done");
        preloader.setAttribute("aria-hidden", "true");
    }
    if (preloader && !hasSeenLoader) {
        var colH = preloader.querySelector(".pre-col-h");
        var colT = preloader.querySelector(".pre-col-t");
        var colO = preloader.querySelector(".pre-col-o");
        var PRE_DURATION = 900;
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
            try { sessionStorage.setItem("uukays-loader-seen", "1"); } catch (err) {}
            setCount(100);
            preloader.classList.add("is-complete");
            setTimeout(function () { preloader.classList.add("is-wiping"); }, 250);
            setTimeout(function () { preloader.classList.add("is-done"); }, 750);
            setTimeout(playIntroSound, 800); /* loading finished and the site is revealed */
        };
        var preTick = function (now) {
            if (!preStart) preStart = now;
            var p = Math.min((now - preStart) / PRE_DURATION, 1);
            setCount(Math.floor((1 - Math.pow(1 - p, 3)) * 99));
            if (p < 1) requestFrame(preTick);
            else finishPreloader();
        };
        if (reduceMotion) {
            setTimeout(finishPreloader, 150);
        } else {
            requestFrame(preTick);
            setTimeout(finishPreloader, 1600);
        }
    } else {
        /* first page of the visit has no preloader: play once the page has loaded */
        if (document.readyState === "complete") setTimeout(playIntroSound, 400);
        else window.addEventListener("load", function () { setTimeout(playIntroSound, 400); });
    }

    /* ---------- Frame borders slide in ---------- */
    setTimeout(function () {
        var borders = document.querySelectorAll(".frame-border.pos-off");
        for (var i = 0; i < borders.length; i++) borders[i].classList.remove("pos-off");
    }, 350);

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
        if (!ticking) { requestFrame(onScroll); ticking = true; }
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
    var parallaxMQ = safeMatchMedia("(min-width: 881px)");
    var smallMQ = safeMatchMedia("(max-width: 880px)");
    function mFactor() { return smallMQ.matches ? 0.55 : 1; }
    var parallaxOn = !reduceMotion && !lowPower;
    var heroSection = document.querySelector(".upper-page");
    var parImages = Array.prototype.slice.call(document.querySelectorAll(
        ".about-images img, .work-box img, .news-image img, .karya-cover img, .foto-item img"
    ));
    var parMetrics = [];
    var splitImage = document.querySelector(".split-image");
    var factsBand = document.querySelector(".facts");

    function parLimit(el) {
        if (el.closest(".foto-item")) return 10 * mFactor();
        return 18 * mFactor();
    }

    function parSpeed(el) {
        if (el.classList.contains("img-1")) return 0.03;
        if (el.classList.contains("img-2")) return 0.06;
        if (el.classList.contains("img-3")) return 0.042;
        return 0.07;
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

    function measureParallax() {
        if (!parallaxOn) return;
        var y = window.scrollY || window.pageYOffset;
        parMetrics = parImages.map(function (el) {
            var rect = el.getBoundingClientRect();
            return { el: el, top: rect.top + y, height: rect.height };
        });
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
        for (var i = 0; i < parMetrics.length; i++) {
            var metric = parMetrics[i];
            var img = metric.el;
            var top = metric.top - y;
            if (top + metric.height < -160 || top > vh + 160) continue;
            var center = top + metric.height / 2 - vh / 2;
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
        parallaxOn = !reduceMotion && !lowPower;
        if (!parallaxOn) clearParallax();
        else { measureParallax(); updateParallax(window.scrollY || window.pageYOffset); }
    }
    if (parallaxMQ.addEventListener) parallaxMQ.addEventListener("change", syncParallax);
    else if (parallaxMQ.addListener) parallaxMQ.addListener(syncParallax);
    window.addEventListener("load", function () { if (parallaxOn) measureParallax(); });
    var parallaxResizeTick = false;
    window.addEventListener("resize", function () {
        if (parallaxResizeTick) return;
        parallaxResizeTick = true;
        requestFrame(function () {
            if (parallaxOn) measureParallax();
            parallaxResizeTick = false;
        });
    }, { passive: true });

    /* ---------- Mobile navigation ---------- */
    var toggle = document.querySelector(".navbar-toggle");
    function setNavOpen(open) {
        body.classList.toggle("nav-open", open);
        if (toggle) {
            toggle.setAttribute("aria-expanded", open ? "true" : "false");
            toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
        }
    }
    if (toggle) {
        toggle.addEventListener("click", function () {
            setNavOpen(!body.classList.contains("nav-open"));
        });
        document.querySelectorAll(".navbar-nav a").forEach(function (link) {
            link.addEventListener("click", function () { setNavOpen(false); });
        });
        document.addEventListener("click", function (e) {
            if (body.classList.contains("nav-open") &&
                !e.target.closest(".navbar-nav") && !e.target.closest(".navbar-toggle")) {
                setNavOpen(false);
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
    fadeEls.forEach(function (el) {
        if (!el.parentElement) return;
        var siblings = Array.prototype.slice.call(el.parentElement.querySelectorAll(":scope > .fade-in-element"));
        var order = siblings.indexOf(el);
        if (order > 0) el.style.setProperty("--reveal-delay", Math.min(order, 4) * 60 + "ms");
    });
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
            if (p < 1) requestFrame(step);
        }
        requestFrame(step);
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
                dot.setAttribute("aria-label", "Hadith " + (i + 1));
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
    var modalReturnFocus = null;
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
            modalReturnFocus = trigger;
            var closeBtn = modal.querySelector(".close-modal");
            if (closeBtn) requestFrame(function () {
                if (openModal === modal) closeBtn.focus();
            });
        });
    });
    function closeModal(modal) {
        if (!modal) return;
        modal.classList.remove("is-open");
        modal.setAttribute("aria-hidden", "true");
        unlockScroll();
        openModal = null;
        if (modalReturnFocus && typeof modalReturnFocus.focus === "function") modalReturnFocus.focus();
        modalReturnFocus = null;
    }
    document.querySelectorAll(".modal .close-modal").forEach(function (btn) {
        btn.addEventListener("click", function () { closeModal(btn.closest(".modal")); });
    });

    /* ---------- Keyboard skip link ---------- */
    var skipLink = document.querySelector('a.skip-link[href="#main-content"]');
    var mainContent = document.getElementById("main-content");
    if (skipLink && mainContent) {
        if (!mainContent.hasAttribute("tabindex")) mainContent.setAttribute("tabindex", "-1");
        skipLink.addEventListener("click", function () { mainContent.focus(); });
    }

    /* ---------- Lightbox ---------- */
    var lightbox = document.querySelector(".lightbox");
    if (lightbox) {
        var liveCount = lightbox.querySelector(".lb-count");
        if (liveCount) {
            liveCount.setAttribute("role", "status");
            liveCount.setAttribute("aria-live", "polite");
            liveCount.setAttribute("aria-atomic", "true");
        }
    }
    var lbItems = [];
    var lbIndex = 0;
    var lbReturnFocus = null;
    function collectGroup(group) {
        return Array.prototype.slice.call(document.querySelectorAll('[data-lightbox="' + group + '"]'));
    }
    function openLightbox(item) {
        var group = item.getAttribute("data-lightbox");
        lbItems = collectGroup(group);
        lbIndex = lbItems.indexOf(item);
        lbReturnFocus = item;
        renderLightbox();
        lightbox.classList.add("is-open");
        lightbox.setAttribute("aria-hidden", "false");
        body.classList.add("lightbox-open");
        var closeButton = lightbox.querySelector(".lb-close");
        if (closeButton) closeButton.focus();
    }
    function renderLightbox() {
        var item = lbItems[lbIndex];
        if (!item) return;
        var img = lightbox.querySelector("img");
        var cap = lightbox.querySelector("figcaption");
        var count = lightbox.querySelector(".lb-count");
        var src = item.getAttribute("data-full") || (item.tagName === "A" ? item.href : (item.querySelector("img") ? item.querySelector("img").src : ""));
        var caption = item.getAttribute("data-caption") || "";
        img.src = src;
        img.alt = caption;
        cap.textContent = caption;
        count.textContent = (lbIndex + 1) + " / " + lbItems.length;
    }
    function closeLightbox() {
        lightbox.classList.remove("is-open");
        lightbox.setAttribute("aria-hidden", "true");
        body.classList.remove("lightbox-open");
        if (lbReturnFocus && typeof lbReturnFocus.focus === "function") lbReturnFocus.focus();
        lbReturnFocus = null;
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
        var closeLightboxButton = lightbox.querySelector(".lb-close");
        if (closeLightboxButton) closeLightboxButton.addEventListener("click", closeLightbox);
        var prevLightboxButton = lightbox.querySelector(".lb-prev");
        var nextLightboxButton = lightbox.querySelector(".lb-next");
        if (prevLightboxButton) prevLightboxButton.addEventListener("click", function () { lbStep(-1); });
        if (nextLightboxButton) nextLightboxButton.addEventListener("click", function () { lbStep(1); });
        lightbox.addEventListener("click", function (e) {
            if (e.target === lightbox) closeLightbox();
        });
    }

    /* ---------- Global keyboard ---------- */
    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") {
            if (lightbox && lightbox.classList.contains("is-open")) closeLightbox();
            else if (openModal) closeModal(openModal);
            else if (body.classList.contains("nav-open")) {
                setNavOpen(false);
                if (toggle) toggle.focus();
            }
        }
        if (openModal && e.key === "Tab") {
            var modalFocusables = Array.prototype.slice.call(openModal.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'));
            if (modalFocusables.length) {
                var modalFirst = modalFocusables[0], modalLast = modalFocusables[modalFocusables.length - 1];
                if (e.shiftKey && document.activeElement === modalFirst) { e.preventDefault(); modalLast.focus(); }
                else if (!e.shiftKey && document.activeElement === modalLast) { e.preventDefault(); modalFirst.focus(); }
            }
        }
        if (lightbox && lightbox.classList.contains("is-open")) {
            if (e.key === "ArrowLeft") { e.preventDefault(); lbStep(-1); }
            if (e.key === "ArrowRight") { e.preventDefault(); lbStep(1); }
            if (e.key === "Tab") {
                var focusable = Array.prototype.slice.call(lightbox.querySelectorAll('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'));
                if (focusable.length) {
                    var first = focusable[0], last = focusable[focusable.length - 1];
                    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
                    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
                }
            }
        }
    });

    /* ---------- Share: copy link ---------- */
    document.querySelectorAll("[data-copy-link]").forEach(function (btn) {
        btn.addEventListener("click", function (e) {
            e.preventDefault();
            var url = window.location.href;
            var original = btn.innerHTML;
            var originalLabel = btn.getAttribute("aria-label");
            var resetTimer;
            function feedback(success) {
                clearTimeout(resetTimer);
                btn.innerHTML = success ? "&#10003;" : "!";
                btn.setAttribute("aria-label", success ? "Link copied" : "Could not copy link");
                resetTimer = setTimeout(function () {
                    btn.innerHTML = original;
                    if (originalLabel === null) btn.removeAttribute("aria-label");
                    else btn.setAttribute("aria-label", originalLabel);
                }, 1600);
            }
            function fallbackCopy() {
                var tmp = document.createElement("textarea");
                tmp.value = url;
                tmp.setAttribute("readonly", "");
                tmp.style.position = "fixed";
                tmp.style.opacity = "0";
                document.body.appendChild(tmp);
                tmp.select();
                var copied = false;
                try { copied = document.execCommand("copy"); } catch (err) {}
                document.body.removeChild(tmp);
                btn.focus();
                feedback(copied);
            }
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(url).then(function () { feedback(true); }).catch(fallbackCopy);
            } else {
                fallbackCopy();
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
                if (status) status.textContent = "Please enter your name and message first.";
                return;
            }
            var emailField = form.querySelector('[name="email"]');
            if (email && !emailField.validity.valid) {
                if (status) status.textContent = "Please enter a valid email address or leave it blank.";
                emailField.focus();
                return;
            }
            var subject = encodeURIComponent("Message from " + name + " — Ukasyah's Website");
            var bodyText = encodeURIComponent(message + "\n\n— " + name + (email ? " (" + email + ")" : ""));
            window.location.href = "mailto:ukaabtabs@gmail.com?subject=" + subject + "&body=" + bodyText;
            if (status) status.textContent = "Opening your email app… Thank you, " + name + "!";
        });
    }

    /* ---------- Custom cursor: electric plasma trail (canvas) ---------- */
    var finePointer = safeMatchMedia("(hover: hover) and (pointer: fine)").matches;
    if (finePointer && !reduceMotion && !lowPower) {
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

        var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        var W = 0, H = 0;
        var mouseX = 0, mouseY = 0;
        var ringX = 0, ringY = 0;
        var lastX = 0, lastY = 0;
        var points = [];
        var sparks = [];
        var lastMove = 0;
        var lastFrame = 0;
        var raf = 0;
        var hovering = false;
        var moved = false;
        var LIFE = 520;

        function scheduleFrame() {
            if (!raf && !document.hidden) raf = requestFrame(frame);
        }

        function sizeCanvas() {
            W = window.innerWidth;
            H = window.innerHeight;
            canvas.width = Math.round(W * dpr);
            canvas.height = Math.round(H * dpr);
            canvas.style.width = W + "px";
            canvas.style.height = H + "px";
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            scheduleFrame();
        }

        function isDark() { return document.documentElement.getAttribute("data-theme") === "dark"; }

        function pushPoint(x, y, speed) {
            var now = animationClockNow();
            points.push({ x: x, y: y, t: now, s: speed });
            if (points.length > 56) points.shift();
        }

        function spawnSparks() {
            for (var i = 0; i < 10; i++) {
                var a = Math.random() * Math.PI * 2;
                var v = 1.2 + Math.random() * 5.5;
                sparks.push({
                    x: mouseX, y: mouseY,
                    vx: Math.cos(a) * v, vy: Math.sin(a) * v,
                    t: animationClockNow()
                });
            }
        }

        document.addEventListener("mousemove", function (e) {
            var now = animationClockNow();
            var dx = e.clientX - lastX, dy = e.clientY - lastY;
            var speed = Math.min(Math.sqrt(dx * dx + dy * dy), 60);
            if (speed > 1.2) pushPoint(e.clientX, e.clientY, speed);
            lastX = e.clientX;
            lastY = e.clientY;
            mouseX = e.clientX;
            mouseY = e.clientY;
            lastMove = now;
            cursorDot.style.transform = "translate(" + mouseX + "px," + mouseY + "px) translate(-50%,-50%)";
            if (!moved) {
                moved = true;
                ringX = mouseX;
                ringY = mouseY;
                body.classList.remove("is-cursor-hidden");
            }
            scheduleFrame();
        }, { passive: true });

        var hoverSel = "a, button, [data-lightbox], input, textarea, select, .foto-item, .karya-cover, .work-box, .service-cell";
        document.addEventListener("mouseover", function (e) {
            var t = e.target.closest(hoverSel);
            if (t && !(e.relatedTarget && t.contains(e.relatedTarget))) {
                hovering = true;
                body.classList.add("is-cursor-hover");
                scheduleFrame();
            }
        });
        document.addEventListener("mouseout", function (e) {
            var t = e.target.closest(hoverSel);
            if (t && !(e.relatedTarget && t.contains(e.relatedTarget))) {
                hovering = false;
                body.classList.remove("is-cursor-hover");
                scheduleFrame();
            }
        });
        document.addEventListener("mousedown", function () {
            body.classList.add("is-cursor-down");
            spawnSparks();
            scheduleFrame();
        });
        document.addEventListener("mouseup", function () { body.classList.remove("is-cursor-down"); });
        document.addEventListener("mouseleave", function () {
            body.classList.add("is-cursor-hidden");
            if (raf) cancelFrame(raf);
            raf = 0;
            ctx.clearRect(0, 0, W, H);
        });
        document.addEventListener("mouseenter", function () {
            if (moved) body.classList.remove("is-cursor-hidden");
            scheduleFrame();
        });
        document.addEventListener("visibilitychange", function () {
            if (document.hidden) {
                if (raf) cancelFrame(raf);
                raf = 0;
                ctx.clearRect(0, 0, W, H);
            } else {
                scheduleFrame();
            }
        });

        function frame(now) {
            raf = 0;
            if (now - lastFrame < 20) {
                scheduleFrame();
                return;
            }
            lastFrame = now;
            ringX += (mouseX - ringX) * 0.22;
            ringY += (mouseY - ringY) * 0.22;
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
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.lineTo(b.x, b.y);
                    ctx.strokeStyle = "rgba(251,226,61," + (0.10 * kk * intensity).toFixed(3) + ")";
                    ctx.lineWidth = 7.5 * kk + 1.4;
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.lineTo(b.x, b.y);
                    ctx.strokeStyle = "rgba(251,226,61," + (0.82 * kk).toFixed(3) + ")";
                    ctx.lineWidth = 1.7 * kk + 0.5;
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.lineTo(b.x, b.y);
                    ctx.strokeStyle = "rgba(255,255,248," + (0.85 * kk).toFixed(3) + ")";
                    ctx.lineWidth = 0.9;
                    ctx.stroke();
                }
            }

            if (moved && !body.classList.contains("is-cursor-hidden")) {
                var r = (hovering ? 46 : 30) + Math.sin(now * 0.006) * 3;
                var g = ctx.createRadialGradient(mouseX, mouseY, 0, mouseX, mouseY, r);
                g.addColorStop(0, "rgba(251,226,61," + (dark ? 0.22 : 0.13) + ")");
                g.addColorStop(0.55, "rgba(251,226,61," + (dark ? 0.07 : 0.04) + ")");
                g.addColorStop(1, "rgba(251,226,61,0)");
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(mouseX, mouseY, r, 0, Math.PI * 2);
                ctx.fill();
            }

            for (var s = 0; s < sparks.length; s++) {
                var p = sparks[s];
                var life = 1 - (now - p.t) / 520;
                var px = p.x + p.vx * (1 - life) * 14;
                var py = p.y + p.vy * (1 - life) * 14;
                ctx.beginPath();
                ctx.arc(px, py, 1.2 * life + 0.3, 0, Math.PI * 2);
                ctx.fillStyle = "rgba(251,226,61," + (0.9 * life).toFixed(3) + ")";
                ctx.fill();
            }

            var ringMoving = Math.abs(mouseX - ringX) + Math.abs(mouseY - ringY) > 0.25;
            if (points.length || sparks.length || ringMoving || now - lastMove < 100) scheduleFrame();
        }

        sizeCanvas();
        window.addEventListener("resize", sizeCanvas, { passive: true });
    }


    /* ==========================================================================
       FX LAYER — hover + parallax on every element (pairs with uukays-v2.css)
       ========================================================================== */
    (function fxLayer() {
        var fine = safeMatchMedia("(hover: hover) and (pointer: fine)").matches;
        var canTranslate = !!(window.CSS && CSS.supports && CSS.supports("translate", "0 1px"));
        function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
        function lerp(a, b, t) { return a + (b - a) * t; }
        function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
        var raf = requestFrame;

        /* ---- 1. Hero title: split into letters (entrance + hover) ---- */
        var heroTitleEl = document.querySelector(".home-page-title");
        function splitChars(node, state) {
            Array.prototype.slice.call(node.childNodes).forEach(function (child) {
                if (child.nodeType === 3) {
                    var frag = document.createDocumentFragment();
                    child.nodeValue.split(/(\s+)/).forEach(function (part) {
                        if (!part) return;
                        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
                        var w = document.createElement("span");
                        w.className = "fx-word";
                        w.setAttribute("aria-hidden", "true");
                        Array.from(part).forEach(function (ch) {
                            var c = document.createElement("span");
                            c.className = "fx-char";
                            c.style.setProperty("--i", state.i++);
                            c.textContent = ch;
                            w.appendChild(c);
                        });
                        frag.appendChild(w);
                    });
                    child.parentNode.replaceChild(frag, child);
                } else if (child.nodeType === 1 && child.tagName !== "BR") {
                    splitChars(child, state);
                }
            });
        }
        if (heroTitleEl && !reduceMotion) {
            heroTitleEl.setAttribute("aria-label", heroTitleEl.textContent.replace(/\s+/g, " ").trim());
            splitChars(heroTitleEl, { i: 0 });
        }

        /* ---- 2. Section headings: masked word reveal ---- */
        function splitWords(node, state) {
            Array.prototype.slice.call(node.childNodes).forEach(function (child) {
                if (child.nodeType === 3) {
                    var frag = document.createDocumentFragment();
                    child.nodeValue.split(/(\s+)/).forEach(function (part) {
                        if (!part) return;
                        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
                        var o = document.createElement("span");
                        o.className = "fx-w";
                        o.setAttribute("aria-hidden", "true");
                        o.style.setProperty("--i", state.i++);
                        var inner = document.createElement("span");
                        inner.textContent = part;
                        o.appendChild(inner);
                        frag.appendChild(o);
                    });
                    child.parentNode.replaceChild(frag, child);
                } else if (child.nodeType === 1 && child.tagName !== "BR") {
                    splitWords(child, state);
                }
            });
        }
        var headings = $all(".section-heading");
        if (!reduceMotion) {
            headings.forEach(function (h) {
                h.setAttribute("aria-label", h.textContent.replace(/\s+/g, " ").trim());
                splitWords(h, { i: 0 });
            });
            if ("IntersectionObserver" in window) {
                var headObs = new IntersectionObserver(function (entries) {
                    entries.forEach(function (en) {
                        if (en.isIntersecting) { en.target.classList.add("fx-split-in"); headObs.unobserve(en.target); }
                    });
                }, { rootMargin: "0px 0px -12% 0px", threshold: 0 });
                headings.forEach(function (h) { headObs.observe(h); });
            } else {
                headings.forEach(function (h) { h.classList.add("fx-split-in"); });
            }
        }

        /* ---- 3. Generic depth parallax (CSS `translate`, never fights transforms) ---- */
        var parItems = [];
        function addPar(sel, speed, mode, lim, scope) {
            $all(sel, scope).forEach(function (el, i) {
                var sp = Array.isArray(speed) ? speed[i % speed.length] : speed;
                parItems.push({ el: el, speed: sp, mode: mode || "center", lim: lim || 90, mid: 0 });
            });
        }
        if (canTranslate && !reduceMotion) {
            addPar(".section-subheading", 0.035);
            addPar(".section-heading", -0.05);
            addPar(".section-text", 0.03);
            addPar(".enllax-all", 0.16, "center", 160);
            addPar(".about-text-col", 0.035);
            addPar(".about-images", -0.04);
            addPar(".profile-photo-col", -0.05);
            addPar(".profile-data", 0.025);
            addPar(".contact-info", 0.04);
            addPar(".contact-form", -0.03);
            addPar(".split-panel", 0.03);
            addPar(".hadist-number", -0.09, "center", 26);
            addPar(".quote-icon", 0.1, "center", 40);
            addPar(".note-line", 0.02);
            addPar(".foot-cta", -0.035, "center", 40);
            addPar(".karya-grid .karya-card", [0, -0.06, 0.035], "center", 50);
            addPar(".news-grid .news-card", [0, -0.05], "center", 50);
            addPar(".facts .fact-item", [-0.05, 0.03, -0.02, 0.06], "center", 40);
            /* hero children: layered by scroll distance */
            addPar(".upper-page .hero-sub", 0.02, "scroll", 60);
            addPar(".upper-page .home-page-title", -0.04, "scroll", 80);
            addPar(".upper-page .hero-desc", 0.09, "scroll", 120);
            addPar(".upper-page .hero-clock", 0.05, "scroll", 80);
            addPar(".upper-page .hero-actions", 0.12, "scroll", 140);
        }

        function measureFx() {
            if (!parItems.length) return;
            var y = window.scrollY || window.pageYOffset;
            parItems.forEach(function (it) { it.el.style.translate = "none"; });
            parItems.forEach(function (it) {
                var r = it.el.getBoundingClientRect();
                it.mid = r.top + y + r.height / 2;
            });
            updateFx(y);
        }
        function updateFx(y) {
            if (!parItems.length) return;
            var vh = window.innerHeight;
            if (!parallaxOn) {
                parItems.forEach(function (it) { it.el.style.translate = "none"; });
                return;
            }
            parItems.forEach(function (it) {
                var off;
                if (it.mode === "scroll") {
                    off = Math.min(y, 900) * it.speed;
                } else {
                    var c = it.mid - y - vh / 2;
                    if (Math.abs(c) > vh * 1.1 + 240) return;
                    off = -c * it.speed;
                }
                var k = mFactor();
                off = clamp(off * k, -it.lim * k, it.lim * k);
                it.el.style.translate = "0 " + off.toFixed(1) + "px";
            });
        }

        /* ---- 4. Hero: mouse + scroll layers (glow, shapes, grid, monogram) ---- */
        var hero = document.querySelector(".upper-page");
        var heroState = null;
        if (hero && !reduceMotion && !lowPower) {
            var layer = document.createElement("div");
            layer.className = "fx-hero-layer";
            layer.setAttribute("aria-hidden", "true");
            layer.innerHTML =
                '<div class="fx-glow"></div>' +
                '<div class="fx-shape fx-s1" data-d="1.0"><i></i></div>' +
                '<div class="fx-shape fx-s2" data-d="0.6"><i></i></div>' +
                '<div class="fx-shape fx-s3" data-d="1.5"><i></i></div>' +
                '<div class="fx-shape fx-s4" data-d="0.8"><i></i></div>' +
                '<div class="fx-shape fx-s5" data-d="1.2"><i></i></div>';
            hero.insertBefore(layer, hero.firstChild);
            var glow = layer.querySelector(".fx-glow");
            var shapes = $all(".fx-shape", layer);
            heroState = { mx: 0, my: 0, tx: 0, ty: 0, gx: 0, gy: 0, gtx: 0, gty: 0, y: 0, running: false, init: false };
            var hs = heroState;
            var heroFrame = function () {
                hs.running = false;
                hs.mx = lerp(hs.mx, hs.tx, 0.08);
                hs.my = lerp(hs.my, hs.ty, 0.08);
                hs.gx = lerp(hs.gx, hs.gtx, 0.14);
                hs.gy = lerp(hs.gy, hs.gty, 0.14);
                hero.style.setProperty("--hx", hs.mx.toFixed(4));
                hero.style.setProperty("--hy", hs.my.toFixed(4));
                glow.style.setProperty("--gx", hs.gx.toFixed(1) + "px");
                glow.style.setProperty("--gy", hs.gy.toFixed(1) + "px");
                var sc = Math.min(hs.y, 900);
                shapes.forEach(function (s) {
                    var d = parseFloat(s.getAttribute("data-d")) || 1;
                    var sx = hs.mx * -70 * d;
                    var sy = hs.my * -70 * d - (parallaxOn ? sc * 0.2 * d : 0);
                    s.style.setProperty("--sx", sx.toFixed(1) + "px");
                    s.style.setProperty("--sy", sy.toFixed(1) + "px");
                });
                if (Math.abs(hs.mx - hs.tx) > 0.0005 || Math.abs(hs.my - hs.ty) > 0.0005 ||
                    Math.abs(hs.gx - hs.gtx) > 0.3 || Math.abs(hs.gy - hs.gty) > 0.3) {
                    hs.running = true; raf(heroFrame);
                }
            };
            heroState.kick = function () { if (!hs.running) { hs.running = true; raf(heroFrame); } };
            if (fine) {
                hero.addEventListener("mousemove", function (e) {
                    var r = hero.getBoundingClientRect();
                    hs.tx = (e.clientX - r.left) / r.width - 0.5;
                    hs.ty = (e.clientY - r.top) / r.height - 0.5;
                    hs.gtx = e.clientX - r.left;
                    hs.gty = e.clientY - r.top;
                    if (!hs.init) { hs.gx = hs.gtx; hs.gy = hs.gty; hs.init = true; }
                    hero.classList.add("fx-hover");
                    heroState.kick();
                });
                hero.addEventListener("mouseleave", function () {
                    hs.tx = 0; hs.ty = 0;
                    hero.classList.remove("fx-hover");
                    heroState.kick();
                });
            }
            if (!fine) {
                var touchAim = function (e) {
                    var t = e.touches && e.touches[0];
                    if (!t) return;
                    var r = hero.getBoundingClientRect();
                    hs.tx = (t.clientX - r.left) / r.width - 0.5;
                    hs.ty = (t.clientY - r.top) / r.height - 0.5;
                    hs.gtx = t.clientX - r.left;
                    hs.gty = t.clientY - r.top;
                    if (!hs.init) { hs.gx = hs.gtx; hs.gy = hs.gty; hs.init = true; }
                    hero.classList.add("fx-hover");
                    heroState.kick();
                };
                hero.addEventListener("touchstart", touchAim, { passive: true });
                hero.addEventListener("touchmove", touchAim, { passive: true });
                hero.addEventListener("touchend", function () {
                    hs.tx = 0; hs.ty = 0;
                    setTimeout(function () { hero.classList.remove("fx-hover"); }, 600);
                    heroState.kick();
                }, { passive: true });
            }
            heroState.kick();
        }

        /* ---- 5. One scroll pipeline: parallax items, hero extras, marquee velocity ---- */
        var marquees = $all(".marquee");
        var lastY = window.scrollY || window.pageYOffset, lastT = animationClockNow();
        var vel = 0, velRaf = 0, fxTicking = false;
        function applyVelocity() {
            velRaf = 0;
            vel *= 0.9;
            if (Math.abs(vel) < 0.05) vel = 0;
            var skew = clamp(-vel * 0.25, -12, 12);
            var rate = 1 + Math.min(Math.abs(vel), 80) * 0.04;
            marquees.forEach(function (m) {
                m.style.setProperty("--vskew", skew.toFixed(2) + "deg");
                var track = m.querySelector(".marquee-track");
                if (track && track.getAnimations) {
                    track.getAnimations().forEach(function (a) { try { a.playbackRate = rate; } catch (e) {} });
                }
            });
            if (vel !== 0) velRaf = raf(applyVelocity);
        }
        function fxScroll() {
            fxTicking = false;
            var y = window.scrollY || window.pageYOffset;
            var now = animationClockNow();
            var dt = Math.max(now - lastT, 1);
            var inst = (y - lastY) / dt * 16.7;
            vel = lerp(vel, inst, 0.35);
            lastY = y; lastT = now;
            if (marquees.length && !reduceMotion && !velRaf) velRaf = raf(applyVelocity);
            updateFx(y);
            if (hero && parallaxOn && !reduceMotion) {
                hero.style.setProperty("--par-rot", (Math.min(y, 900) * 0.03).toFixed(2));
                hero.style.setProperty("--par-fade", clamp(y / (hero.offsetHeight * 0.85), 0, 1).toFixed(3));
            } else if (hero) {
                hero.style.removeProperty("--par-rot");
                hero.style.removeProperty("--par-fade");
            }
            if (heroState) { heroState.y = y; heroState.kick(); }
        }
        window.addEventListener("scroll", function () {
            if (!fxTicking) { fxTicking = true; raf(fxScroll); }
        }, { passive: true });
        window.addEventListener("load", function () { measureFx(); setTimeout(measureFx, 1200); });
        window.addEventListener("resize", function () { raf(measureFx); }, { passive: true });
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureFx);
        if (parallaxMQ.addEventListener) parallaxMQ.addEventListener("change", measureFx);
        measureFx();

        /* ---- 6. Pointer-only interactions ---- */
        if (fine && !reduceMotion) {
            /* 6a. 3D tilt + glare */
            $all(".news-card, .karya-card, .profile-photo-col img").forEach(function (el) {
                if (el.tagName !== "IMG") {
                    var g = document.createElement("span");
                    g.className = "fx-glare";
                    g.setAttribute("aria-hidden", "true");
                    el.appendChild(g);
                }
                el.addEventListener("mousemove", function (e) {
                    var r = el.getBoundingClientRect();
                    var px = (e.clientX - r.left) / r.width;
                    var py = (e.clientY - r.top) / r.height;
                    el.style.setProperty("--ry", ((px - 0.5) * 10).toFixed(2) + "deg");
                    el.style.setProperty("--rx", ((0.5 - py) * 8).toFixed(2) + "deg");
                    el.style.setProperty("--gx", (px * 100).toFixed(1) + "%");
                    el.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
                });
                el.addEventListener("mouseleave", function () {
                    el.style.setProperty("--rx", "0deg");
                    el.style.setProperty("--ry", "0deg");
                });
            });

            /* 6b. Spotlight that follows the mouse inside rows/blocks */
            var spotSel = ".hadist-block, .service-cell, .data-rows .data-row, .fact-item, .foot-row, .contact-lines .cline";
            var spotPending = null, spotTick = false;
            document.addEventListener("mousemove", function (e) {
                var t = e.target.closest ? e.target.closest(spotSel) : null;
                if (!t) return;
                spotPending = { el: t, x: e.clientX, y: e.clientY };
                if (spotTick) return;
                spotTick = true;
                raf(function () {
                    spotTick = false;
                    if (!spotPending) return;
                    var r = spotPending.el.getBoundingClientRect();
                    spotPending.el.style.setProperty("--sx", (spotPending.x - r.left).toFixed(0) + "px");
                    spotPending.el.style.setProperty("--sy", (spotPending.y - r.top).toFixed(0) + "px");
                });
            }, { passive: true });

            /* 6c. Magnetic buttons */
            var mags = [], magRaf = 0;
            function magFrame() {
                magRaf = 0;
                var again = false;
                mags.forEach(function (m) {
                    m.x = lerp(m.x, m.tx, 0.2);
                    m.y = lerp(m.y, m.ty, 0.2);
                    if (Math.abs(m.x - m.tx) > 0.05 || Math.abs(m.y - m.ty) > 0.05) again = true;
                    m.el.style.setProperty("--mx", m.x.toFixed(2) + "px");
                    m.el.style.setProperty("--my", m.y.toFixed(2) + "px");
                });
                if (again) magRaf = raf(magFrame);
            }
            $all(".c-btn, .foot-cta, .theme-toggle, .to-top, .share-toggle").forEach(function (el) {
                var strength = el.classList.contains("foot-cta") ? 0.07 : 0.28;
                var m = { el: el, x: 0, y: 0, tx: 0, ty: 0 };
                mags.push(m);
                el.addEventListener("mousemove", function (e) {
                    var r = el.getBoundingClientRect();
                    var cx = r.left + r.width / 2 - m.x;
                    var cy = r.top + r.height / 2 - m.y;
                    m.tx = (e.clientX - cx) * strength;
                    m.ty = (e.clientY - cy) * strength;
                    if (!magRaf) magRaf = raf(magFrame);
                });
                el.addEventListener("mouseleave", function () {
                    m.tx = 0; m.ty = 0;
                    if (!magRaf) magRaf = raf(magFrame);
                });
            });

            /* 6d. Click ripple */
            document.addEventListener("click", function (e) {
                var t = e.target.closest ? e.target.closest(".c-btn, .foot-cta") : null;
                if (!t) return;
                var r = t.getBoundingClientRect();
                var dot = document.createElement("span");
                dot.className = "fx-ripple";
                dot.style.left = (e.clientX - r.left) + "px";
                dot.style.top = (e.clientY - r.top) + "px";
                t.appendChild(dot);
                setTimeout(function () { if (dot.parentNode) dot.parentNode.removeChild(dot); }, 800);
            });

            /* 6e. Cursor label over imagery */
            var ring = document.querySelector(".cursor-ring");
            if (ring) {
                var labelSel = "[data-lightbox], .foto-item, .work-box";
                document.addEventListener("mouseover", function (e) {
                    var t = e.target.closest ? e.target.closest(labelSel) : null;
                    if (t) { ring.textContent = "View"; body.classList.add("is-cursor-label"); }
                    else if (body.classList.contains("is-cursor-label")) { body.classList.remove("is-cursor-label"); ring.textContent = ""; }
                });
                document.addEventListener("click", function () {
                    if (body.classList.contains("is-cursor-label")) { body.classList.remove("is-cursor-label"); ring.textContent = ""; }
                });
            }
        }

        /* ---- 7. Touch devices: press feedback, scroll spotlight, ripple ---- */
        if (!fine) {
            document.addEventListener("touchstart", function () {}, { passive: true }); /* enables :active on iOS */
            if (!reduceMotion) {
                document.addEventListener("click", function (e) {
                    var t = e.target.closest ? e.target.closest(".c-btn, .foot-cta") : null;
                    if (!t) return;
                    var r = t.getBoundingClientRect();
                    var dot = document.createElement("span");
                    dot.className = "fx-ripple";
                    dot.style.left = (e.clientX - r.left) + "px";
                    dot.style.top = (e.clientY - r.top) + "px";
                    t.appendChild(dot);
                    setTimeout(function () { if (dot.parentNode) dot.parentNode.removeChild(dot); }, 800);
                });
                /* the element nearest the screen centre gets the "hover" look */
                if ("IntersectionObserver" in window) {
                    var centerSel = ".news-card, .karya-card, .foto-item, .work-box, .about-images img, .service-cell, .hadist-block, .fact-item, .data-rows .data-row, .profile-photo-col img, .section-head, .contact-lines .cline";
                    var centerObs = new IntersectionObserver(function (entries) {
                        entries.forEach(function (en) { en.target.classList.toggle("fx-center", en.isIntersecting); });
                    }, { rootMargin: "-38% 0px -38% 0px", threshold: 0 });
                    $all(centerSel).forEach(function (el) { centerObs.observe(el); });
                }
            }
        }
    })();

    /* ==========================================================================
       SCRAMBLE — random glyphs that resolve into the real text
       Auto-applies to every "Ukasyah 'Abdurrohman" text + hero titles.
       Add data-scramble to any element to opt in.
       ========================================================================== */
    (function scrambleFx() {
        if (reduceMotion) return;
        var GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#$%&*+/<>=?";
        var NAME_RE = /ukasyah\s*['\u2019]?\s*abdurrohman/i;
        var raf = requestFrame;
        var fine = safeMatchMedia("(hover: hover) and (pointer: fine)").matches;

        function textNodes(el) {
            var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), a = [], n;
            while ((n = w.nextNode())) a.push(n);
            return a;
        }
        function run(el, delay, dur) {
            if (el._scrRunning) return;
            var nodes = textNodes(el);
            var orig = nodes.map(function (n) { return n.nodeValue; });
            var count = 0;
            orig.forEach(function (t) { for (var i = 0; i < t.length; i++) if (!/\s/.test(t[i])) count++; });
            if (!count) return;
            var slots = [], k = 0;
            orig.forEach(function (t) {
                var arr = [];
                for (var i = 0; i < t.length; i++) {
                    arr.push(/\s/.test(t[i]) ? -1 : (k++ / count) * dur * 0.65 + Math.random() * dur * 0.35);
                }
                slots.push(arr);
            });
            var minH = el.style.minHeight;
            el.style.minHeight = el.offsetHeight + "px";
            var locked = Array.prototype.slice.call(el.querySelectorAll(".fx-char")).map(function (c) {
                var w = c.offsetWidth;
                c.style.width = w + "px";
                c.style.textAlign = "center";
                return c;
            });
            el._scrRunning = true;
            el.classList.add("is-scrambling");
            var start = animationClockNow() + (delay || 0), lastDraw = 0;
            (function frame(now) {
                var t = now - start;
                if (t < 0) { raf(frame); return; }
                var done = t >= dur;
                if (done || now - lastDraw > 45) {
                    lastDraw = now;
                    nodes.forEach(function (node, ni) {
                        var o = orig[ni], out = "";
                        for (var i = 0; i < o.length; i++) {
                            var at = slots[ni][i];
                            out += (at < 0 || t >= at || done) ? o[i] : GLYPHS.charAt(Math.floor(Math.random() * GLYPHS.length));
                        }
                        node.nodeValue = out;
                    });
                }
                if (!done) { raf(frame); return; }
                el._scrRunning = false;
                el.classList.remove("is-scrambling");
                el.style.minHeight = minH;
                locked.forEach(function (c) { c.style.width = ""; c.style.textAlign = ""; });
            })(animationClockNow());
        }

        /* targets: only elements that opt in with data-scramble (hero title is handled below) */
        var targets = Array.prototype.slice.call(document.querySelectorAll("[data-scramble]"));
        var heroTitle = document.querySelector(".home-page-title");
        var seen = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                if (en.isIntersecting) { seen.unobserve(en.target); run(en.target, 150, 1100); }
            });
        }, { threshold: 0.6 }) : null;
        targets.forEach(function (el) {
            if (seen) seen.observe(el); else run(el, 0, 1100);
            if (fine) el.addEventListener("mouseenter", function () { run(el, 0, 800); });
            else el.addEventListener("click", function () { run(el, 0, 800); });
        });

        /* hero title decodes on load, in sync with the letter entrance */
        if (heroTitle) {
            setTimeout(function () { run(heroTitle, 0, 1600); }, 250);
            if (fine) heroTitle.addEventListener("mouseenter", function () { run(heroTitle, 0, 900); });
            else heroTitle.addEventListener("click", function () { run(heroTitle, 0, 900); });
        }
    })();

    /* Initial paint */
    syncParallax();
    onScroll();
})();