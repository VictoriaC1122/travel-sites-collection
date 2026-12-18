(() => {
  const section = document.querySelector("#collection");
  const toolbar = section.querySelector(".section-heading");
  const guideCount = toolbar.querySelector(".guide-count");
  const grid = document.querySelector(".collection-grid");
  const items = [...grid.children];
  const languages = document.querySelectorAll("[data-language]");
  const filters = document.querySelector(".filters");
  const regions = filters.querySelectorAll("[data-region]");
  const sort = document.querySelector(".order select");
  const saved = document.querySelector(".saved");
  const empty = document.querySelector(".empty");
  const title = document.querySelector("#collection-title");
  const status = document.querySelector("#status");
  const returnButton = document.querySelector(".return");
  const storageNote = document.querySelector(".storage-note");
  const languageKey = "travel-library-language";
  const savedKey = "travel-library-saved";
  const chinese = new Map([...document.querySelectorAll("[data-en]")].map(el => [el, el.textContent]));
  const descriptions = new Map([
    ['meta[name="description"]', "Victoria’s travel guides to Japan, the US, Korea, Australia, Indonesia and Europe, with routes, stays and costs."],
    ['meta[property="og:description"]', "Explore Victoria’s ten travel guides, including flights, stays, daily routes and costs."],
    ['meta[name="twitter:description"]', "Explore Victoria’s ten travel guides, including flights, stays, daily routes and costs."]
  ]);
  const metadata = [...descriptions].map(([selector, en]) => {
    const tag = document.querySelector(selector);
    return { tag, zh: tag.content, en };
  });
  let english = false;
  let region = "all";
  let onlySaved = false;

  function read(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  }

  const bookmarks = new Set((read(savedKey) || "").split(",").filter(Boolean));
  const keyFor = item => item.querySelector("h3").id;
  const localize = (zh, en) => english ? en : zh;

  function updateBookmark(item) {
    const button = item.querySelector(".bookmark");
    const heading = item.querySelector("h3");
    button.hidden = false;
    button.setAttribute("aria-pressed", bookmarks.has(heading.id));
    button.setAttribute("aria-label", localize("收藏", "Save ") + heading.textContent);
    button.title = bookmarks.has(heading.id) ? localize("取消收藏", "Remove from saved") : localize("加入收藏", "Save guide");
  }

  function filterGuides(announce = true) {
    let count = 0;
    let totalSaved = 0;
    for (const item of items) {
      const marked = bookmarks.has(keyFor(item));
      if (marked) totalSaved++;
      item.hidden = onlySaved ? !marked : region !== "all" && region !== item.dataset.area;
      if (!item.hidden) count++;
    }
    const badge = saved.querySelector(".saved-count");
    badge.hidden = totalSaved === 0;
    badge.textContent = totalSaved;
    saved.setAttribute("aria-pressed", onlySaved);
    saved.setAttribute("aria-label", localize("我的收藏，" + totalSaved + " 本", "Saved guides, " + totalSaved));
    title.textContent = onlySaved ? localize("我的收藏", "Saved guides") : localize("旅程目錄", "Travel guides");
    guideCount.hidden = count === 0;
    guideCount.textContent = localize(count + " 本", "(" + count + ")");
    filters.hidden = onlySaved;
    returnButton.hidden = !onlySaved || count === 0;
    empty.hidden = count > 0;
    sort.parentElement.hidden = count < 2;
    regions.forEach(button => button.setAttribute("aria-pressed", button.dataset.region === region));
    if (announce) status.textContent = localize("顯示 " + count + " 本手冊", count + (count === 1 ? " guide" : " guides"));
  }

  function setLanguage(en) {
    english = en;
    document.documentElement.lang = en ? "en" : "zh-Hant";
    document.title = localize("Victoria 的旅行手冊｜Victoria’s Travel Library", "Victoria’s Travel Handbooks");
    for (const { tag, zh, en: translation } of metadata) tag.content = localize(zh, translation);
    document.querySelector('meta[property="og:title"]').content = document.title;
    document.querySelector('meta[name="twitter:title"]').content = document.title;
    document.querySelector('meta[property="og:locale"]').content = localize("zh_TW", "en_US");
    document.querySelector('meta[property="og:locale:alternate"]').content = localize("en_US", "zh_TW");
    for (const [element, zh] of chinese) {
      const next = localize(zh, element.dataset.en);
      if (element.textContent !== next) element.textContent = next;
    }
    languages.forEach(button => button.setAttribute("aria-pressed", button.dataset.language === localize("zh", "en")));
    document.querySelector(".lang-switcher").setAttribute("aria-label", localize("語言切換", "Language"));
    document.querySelector(".topbar").setAttribute("aria-label", localize("主要導覽", "Primary navigation"));
    filters.setAttribute("aria-label", localize("依地區篩選", "Filter by region"));
    items.forEach(updateBookmark);
    filterGuides(false);
  }

  languages.forEach(button => button.addEventListener("click", () => {
    const en = button.dataset.language === "en";
    if (english === en) return;
    setLanguage(en);
    write(languageKey, button.dataset.language);
    status.textContent = localize("已切換為繁體中文", "Language changed to English");
  }));

  // Keep the active control focused, but show the first matching cover after a change.
  function revealResults() {
    if (section.getBoundingClientRect().top < -1) section.scrollIntoView({ block: "start" });
  }

  regions.forEach(button => button.addEventListener("click", () => {
    if (region === button.dataset.region) return;
    region = button.dataset.region;
    filterGuides();
    revealResults();
  }));

  sort.addEventListener("change", () => {
    const direction = sort.value === "asc" ? 1 : -1;
    const start = item => item.querySelector("time").dateTime;
    items.sort((a, b) => direction * start(a).localeCompare(start(b)));
    grid.append(...items);
    revealResults();
  });

  function openShelf(showSaved) {
    onlySaved = showSaved;
    filterGuides();
    section.focus({ preventScroll: true });
    section.scrollIntoView({ block: "start" });
  }

  saved.addEventListener("click", () => openShelf(!onlySaved));
  function showAll() {
    region = "all";
    openShelf(false);
  }

  returnButton.addEventListener("click", showAll);
  empty.querySelector("button").addEventListener("click", showAll);
  document.querySelector(".hero-cta").addEventListener("click", () => {
    // Let the native anchor move focus and scroll just once.
    if (!onlySaved && region === "all") return;
    onlySaved = false;
    region = "all";
    filterGuides();
  });

  items.forEach(item => {
    item.querySelector(".bookmark").addEventListener("click", () => {
      const key = keyFor(item);
      const add = !bookmarks.has(key);
      const visible = items.filter(card => !card.hidden);
      const index = visible.indexOf(item);
      if (add) bookmarks.add(key);
      else bookmarks.delete(key);
      const stored = write(savedKey, [...bookmarks].join(","));
      updateBookmark(item);
      filterGuides(false);
      if (onlySaved) {
        const next = visible[index + 1] || visible[index - 1];
        (next?.querySelector(".bookmark") || empty.querySelector("button")).focus();
      }
      status.textContent = add ? localize("已加入收藏", "Guide saved") : localize("已取消收藏", "Guide removed");
      storageNote.hidden = stored;
      if (!stored) status.textContent += " " + storageNote.textContent;
    });
  });

  // Enlarged text can wrap the controls. Never pin a bar that crowds out the guides.
  if ("ResizeObserver" in window) {
    new ResizeObserver(() => {
      const height = toolbar.offsetHeight;
      toolbar.classList.toggle("can-stick", height <= 130);
      section.style.setProperty("--bar-offset", (height + 12) + "px");
    }).observe(toolbar);
  }
  setLanguage(read(languageKey) === "en");
  document.querySelector(".tools").hidden = false;
})();
