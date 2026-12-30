(function () {
  const titles = {
    free: ["Malatelier", "Alles beginnt mit einem Strich."],
    water: ["Zauberwasser", "Wisch die Farben wach."],
    coloring: ["Bunte Bilder", "Eine Farbe. Ein Fingertipp."],
    stickers: ["Klebewelten", "Deine Welt, wie sie dir gefällt."],
    puzzle: ["Bilderpuzzle", "Jedes Teil findet seinen Platz."],
    find: ["Suchspaß", "Schau mal, wer sich versteckt."],
    roads: ["Straßenmaler", "Mal eine Straße, und das Auto fährt los."],
    wash: ["Waschanlage", "Schmutzig, schaumig, sauber."],
    stars: ["Sternbilder-Buch", "Verbinde die Sterne."],
    dig: ["Dino-Ausgrabung", "Pinsel die Knochen frei."],
    trace: ["Zauberspuren", "Folge deiner Fantasie."],
    pixel: ["Kästchenkunst", "Aus kleinen Kästchen wird ein Bild."],
    pbn: ["Farbenfreunde", "Finde die passende Farbe."],
  };
  function button(icon, label, action, cls = "") {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "studio-button " + cls;
    b.innerHTML = Icons(icon);
    b.setAttribute("aria-label", label);
    b.title = label;
    if (action) b.addEventListener("click", action);
    // Which sound the button makes (js/sound.js); the others just tick.
    const sound = { undo: "back", bin: "back", arrow: "page", photos: "page" };
    if (sound[icon]) b.dataset.sound = sound[icon];
    return b;
  }
  let toastTimer, currentModal;
  function toast(message) {
    let el = document.getElementById("studio-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "studio-toast";
      el.setAttribute("role", "status");
      document.body.append(el);
    }
    el.textContent = message;
    el.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("visible"), 2600);
  }
  function modal(title, content) {
    if (currentModal) currentModal.close();
    const previous = document.activeElement;
    const dialog = document.createElement("dialog");
    dialog.className = "studio-dialog";
    const heading = document.createElement("h2");
    heading.textContent = title;
    const top = document.createElement("div");
    top.className = "dialog-top";
    top.append(
      heading,
      button("close", "Schließen", () => dialog.close()),
    );
    dialog.append(top, content);
    document.body.append(dialog);
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) {
        const r = dialog.getBoundingClientRect();
        if (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        )
          dialog.close();
      }
    });
    dialog.addEventListener("close", () => {
      dialog.remove();
      if (currentModal === dialog) {
        currentModal = null;
        previous?.focus();
      }
    });
    dialog.showModal();
    currentModal = dialog;
    return dialog;
  }
  // The question before a fresh start, as two pictures: carry on with this one
  // (left) or take the fresh one (right). `now` and `fresh` are image URLs;
  // without them the cards show drawn symbols.
  function confirmNew(
    action,
    { now, fresh, label = "Neues Blatt", keep = "Weitermalen" } = {},
  ) {
    const content = document.createElement("div");
    content.className = "new-sheet";
    const card = (text, picture, icon, run, cls) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "choice-card " + cls;
      b.setAttribute("aria-label", text);
      const view = document.createElement("span");
      view.className = "choice-view";
      if (picture) {
        const image = new Image();
        image.src = picture;
        image.alt = "";
        image.draggable = false;
        view.append(image);
      } else if (!fresh && !now) view.innerHTML = Icons(icon);
      const badge = document.createElement("span");
      badge.className = "choice-badge";
      badge.innerHTML = Icons(icon);
      const name = document.createElement("small");
      name.textContent = text;
      b.append(view, badge, name);
      b.addEventListener("click", run);
      return b;
    };
    content.append(
      card(keep, now, "crayons", () => dialog.close(), "keep"),
      card(
        label,
        fresh,
        "sheet",
        () => {
          dialog.close();
          action();
        },
        "fresh",
      ),
    );
    const dialog = modal(keep + " oder neu anfangen?", content);
  }
  // A saved picture visibly flies into the album button.
  function fly(src) {
    const to = document.querySelector(".rail [data-save]"),
      from = document.querySelector("main");
    if (!to || !from || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const a = from.getBoundingClientRect(),
      b = to.getBoundingClientRect();
    const image = new Image();
    image.src = src;
    image.alt = "";
    image.className = "flying-picture";
    image.style.width = a.width * 0.6 + "px";
    image.style.left = a.left + a.width * 0.2 + "px";
    image.style.top = a.top + a.height * 0.2 + "px";
    image.onload = () => {
      document.body.append(image);
      const r = image.getBoundingClientRect();
      const x = b.left + b.width / 2 - (r.left + r.width / 2),
        y = b.top + b.height / 2 - (r.top + r.height / 2);
      image.animate(
        [
          { transform: "none", opacity: 1 },
          { transform: "scale(1.04)", opacity: 1, offset: 0.25 },
          {
            transform: `translate(${x}px,${y}px) scale(${b.width / r.width})`,
            opacity: 0.85,
          },
        ],
        { duration: 750, easing: "cubic-bezier(.5,0,.4,1)" },
      ).onfinish = () => image.remove();
    };
  }
  // `quiet` is for pictures the app hangs in the album by itself (see drafts).
  async function save(canvas, kind, data, quiet = false) {
    try {
      const preview = document.createElement("canvas");
      const ratio = Math.min(1, 900 / Math.max(canvas.width, canvas.height));
      preview.width = Math.round(canvas.width * ratio);
      preview.height = Math.round(canvas.height * ratio);
      const ctx = preview.getContext("2d");
      ctx.fillStyle = "#fffdf8";
      ctx.fillRect(0, 0, preview.width, preview.height);
      ctx.drawImage(canvas, 0, 0, preview.width, preview.height);
      const id = crypto.randomUUID
        ? crypto.randomUUID()
        : Date.now() + "-" + Math.random().toString(36).slice(2);
      const view = preview.toDataURL("image/webp", 0.85);
      await StudioStore.add({
        id,
        created: Date.now(),
        kind,
        preview: view,
        data,
      });
      if (quiet) return true;
      fly(view);
      window.Sound?.play("album");
      toast("Dein Bild ist in „Meine Bilder“");
      const b = document.querySelector("[data-save]");
      if (b) {
        b.classList.add("saved");
        setTimeout(() => b.classList.remove("saved"), 1300);
      }
      return true;
    } catch (_) {
      if (!quiet)
        toast(
          "Speichern ist gerade nicht möglich. Bitte ein Bild herunterladen.",
        );
      return false;
    }
  }
  // The draft of one activity. Writes run one after another; `done` resolves
  // when the last one is stored (wait for it before leaving the page).
  // Each draft carries `unsaved`: the child changed it since it was last hung
  // in the album. A picture opened from the album ("?art=") takes over the
  // draft; before its first write, `keep` gets an unsaved draft that was there
  // and hangs it in the album, so no unsaved picture is replaced.
  function drafts(key, { warn, keep } = {}) {
    let chain = Promise.resolve(),
      warned = false,
      unsaved = false,
      revision = 0,
      last = null,
      rescue = !!keep && new URLSearchParams(location.search).has("art");
    function store(data) {
      const first = rescue;
      rescue = false;
      chain = chain
        .catch(() => {})
        .then(async () => {
          if (first)
            try {
              const old = await StudioStore.getDraft(key);
              // Drafts from before this mark count as unsaved.
              if (old && old.unsaved !== false) await keep(old);
            } catch (_) {}
          return StudioStore.draft(key, data);
        })
        .catch(() => {
          if (warn && !warned) toast(warn);
          warned = true;
        });
    }
    return {
      // `changed` is false when the page only stores what it has just loaded.
      write(data, changed = true) {
        if (changed) {
          unsaved = true;
          revision++;
        }
        last = data;
        store({ ...data, unsaved });
      },
      // The stored draft was loaded and is being continued.
      restore(data) {
        unsaved = !!data && data.unsaved !== false;
        rescue = false;
      },
      // A new, untouched picture.
      reset() {
        unsaved = false;
      },
      // The picture now hangs in the album. `at` is `revision` from before the
      // save began: a change made while it ran is not in the album.
      saved(at) {
        if (at !== revision) return;
        unsaved = false;
        if (last) store({ ...last, unsaved });
      },
      // Fullscreen moves a running drawing into another window.
      handOver: () => ({ unsaved, rescue }),
      adopt(state) {
        unsaved = !!state?.unsaved;
        rescue = !!keep && !!state?.rescue;
      },
      // Changed since it was last hung in the album.
      get unsaved() {
        return unsaved;
      },
      get revision() {
        return revision;
      },
      get done() {
        return chain;
      },
    };
  }
  // Hang a stored picture (data URL) in the album without telling the child.
  async function keepImage(kind, image, data) {
    const picture = new Image();
    picture.src = image;
    await picture.decode();
    const canvas = document.createElement("canvas");
    canvas.width = picture.naturalWidth;
    canvas.height = picture.naturalHeight;
    canvas.getContext("2d").drawImage(picture, 0, 0);
    return save(canvas, kind, data, true);
  }
  // The picture library, fetched once per page.
  let manifest;
  function library() {
    manifest ||= fetch("templates/manifest.json").then((response) => {
      if (!response.ok) throw new Error("library");
      return response.json();
    });
    manifest.catch(() => {
      manifest = null;
    });
    return manifest;
  }
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function download(canvas) {
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = "mein-kunstwerk.png";
    a.click();
  }
  function select(group, chosen) {
    group.querySelectorAll("button").forEach((b) => {
      const active = b === chosen;
      b.classList.toggle("on", active);
      b.setAttribute("aria-pressed", String(active));
    });
  }
  function colors(container, callback, initial) {
    THEME.strong.forEach(([color, name]) => {
      const b = button(
        "",
        name,
        () => {
          select(container, b);
          callback(color);
        },
        "paint-pot",
      );
      b.innerHTML = "<span></span>";
      b.style.setProperty("--paint", color);
      b.classList.toggle("on", color === initial);
      b.setAttribute("aria-pressed", String(color === initial));
      container.append(b);
    });
  }
  function settings() {
    Tablet.forParents(showSettings);
  }
  function showSettings() {
    const content = document.createElement("div");
    content.className = "parent-content";
    const tablet = Tablet.controls(() => dialog.close());
    content.append(tablet.panel);
    if (window.Sound) {
      const sound = button(
        "sound",
        "Geräusche",
        () => {
          Sound.on = !Sound.on;
          show();
        },
        "wide sound-switch",
      );
      const show = () => {
        sound.innerHTML =
          Icons("sound") + `<span>Geräusche: ${Sound.on ? "an" : "aus"}</span>`;
        sound.setAttribute("aria-pressed", String(Sound.on));
      };
      show();
      content.append(sound);
    }
    const about = document.createElement("details");
    about.className = "studio-about";
    about.innerHTML =
      "<summary>Über das kleine Atelier</summary><p>Ohne Werbung, Konten, Zeitdruck oder Punkte. Bilder bleiben auf diesem Gerät.</p><p>Finger und Stift können malen. Im Malatelier verschieben und vergrößern zwei Finger das Blatt. Der Stift hat beim Malen Vorrang.</p><p>Einmal online öffnen und die Bilder laden lassen. Danach klappt das Spielen auch ohne Internet.</p>";
    content.append(about);
    const status = document.createElement("p");
    status.className = "offline-status";
    status.textContent = "Offline-Bilder werden vorbereitet …";
    content.append(status);
    let onStatus;
    if ("serviceWorker" in navigator && location.protocol !== "file:") {
      navigator.serviceWorker.ready.then((reg) => {
        reg.active?.postMessage({ type: "CACHE_STATUS" });
      });
      onStatus = (e) => {
        if (e.data.type === "CACHE_STATUS")
          status.textContent = e.data.ready
            ? "Alle Bilder sind offline bereit."
            : "Bilder werden noch geladen. Lass das Atelier kurz geöffnet.";
      };
      navigator.serviceWorker.addEventListener("message", onStatus);
    } else
      status.textContent =
        "Offline-Installation benötigt HTTPS oder localhost.";
    const kept = document.createElement("p");
    kept.className = "offline-status";
    content.append(kept);
    navigator.storage
      ?.persisted?.()
      .then((persisted) => {
        kept.textContent = persisted
          ? "Gemalte Bilder sind auf diesem Gerät dauerhaft gesichert."
          : "Gemalte Bilder liegen im Browserspeicher. Als installierte App bleiben sie am sichersten erhalten.";
      })
      .catch(() => {});
    const dialog = modal("Für die Großen", content);
    dialog.addEventListener("close", () => {
      tablet.dispose();
      if (onStatus)
        navigator.serviceWorker.removeEventListener("message", onStatus);
    });
  }
  // Activities with one fixed tool rail on the left (owner decision 2026-12-22):
  // nothing to touch lies on the right or at the bottom, where the drawing hand
  // rests. The value is the group on the home screen and gives the colours.
  const rails = {
    free: "paint",
    water: "paint",
    coloring: "paint",
    stickers: "play",
    puzzle: "play",
    find: "play",
    roads: "explore",
    wash: "explore",
    stars: "explore",
    dig: "explore",
  };
  function mount(key) {
    document.body.dataset.mode = key;
    document.documentElement.lang = "de";
    document.title = (titles[key]?.[0] || "Spielzimmer") + " · Ich will malen";
    document.getElementById("back")?.remove();
    const rail = rails[key];
    const header = document.createElement("header");
    header.className = "activity-header";
    const home = document.createElement("a");
    home.className = "studio-button home-button";
    home.href = "index.html";
    home.innerHTML = Icons("house");
    home.setAttribute("aria-label", "Zum Spielzimmer");
    const actions = document.createElement("div");
    actions.className = "header-actions";
    let nav = header;
    if (rail) {
      document.body.classList.add("rail-app", "group-" + rail);
      header.classList.add("rail");
      const title = document.createElement("h1");
      title.className = "unseen";
      title.textContent = titles[key][0];
      nav = document.createElement("div");
      nav.className = "rail-nav";
      nav.append(home);
      header.append(title, nav, ...document.querySelectorAll("[data-rail]"));
    } else {
      const title = document.createElement("div");
      title.className = "activity-title";
      title.innerHTML =
        "<strong>" +
        titles[key][0] +
        "</strong><span>" +
        titles[key][1] +
        "</span>";
      header.append(home, title);
    }
    header.append(actions);
    document.body.prepend(header);
    document.querySelectorAll(".btn").forEach((b) => {
      b.setAttribute("role", "button");
      if (b.tagName !== "BUTTON") b.tabIndex = 0;
    });
    return { header, nav, actions };
  }
  // The heel of the hand touches the screen while the S Pen draws or hovers.
  // Such touches (or very wide ones) are not meant and must do nothing.
  let penSeen = -Infinity;
  ["pointerdown", "pointermove", "pointerup"].forEach((type) =>
    addEventListener(
      type,
      (e) => {
        if (e.pointerType === "pen") penSeen = performance.now();
      },
      { capture: true, passive: true },
    ),
  );
  const stray = (e) =>
    e.pointerType === "touch" &&
    (e.width > 80 || e.height > 80 || performance.now() - penSeen < 700);
  // "Next picture" shows the picture that comes next.
  function showNext(button, file) {
    if (!file) return;
    button.classList.add("next-picture");
    button.innerHTML = `<img src="${file}" alt="" draggable="false" />${Icons("arrow")}`;
  }
  // Keyboard parity for the remaining legacy controls.
  document.addEventListener("keydown", (e) => {
    if (
      (e.key === "Enter" || e.key === " ") &&
      e.target.matches('[role="button"]:not(button)')
    ) {
      e.preventDefault();
      e.target.click();
    }
  });
  window.Studio = {
    button,
    toast,
    modal,
    confirmNew,
    stray,
    showNext,
    save,
    drafts,
    keepImage,
    library,
    shuffle,
    download,
    select,
    colors,
    settings,
    mount,
    titles,
  };
  // Ask the browser not to clear drafts and the album when storage runs low.
  // Chrome decides without a prompt (installed apps are granted it).
  try {
    navigator.storage?.persist?.().catch(() => {});
  } catch (_) {}
  if ("serviceWorker" in navigator && location.protocol !== "file:")
    addEventListener("load", () =>
      navigator.serviceWorker
        .register("sw.js")
        .then(() => navigator.serviceWorker.ready)
        .then((reg) => reg.active?.postMessage({ type: "CACHE_LIBRARY" }))
        .catch(() => {}),
    );
})();
