(function () {
  document
    .querySelectorAll("[data-icon]")
    .forEach((el) => (el.innerHTML = Icons(el.dataset.icon)));
  // The picture shows what happens inside; the name is a small line for parents.
  const cards = [
    { key: "free", name: "Malatelier", band: "paintCards" },
    { key: "water", name: "Zauberwasser", band: "paintCards" },
    { key: "coloring", name: "Bunte Bilder", band: "paintCards" },
    { key: "stickers", name: "Klebewelten", band: "playCards" },
    { key: "puzzle", name: "Bilderpuzzle", band: "playCards" },
    { key: "find", name: "Suchspaß", band: "playCards" },
    { key: "roads", name: "Straßenmaler", band: "exploreCards" },
    { key: "wash", name: "Waschanlage", band: "exploreCards" },
    { key: "stars", name: "Sternbilder-Buch", band: "exploreCards" },
    { key: "dig", name: "Dino-Ausgrabung", band: "exploreCards" },
  ];
  cards.forEach((card) => {
    const a = document.createElement("a");
    a.href = card.key + ".html";
    a.className = "play-card";
    a.setAttribute("aria-label", card.name);
    a.innerHTML =
      '<span class="card-art"><img src="templates/cards/' +
      card.key +
      '.webp" alt="" draggable="false" /></span><span class="card-name">' +
      card.name +
      "</span>";
    const band = document.getElementById(card.band);
    band.insertBefore(a, band.querySelector(".side-tile"));
  });
  document.getElementById("parents").addEventListener("click", Studio.settings);
  // A tap makes the mascot hop once; it restarts if tapped again mid-hop.
  const mascot = document.getElementById("mascot");
  mascot.addEventListener("click", () => {
    mascot.classList.remove("hop");
    void mascot.offsetWidth;
    mascot.classList.add("hop");
  });
  mascot.addEventListener("animationend", () => mascot.classList.remove("hop"));
  // Ideas are shown as sticker pictures (templates/stickers/<name>.webp); the
  // sentence is for a parent to read aloud.
  const ideas = [
    ["trex", "Was macht dein Dino heute?"],
    ["bagger", "Was baut dein Bagger?"],
    ["rakete", "Wohin fliegt deine Rakete?"],
    ["feuerwehrauto", "Wohin fährt die Feuerwehr?"],
    ["baustein-turm", "Wie hoch wird dein Turm?"],
    ["dampflok", "Wer fährt mit dem Zug?"],
    ["vulkan", "Was wächst am Vulkan?"],
    ["astronaut", "Wen trifft dein Astronaut?"],
  ];
  let idea = Math.floor(Math.random() * ideas.length);
  function showIdea() {
    document.getElementById("ideaPicture").innerHTML =
      '<img src="templates/stickers/' +
      ideas[idea][0] +
      '.webp" alt="" draggable="false" />';
    document.getElementById("ideaPicture").href =
      "free.html?idea=" + ideas[idea][0];
    document.getElementById("ideaText").textContent = ideas[idea][1];
  }
  // The album tile shows the newest picture in a frame, or an empty frame.
  async function showAlbumCover() {
    const cover = document.getElementById("albumCover");
    try {
      const [newest] = await StudioStore.list();
      cover.replaceChildren();
      if (!newest || !newest.preview) return;
      const img = new Image();
      img.src = newest.preview;
      img.alt = "";
      img.draggable = false;
      cover.append(img);
    } catch (_) {}
  }
  document.getElementById("newIdea").addEventListener("click", () => {
    idea = (idea + 1) % ideas.length;
    showIdea();
  });
  showIdea();
  let albumRender = 0;
  async function renderAlbum() {
    const renderId = ++albumRender;
    const grid = document.getElementById("albumGrid");
    grid.innerHTML = "";
    try {
      let items = await StudioStore.list();
      // Preserve the old album. Import is idempotent, and never clears its source.
      let old = [];
      try {
        const parsed = JSON.parse(
          localStorage.getItem("kidpaint.gallery.v1") || "[]",
        );
        if (Array.isArray(parsed)) old = parsed;
      } catch (_) {}
      for (const item of old) {
        if (item.data && !items.some((i) => i.id === "legacy-" + item.id))
          await StudioStore.add({
            id: "legacy-" + item.id,
            created: Number(item.id) || Date.now(),
            kind: "legacy",
            preview: item.data,
          });
      }
      if (old.length) items = await StudioStore.list();
      if (renderId !== albumRender) return;
      if (!items.length) {
        grid.innerHTML =
          '<div class="album-empty"><img src="icon.svg" alt="" />' +
          '<h2>Hier ist Platz für deine Ideen.</h2><p>Tippe beim Malen auf das Lesezeichen.<br>Dann hängt dein Bild hier.</p><a href="free.html" class="studio-button wide primary">' +
          Icons("brush") +
          " Losmalen</a></div>";
        return;
      }
      items.forEach((item) => {
        const b = document.createElement("button");
        b.className = "album-picture";
        b.setAttribute("aria-label", "Kunstwerk öffnen");
        const img = new Image();
        img.src = item.preview;
        img.alt = "Dein Kunstwerk";
        img.loading = "lazy";
        const caption = document.createElement("span");
        caption.textContent = new Date(item.created).toLocaleDateString(
          "de-DE",
          { day: "numeric", month: "long" },
        );
        b.append(img, caption);
        b.addEventListener("click", () => openArtwork(item));
        grid.append(b);
      });
    } catch (_) {
      grid.innerHTML =
        '<div class="album-empty"><h2>Deine Bilder brauchen Gerätespeicher.</h2><p>Bitte erlaube dem Browser, Daten auf diesem Gerät zu speichern.<br>Du kannst trotzdem spielen und Bilder herunterladen.</p></div>';
    }
  }
  function openArtwork(item) {
    const content = document.createElement("div");
    const img = new Image();
    img.className = "album-preview";
    img.src = item.preview;
    img.alt = "Dein Kunstwerk";
    content.append(img);
    const row = document.createElement("div");
    row.className = "dialog-actions";
    if (
      ["free", "stickers", "coloring", "pixel"].includes(item.kind) &&
      item.data
    ) {
      const open = document.createElement("a");
      open.className = "studio-button wide primary";
      open.href = item.kind + ".html?art=" + encodeURIComponent(item.id);
      open.innerHTML = Icons("brush") + " Weitermachen";
      row.append(open);
    }
    const download = Studio.button(
      "download",
      "Bild herunterladen",
      () => {
        const a = document.createElement("a");
        a.href = item.preview;
        a.download = "mein-kunstwerk.webp";
        a.click();
      },
      "wide",
    );
    download.append(" Mitnehmen");
    row.append(download);
    content.append(row);
    Studio.modal("Dein Kunstwerk", content);
  }
  function route() {
    const isAlbum = location.hash === "#bilder";
    document.getElementById("playroom").hidden = isAlbum;
    document.getElementById("album").hidden = !isAlbum;
    document.body.classList.toggle("in-album", isAlbum);
    // On the playroom the brand already leads home; the house button is for the album.
    document.getElementById("roomLink").hidden = !isAlbum;
    if (isAlbum) renderAlbum();
    else showAlbumCover();
  }
  addEventListener("hashchange", route);
  route();
})();
