const $ = (id) => document.getElementById(id);
const userLang = (navigator.language || "en").split("-")[0].toLowerCase();
const langs = [...new Set([userLang, "en"])];

async function fetchRandom() {
  for (const lang of langs) {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/random/summary`, { cache: "no-store" });
        if (!res.ok) break;
        const data = await res.json();
        if (data.type === "disambiguation" || !data.extract) continue;
        return data;
      } catch (_) {
        break;
      }
    }
  }
  throw new Error("Could not load article");
}

function setState(state) {
  if (state === "loading") document.title = "New Tab";
  $("skeleton").hidden = state !== "loading";
  $("content").hidden = state !== "content";
  $("error").hidden = state !== "error";
  if (state !== "content") $("thumb").hidden = true;
}

function showThumb(thumb) {
  const img = $("thumbImg");
  const sharp = thumb.replace(/\/\d+px-/, "/440px-");
  img.onload = () => { $("thumb").hidden = false; };
  img.onerror = () => {
    if (img.src !== thumb) img.src = thumb;
  };
  img.src = sharp;
}

function render(d) {
  const url = d.content_urls.desktop.page;
  document.title = d.title;
  $("title").textContent = d.title;
  $("read").href = url;
  $("extract").textContent = d.extract;
  setState("content");
  if (d.thumbnail && d.thumbnail.source) showThumb(d.thumbnail.source);
}

let pending = fetchRandom();

async function show() {
  setState("loading");
  const current = pending;
  pending = fetchRandom();
  pending.catch(() => {});
  try {
    render(await current);
  } catch (_) {
    setState("error");
  }
}

$("shuffle").addEventListener("click", show);
$("retry").addEventListener("click", show);

document.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const onControl = e.target.closest && e.target.closest("button, a");
  if (e.key === "n" || e.key === "N") show();
  else if (e.key === "Enter" && !onControl && !$("content").hidden) location.href = $("read").href;
});

show();

const root = document.documentElement;
const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
const isDark = () => (root.dataset.theme ? root.dataset.theme === "dark" : systemDark.matches);

function syncToggle() {
  const dark = isDark();
  const label = dark ? "Switch to light mode" : "Switch to dark mode";
  $("iconMoon").toggleAttribute("hidden", dark);
  $("iconSun").toggleAttribute("hidden", !dark);
  $("themeToggle").setAttribute("aria-label", label);
  $("themeToggle").title = label;
}

$("themeToggle").addEventListener("click", () => {
  const next = isDark() ? "light" : "dark";
  root.dataset.theme = next;
  try { localStorage.setItem("theme", next); } catch (_) {}
  syncToggle();
});
systemDark.addEventListener("change", syncToggle);
syncToggle();
