// Progressive enhancements for bomhort.dev. Everything here is optional:
// without JS the page keeps its content and the navigation stays visible.
(() => {
  "use strict";

  // Light/dark theme toggle. The choice is stored; the inline head script
  // applies it before first paint so there is no flash.
  const themeToggle = document.querySelector("[data-theme-toggle]");
  if (themeToggle) {
    const root = document.documentElement;
    const syncTheme = () => {
      const light = root.dataset.theme === "light";
      themeToggle.setAttribute("aria-label", light ? "Switch to dark theme" : "Switch to light theme");
      themeToggle.setAttribute("aria-pressed", String(light));
    };
    syncTheme();
    themeToggle.addEventListener("click", () => {
      const light = root.dataset.theme === "light";
      if (light) {
        delete root.dataset.theme;
      } else {
        root.dataset.theme = "light";
      }
      try {
        localStorage.setItem("theme", light ? "dark" : "light");
      } catch {
        // Private mode without storage: the toggle still works for this page.
      }
      syncTheme();
    });
  }

  // Mobile navigation toggle.
  const toggle = document.querySelector("[data-nav-toggle]");
  const nav = document.querySelector("[data-nav]");
  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      nav.classList.toggle("is-open", !open);
    });
    nav.addEventListener("click", (event) => {
      if (event.target.closest("a") && window.matchMedia("(max-width: 900px)").matches) {
        toggle.setAttribute("aria-expanded", "false");
        nav.classList.remove("is-open");
      }
    });
  }

  // Copy the quick-start block.
  const copy = document.querySelector("[data-copy]");
  if (copy && navigator.clipboard) {
    copy.addEventListener("click", async () => {
      const target = document.querySelector(copy.dataset.copy);
      if (!target) return;
      const label = copy.textContent;
      try {
        await navigator.clipboard.writeText(target.innerText);
        copy.textContent = "Copied";
      } catch {
        copy.textContent = "Press ⌘C";
      }
      setTimeout(() => {
        copy.textContent = label;
      }, 1600);
    });
  }

  // Scroll progress line under the header.
  const progress = document.querySelector("[data-progress]");
  if (progress) {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(Math.max(window.scrollY / max, 0), 1) : 0;
      progress.style.transform = `scaleX(${ratio})`;
    };
    window.addEventListener(
      "scroll",
      () => {
        if (!frame) frame = requestAnimationFrame(update);
      },
      { passive: true }
    );
    update();
  }

  // Cursor spotlight on cards, pointer devices only.
  if (window.matchMedia("(pointer: fine)").matches) {
    document.querySelectorAll(".card").forEach((card) => {
      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
        card.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
      });
    });
  }

  // Reveal sections as they enter the viewport.
  const reveal = Array.from(document.querySelectorAll(".reveal"));
  if (!reveal.length) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced || !("IntersectionObserver" in window)) {
    reveal.forEach((el) => el.classList.add("is-visible"));
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
  );
  reveal.forEach((el) => observer.observe(el));
})();
