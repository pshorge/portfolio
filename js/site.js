(() => {
  const projects = window.PORTFOLIO_PROJECTS;
  const grid = document.querySelector("#projects-grid");
  const dialog = document.querySelector("#lightbox");

  function element(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value) node.textContent = value;
    return node;
  }

  function galleryLink(project, index, label, className) {
    const link = element("a", className, label);
    link.href = project.images[index].src;
    link.dataset.project = project.id;
    link.dataset.image = index;
    return link;
  }

  function projectCard(project) {
    const article = element("article", "project-card");
    const preview = element("div", "project-preview");
    const previewCount = project.previewCount ?? 1;
    for (const [index, image] of project.images.slice(0, previewCount).entries()) {
      const link = galleryLink(project, index, "", "shot");
      const img = new Image(image.width, image.height);
      img.alt = image.alt;
      img.loading = "lazy";
      img.decoding = "async";
      img.src = image.variants?.[0][0] ?? image.src;
      if (image.variants) {
        img.sizes = previewCount > 1
          ? "(max-width: 700px) 44vw, (max-width: 1000px) 23vw, 190px"
          : "(max-width: 700px) 92vw, (max-width: 1000px) 46vw, 390px";
        img.srcset = image.variants.map(([path, width]) => `${path} ${width}w`).join(", ");
      }
      link.append(img);
      preview.append(link);
    }

    const body = element("div", "project-body");
    const title = element("h2", "", project.title);
    const description = element("p", "project-description", project.description);
    const tags = element("ul", "tags");
    tags.setAttribute("aria-label", "Technologie");
    for (const tech of project.technologies) tags.append(element("li", "tag", tech));

    const count = project.images.length;
    const label = count === 1 ? "Zobacz zrzut" : `Galeria (${count})`;
    const gallery = galleryLink(project, 0, label, "gallery-link");
    gallery.setAttribute("aria-label", `${label} · ${project.title}`);
    body.append(element("p", "eyebrow", project.type), title);
    if (project.role) body.append(element("p", "project-role", project.role));
    body.append(description, tags, gallery);
    article.append(preview, body);
    return article;
  }

  if (grid) {
    const filters = document.querySelector("#filters");
    const category = document.querySelector("#category");
    const technology = document.querySelector("#technology");
    const results = document.querySelector("#results");
    const reset = document.querySelector("#reset-filters");
    const cards = projects.map(projectCard);
    grid.append(...cards);

    function fillOptions(select, field) {
      const values = new Set(projects.flatMap((project) => project[field]));
      for (const value of [...values].sort((a, b) => a.localeCompare(b, "pl"))) {
        select.add(new Option(value, value));
      }
    }

    function updateResults() {
      let visible = 0;
      projects.forEach((project, index) => {
        const matches = (!category.value || project.categories.includes(category.value))
          && (!technology.value || project.technologies.includes(technology.value));
        cards[index].hidden = !matches;
        if (matches) visible += 1;
      });
      results.textContent = visible ? `Wyniki: ${visible} z ${projects.length}` : "Brak projektów dla wybranych filtrów.";
    }

    fillOptions(category, "categories");
    fillOptions(technology, "technologies");
    filters.addEventListener("change", updateResults);
    reset.addEventListener("click", () => {
      category.value = "";
      technology.value = "";
      updateResults();
    });
    filters.hidden = false;
    updateResults();
  }

  if (!dialog?.showModal) return;

  const title = document.querySelector("#gallery-title");
  const close = document.querySelector("#gallery-close");
  const previous = document.querySelector("#gallery-prev");
  const next = document.querySelector("#gallery-next");
  const zoom = document.querySelector("#gallery-zoom");
  const view = document.querySelector("#gallery-view");
  const img = document.querySelector("#gallery-image");
  const counter = document.querySelector("#gallery-count");
  const caption = document.querySelector("#gallery-caption");

  let project;
  let index;
  let opener;

  function setZoom(enabled) {
    view.classList.toggle("zoomed", enabled);
    zoom.setAttribute("aria-pressed", String(enabled));

    if (enabled) {
      const image = project.images[index];
      const scale = 2 * Math.min(view.clientWidth / image.width, view.clientHeight / image.height);
      img.style.width = `${Math.round(image.width * scale)}px`;
      view.tabIndex = 0;
      view.setAttribute("aria-label", "Powiększony zrzut. Użyj klawiszy strzałek, aby przewinąć obraz.");
      return;
    }

    img.style.removeProperty("width");
    view.removeAttribute("tabindex");
    view.removeAttribute("aria-label");
    view.scrollTo(0, 0);
  }

  function showImage() {
    const image = project.images[index];
    setZoom(false);
    img.width = image.width;
    img.height = image.height;
    img.alt = image.alt;
    img.src = image.src;
    counter.textContent = `${index + 1} / ${project.images.length}`;
    caption.textContent = image.caption;
  }

  function move(step) {
    const total = project.images.length;
    if (total < 2) return;
    index = (index + step + total) % total;
    showImage();
  }

  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[data-project]");
    if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;

    const selected = projects.find((item) => item.id === link.dataset.project);
    const selectedIndex = Number(link.dataset.image);
    if (!selected?.images[selectedIndex]) return;

    event.preventDefault();
    opener = link;
    project = selected;
    index = selectedIndex;
    title.textContent = project.title;
    previous.hidden = next.hidden = project.images.length === 1;
    showImage();
    dialog.showModal();
  });

  close.addEventListener("click", () => dialog.close());
  previous.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  zoom.addEventListener("click", () => setZoom(!view.classList.contains("zoomed")));
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    img.removeAttribute("src");
    opener?.focus({ preventScroll: true });
  });
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "Tab") {
      const first = event.shiftKey ? close : zoom;
      const last = event.shiftKey ? zoom : close;
      if (document.activeElement === first) {
        event.preventDefault();
        last.focus();
      }
      return;
    }
    if (event.target === view && view.classList.contains("zoomed")) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      move(event.key === "ArrowLeft" ? -1 : 1);
    }
  });
  window.addEventListener("resize", () => {
    if (dialog.open && view.classList.contains("zoomed")) setZoom(true);
  });
})();
