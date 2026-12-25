function setupLanding(refreshScene) {
  const one = (s) => document.querySelector(s),
    all = (s) => Array.from(document.querySelectorAll(s));
  const locales = ["vi", "ja", "en"],
    storageKey = "brsego.landing.language";
  let locale = "vi";
  try {
    const saved = localStorage.getItem(storageKey);
    if (locales.includes(saved)) locale = saved;
  } catch {}
  const button = one("#language");
  const set = (selector, value) => {
    one(selector).textContent = value;
  };
  const fill = (selector, items) =>
    all(selector).forEach((el, i) => (el.textContent = items[i]));
  const sections = ["#gate", "#pathways", "#lessons", "#eternity"];
  const practice = ["/study/flashcards", "/study/kaiwa", "/quiz", "/specs"];
  function linkBox(el, href) {
    const a = document.createElement("a");
    a.href = href;
    if (!href.startsWith("#")) a.target = "_top";
    for (const attr of el.attributes) a.setAttribute(attr.name, attr.value);
    a.append(...el.childNodes);
    el.replaceWith(a);
  }
  all(".chip").forEach((el, i) => linkBox(el, sections[i]));
  all(".card").forEach((el, i) =>
    linkBox(el, [practice[0], practice[1], practice[3]][i]),
  );
  all(".les").forEach((el) => linkBox(el, practice[1]));
  all(".foot-grid a")
    .slice(4)
    .forEach((a, i) => {
      a.href = [...practice, "/dashboard", "/login", "/register"][i];
      a.target = "_top";
    });
  one(".cta").href = practice[1];
  one(".cta").target = "_top";
  one(".foot-base span:last-child").replaceChildren(
    Object.assign(document.createElement("a"), { href: "#top" }),
  );
  all(".nav-link .alt").forEach((el) => el.remove());
  fill(".gate-stats b", ["5", "5", "25", "15"]);
  set(".brand-tx b", "BrSEgo");
  set(".word-fb", "BrSEgo");
  set(".pre-jp", "BrSEgo");
  set(".foot-base span:first-child", "© 2026 BrSEgo");
  function render() {
    const c = landingCopy[locale];
    document.documentElement.lang = locale;
    document.title = "BrSEgo | " + c.title;
    document.querySelector("meta[name=description]").content = c.footer;
    window.frameElement?.dispatchEvent(new Event("landing-language"));
    button.title = c.change;
    button.setAttribute("aria-label", c.change);
    set("#language span", { vi: "VI", ja: "日本語", en: "EN" }[locale]);
    one(".nav-burger").setAttribute("aria-label", c.menu);
    set(".pre-meta > span", c.loading);
    set(".brand-tx i", c.intro);
    set("#enter span", c.start);
    fill(".nav-link span", c.nav);
    one(".hero-top .eyebrow").lastChild.nodeValue =
      " " + c.intro + " · N5 – N1";
    all(".mask-line, h2.display").forEach((el) => {
      delete el.dataset.wordReady;
      el.removeAttribute("aria-label");
      el.classList.remove("word-reveal");
    });
    all(".mask-line").forEach((el, i) =>
      el.replaceChildren(
        Object.assign(document.createElement("span"), {
          textContent: c.hero[i],
        }),
      ),
    );
    set(".hero-sub", c.sub);
    set(".hero-cue span", c.scroll);
    set(".hero-side .v", c.side);
    fill(".chip b", c.nav);
    fill(".chip p", c.chips);
    fill(".peek-cap > *", c.preview);
    one(".peek").setAttribute("aria-label", c.preview.join(" "));
    all(".sec-head .k:first-child").forEach(
      (el, i) => (el.lastChild.nodeValue = " — " + c.labels[i]),
    );
    fill(".sec-head .jp", c.tags);
    set(".gate-grid h2", c.gate);
    set(".gate-copy .lead", c.lead);
    set(".gate-copy .body", c.body);
    set(".arrowlink span", c.explore);
    fill(".gate-stats span", c.stats);
    all(".card").forEach((el, i) => {
      const [title, tag, detail] = c.cards[i];
      el.querySelector(".card-lab b").textContent = title;
      el.querySelector(".card-lab span").textContent = tag;
      el.querySelector(".card-meta span").textContent = detail;
    });
    set(".cur-head h2", c.routine);
    set(".cur-head p", c.guide);
    all(".les").forEach((el, i) =>
      ["h3", "p", ".t"].forEach(
        (s, j) => (el.querySelector(s).textContent = c.drills[i][j]),
      ),
    );
    set(".fin .eyebrow", "04 — " + c.labels[3]);
    set(".fin h2", c.end);
    set(".fin p", c.closing);
    set(".cta span", c.try);
    set(".foot-brand p", c.footer);
    fill(".foot-grid h4", c.groups);
    fill(".foot-grid a", [...c.nav, ...c.links]);
    set(".foot-base .jp", c.motto);
    set(".foot-base a", c.top);
    const names = [c.intro, ...c.nav, c.groups[1]];
    all("#rail button").forEach((el, i) => {
      el.title = names[i];
      el.setAttribute("aria-label", names[i]);
    });
    return names;
  }
  button.addEventListener("click", () => {
    const section = all("[data-cam]").find(
      (s) => s.getBoundingClientRect().bottom > innerHeight / 2,
    );
    const offset = section?.getBoundingClientRect().top;
    locale = locales[(locales.indexOf(locale) + 1) % locales.length];
    try {
      localStorage.setItem(storageKey, locale);
    } catch {}
    render();
    refreshScene();
    if (section)
      window.scrollBy({
        top: section.getBoundingClientRect().top - offset,
        behavior: "instant",
      });
  });
  return render();
}
