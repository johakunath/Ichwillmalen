(async function () {
  const { nav, actions } = Studio.mount("coloring");
  const canvas = document.getElementById("art"),
    ctx = canvas.getContext("2d", { willReadFrequently: true });
  let source = null,
    boundary = null,
    color = THEME.strong[0][0],
    history = [],
    file = "",
    version = 0,
    restored = null,
    ready = false;
  const draft = Studio.drafts("coloring", {
    warn: "Der Entwurf kann hier nicht gespeichert werden.",
    keep: (old) =>
      old.image
        ? Studio.keepImage("coloring", old.image, {
            file: old.file,
            image: old.image,
          })
        : null,
  });
  const undo = Studio.button("undo", "Letzte Farbe zurücknehmen", () => {
    if (!history.length) return;
    ctx.putImageData(history.pop(), 0, 0);
    undo.disabled = !history.length;
    persist();
  });
  undo.disabled = true;
  const save = Studio.button(
    "album",
    "Bild in Meine Bilder speichern",
    async () => {
      const at = draft.revision;
      const data = { file, image: canvas.toDataURL() };
      if (await Studio.save(canvas, "coloring", data)) draft.saved(at);
    },
  );
  save.dataset.save = "";
  // A coloured picture that is about to be replaced is hung in the album.
  async function keepUnsaved() {
    if (!ready || !draft.unsaved || !isColored()) return;
    const at = draft.revision;
    const data = { file, image: canvas.toDataURL() };
    if (await Studio.save(canvas, "coloring", data, true)) draft.saved(at);
  }
  const fresh = Studio.button("sheet", "Bild neu ausmalen", () =>
    Studio.confirmNew(
      async () => {
        await keepUnsaved();
        remember();
        ctx.putImageData(source, 0, 0);
        persist();
      },
      { now: canvas.toDataURL(), fresh: file },
    ),
  );
  actions.append(undo, save, fresh);
  // A page without any colour needs no fresh start.
  function isColored() {
    const now = new Uint32Array(
        ctx.getImageData(0, 0, canvas.width, canvas.height).data.buffer,
      ),
      blank = new Uint32Array(source.data.buffer);
    return now.some((pixel, i) => pixel !== blank[i]);
  }
  const colors = document.getElementById("color-paints");
  Studio.colors(colors, (c) => (color = c), color);
  nav.append(Studio.button("photos", "Ein anderes Bild", () => Gallery.open()));
  function remember() {
    history.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    if (history.length > 6) history.shift();
    undo.disabled = false;
  }
  function persist(changed = true) {
    if (!ready) return;
    fresh.disabled = !isColored();
    draft.write({ file, image: canvas.toDataURL() }, changed);
  }
  document
    .querySelector(".home-button")
    .addEventListener("click", async (e) => {
      e.preventDefault();
      await draft.done;
      Tablet.go("index.html");
    });
  function fit() {
    if (!canvas.width) return;
    const r = document.getElementById("color-stage").getBoundingClientRect(),
      scale = Math.min(r.width / canvas.width, r.height / canvas.height);
    canvas.style.width = canvas.width * scale + "px";
    canvas.style.height = canvas.height * scale + "px";
  }
  async function load(item) {
    // Choosing the picture he is working on simply goes back to it.
    if (ready && item.file === file) return;
    const token = ++version;
    await keepUnsaved();
    if (token !== version) return;
    ready = false;
    file = item.file;
    const image = new Image();
    image.src = file;
    try {
      await image.decode();
      if (token !== version) return;
      const scale = 1100 / Math.max(image.naturalWidth, image.naturalHeight);
      canvas.width = Math.round(image.naturalWidth * scale);
      canvas.height = Math.round(image.naturalHeight * scale);
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      source = ctx.getImageData(0, 0, canvas.width, canvas.height);
      boundary = FloodFill.mask(source);
      history = [];
      undo.disabled = true;
      if (restored?.file === file && restored.image) {
        const drawing = new Image();
        drawing.src = restored.image;
        await drawing.decode();
        if (token !== version) return;
        ctx.drawImage(drawing, 0, 0, canvas.width, canvas.height);
        // A picture from the album is already safe there.
        if (!fromAlbum) draft.restore(restored);
      } else draft.reset();
      restored = null;
      ready = true;
      fit();
      persist(false);
    } catch (_) {
      Studio.toast(
        "Dieses Bild konnte nicht geladen werden. Wähle ein anderes.",
      );
    }
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (!ready || e.button > 0 || Studio.stray(e)) return;
    const r = canvas.getBoundingClientRect(),
      x = ((e.clientX - r.left) / r.width) * canvas.width,
      y = ((e.clientY - r.top) / r.height) * canvas.height;
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height),
      before = new ImageData(
        new Uint8ClampedArray(image.data),
        canvas.width,
        canvas.height,
      ),
      rgb = color.match(/\w\w/g).map((x) => parseInt(x, 16));
    const count = FloodFill.fill(image, boundary, x, y, rgb);
    if (count) {
      history.push(before);
      if (history.length > 6) history.shift();
      undo.disabled = false;
      ctx.putImageData(image, 0, 0);
      persist();
      Sound.play(
        "drop",
        THEME.strong.findIndex((it) => it[0] === color),
      );
    }
    e.preventDefault();
  });
  new ResizeObserver(fit).observe(document.getElementById("color-stage"));
  let fromAlbum = false;
  try {
    const id = new URLSearchParams(location.search).get("art");
    fromAlbum = !!id;
    restored = id
      ? (await StudioStore.get(id))?.data
      : await StudioStore.getDraft("coloring");
  } catch (_) {}
  Gallery.init({
    key: "coloring",
    withLevels: true,
    initialFile: restored?.file,
    defaultFile: "templates/coloring/trex.png",
    onPick: load,
  });
})();
