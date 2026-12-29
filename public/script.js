const { anio, fotos } = window.historia;
const byId = (id) => document.getElementById(id);
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const months = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
];
const periods = ["Todos", "Ene–Mar", "Abr–Jun", "Jul–Sep", "Oct–Dic"];
const formatNumber = (value) => String(value).padStart(2, "0");

document.querySelectorAll("[data-new-year]").forEach((label) => { label.textContent = anio + 1; });

const groupedPhotos = months.map(() => []);
for (const photo of fotos) {
  if (Number.isInteger(photo.mes) && groupedPhotos[photo.mes - 1]) {
    groupedPhotos[photo.mes - 1].push(photo);
  }
}
for (let count = groupedPhotos.flat().length; count < 48; count++) {
  const smallest = Math.min(...groupedPhotos.map((month) => month.length));
  groupedPhotos.find((month) => month.length === smallest).push({});
}
const memories = groupedPhotos.flatMap((photos, month) => photos.map((photo) => ({
  ...photo,
  month: months[month],
  period: Math.floor(month / 3) + 1
}))).map((photo, index) => ({ ...photo, number: index + 1 }));
const featured = periods.slice(1).flatMap((_, index) => {
  const group = memories.filter((photo) => photo.period === index + 1);
  const withImages = group.filter((photo) => photo.archivo);
  if (withImages.length >= 2) return withImages.slice(0, 2);
  if (group.length < 2) return group;
  if (withImages.length) return [withImages[0], group.find((photo) => !photo.archivo)];
  return [group[0], group[Math.floor(group.length / 2)]];
}).sort((first, second) => first.number - second.number);

const gallery = byId("gallery");
const filters = byId("filters");
const galleryToggle = byId("gallery-toggle");
const album = byId("recuerdos");
const chapterPrevious = byId("chapter-prev");
const chapterNext = byId("chapter-next");
const lightbox = byId("lightbox");
const lightboxMedia = byId("lightbox-media");
let albumView = "pages";
let currentMonth = 0;
let currentPeriod = 0;
let showAll = false;
let galleryPhotos = [];
let photoIndex = 0;
let lastPhotoButton;

function createSpan(text, className) {
  const span = document.createElement("span");
  span.className = className;
  span.textContent = text;
  return span;
}

const cutStyles = ["red", "cream", "yellow", "black", "blue", "pink", "purple", "green"];
for (const heading of document.querySelectorAll("[data-collage]")) {
  const lines = [...heading.children];
  heading.setAttribute("aria-label", lines.map((line) => line.textContent.trim()).join(" "));
  let styleIndex = Number(heading.dataset.collage);

  for (const line of lines) {
    const words = line.textContent.trim().split(/\s+/);
    line.setAttribute("aria-hidden", "true");
    line.replaceChildren();
    for (const word of words) {
      if (line.childNodes.length) line.append(" ");
      const cutWord = createSpan("", "cut-word");
      for (const character of word) {
        if (character === "," || character === ".") {
          cutWord.append(createSpan(character, "cut-punctuation"));
        } else {
          const style = cutStyles[styleIndex++ % cutStyles.length];
          cutWord.append(createSpan(character, `cut-letter cut-${style}`));
        }
      }
      line.append(cutWord);
    }
  }
}

const coverPhoto = memories.find((photo) => photo.archivo);
if (coverPhoto) {
  const coverImage = document.createElement("img");
  coverImage.alt = "";
  coverImage.decoding = "async";
  coverImage.addEventListener("error", () => coverImage.remove(), { once: true });
  coverImage.src = coverPhoto.archivo;
  byId("cover-memory-photo").append(coverImage);
}

function fillPhoto(container, photo, lazy = false) {
  container.className = `${container.classList[0]} tone-${photo.period}`;
  const icon = createSpan("", "photo-icon");
  icon.setAttribute("aria-hidden", "true");
  const placeholder = createSpan(`Foto ${formatNumber(photo.number)}`, "photo-placeholder");
  container.replaceChildren(icon, placeholder);

  if (!photo.archivo) return;
  const image = document.createElement("img");
  image.alt = photo.alt || photo.titulo || `Recuerdo de ${photo.month.toLowerCase()}`;
  image.decoding = "async";
  if (lazy) image.loading = "lazy";
  image.addEventListener("error", () => {
    if (!container.contains(image)) return;
    container.classList.remove("has-image");
    container.replaceChildren(icon, placeholder);
  }, { once: true });
  image.src = photo.archivo;
  container.classList.add("has-image");
  container.replaceChildren(image);
}

function makePhotoCard(photo, index) {
  const button = document.createElement("button");
  button.className = "photo-card";
  button.type = "button";
  button.style.setProperty("--stagger", `${Math.min(index, 7) * 35}ms`);
  button.setAttribute("aria-label", `Abrir foto ${formatNumber(photo.number)} · ${photo.titulo || photo.month}`);
  button.setAttribute("aria-haspopup", "dialog");

  const media = document.createElement("div");
  media.className = "photo-media";
  media.setAttribute("aria-hidden", "true");
  fillPhoto(media, photo, true);

  const meta = createSpan("", "photo-meta");
  const arrow = createSpan("↑", "photo-arrow diagonal-arrow");
  arrow.setAttribute("aria-hidden", "true");
  const caption = albumView === "pages" ? `Foto ${formatNumber(photo.number)}` : photo.month;
  meta.append(createSpan(photo.titulo || caption, "photo-name"), arrow);
  button.append(media, meta);
  button.addEventListener("click", () => {
    lastPhotoButton = button;
    photoIndex = index;
    updateLightbox();
    lightbox.showModal();
  });
  return button;
}

const filterButtons = periods.map((label, index) => {
  const button = document.createElement("button");
  button.className = "filter";
  button.type = "button";
  button.textContent = label;
  button.setAttribute("aria-controls", "gallery");
  button.addEventListener("click", () => {
    currentPeriod = index;
    showAll = false;
    renderGallery();
  });
  filters.append(button);
  return button;
});

function renderGallery() {
  const pages = albumView === "pages";
  if (pages) {
    galleryPhotos = memories.filter((photo) => photo.month === months[currentMonth]);
    byId("chapter-title").textContent = months[currentMonth];
    byId("chapter-position").textContent = `Página ${currentMonth + 1} de ${months.length}`;
    chapterPrevious.disabled = currentMonth === 0;
    byId("chapter-next-label").textContent = months[currentMonth + 1] || "Ver todo el álbum";
  } else if (currentPeriod) {
    galleryPhotos = memories.filter((photo) => photo.period === currentPeriod);
  } else {
    galleryPhotos = showAll ? memories : featured;
  }
  filterButtons.forEach((button, index) => {
    button.setAttribute("aria-pressed", String(index === currentPeriod));
  });
  album.dataset.view = albumView;
  byId("album-chapter").hidden = !pages;
  byId("gallery-filters").hidden = pages;
  byId("view-pages").setAttribute("aria-pressed", String(pages));
  byId("view-gallery").setAttribute("aria-pressed", String(!pages));
  gallery.replaceChildren(...galleryPhotos.map(makePhotoCard));
  byId("empty-chapter").hidden = Boolean(galleryPhotos.length);

  const count = galleryPhotos.length;
  const countLabel = count === 1 ? "1 recuerdo" : `${count} recuerdos`;
  byId("gallery-count").textContent = count === memories.length || currentPeriod
    ? countLabel
    : `${count} de ${memories.length} recuerdos`;
  galleryToggle.hidden = pages || Boolean(currentPeriod) || featured.length >= memories.length;
  galleryToggle.setAttribute("aria-expanded", String(showAll));
  byId("gallery-toggle-label").textContent = showAll ? "Ver menos recuerdos" : `Ver los ${memories.length} recuerdos`;
  galleryToggle.lastElementChild.textContent = showAll ? "↑" : "↓";
}

function selectAlbumView(view) {
  if (albumView === view) return;
  albumView = view;
  renderGallery();
}

byId("view-pages").addEventListener("click", () => selectAlbumView("pages"));
byId("view-gallery").addEventListener("click", () => selectAlbumView("gallery"));
byId("start-album").addEventListener("click", () => {
  albumView = "pages";
  currentMonth = 0;
  renderGallery();
});

chapterPrevious.addEventListener("click", () => {
  currentMonth -= 1;
  renderGallery();
  if (chapterPrevious.disabled) chapterNext.focus({ preventScroll: true });
});

chapterNext.addEventListener("click", () => {
  if (currentMonth === months.length - 1) {
    currentPeriod = 0;
    showAll = true;
    selectAlbumView("gallery");
    byId("view-gallery").focus();
    return;
  }
  currentMonth += 1;
  renderGallery();
});

galleryToggle.addEventListener("click", () => {
  showAll = !showAll;
  renderGallery();
  if (showAll) {
    const firstCard = gallery.firstElementChild;
    firstCard.focus({ preventScroll: true });
    gallery.scrollIntoView({ block: "start" });
  } else {
    galleryToggle.scrollIntoView({ block: "nearest" });
  }
});

function updateLightbox() {
  const photo = galleryPhotos[photoIndex];
  fillPhoto(lightboxMedia, photo);
  byId("lightbox-title").textContent = photo.titulo || photo.month;
  const position = `${photoIndex + 1} / ${galleryPhotos.length}`;
  const detail = [photo.titulo && photo.month, photo.detalle].filter(Boolean).join(" · ");
  byId("lightbox-caption").textContent = detail ? `${detail} · ${position}` : position;
  byId("lightbox-prev").disabled = galleryPhotos.length < 2;
  byId("lightbox-next").disabled = galleryPhotos.length < 2;
}

function movePhoto(direction) {
  photoIndex = (photoIndex + direction + galleryPhotos.length) % galleryPhotos.length;
  updateLightbox();
}

byId("lightbox-close").addEventListener("click", () => lightbox.close());
byId("lightbox-prev").addEventListener("click", () => movePhoto(-1));
byId("lightbox-next").addEventListener("click", () => movePhoto(1));
lightbox.addEventListener("close", () => lastPhotoButton?.focus({ preventScroll: true }));
lightbox.addEventListener("click", (event) => {
  if (event.target === lightbox) lightbox.close();
});
lightbox.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    movePhoto(event.key === "ArrowLeft" ? -1 : 1);
  }
});
renderGallery();

const colors = ["#bc4368", "#c4832e", "#bf76a5", "#e2899f"];
const random = (min, max) => min + Math.random() * (max - min);

function addSparks(container, count) {
  for (let index = 0; index < count; index++) {
    const spark = createSpan("", "spark");
    spark.style.left = `${random(2, 98)}%`;
    spark.style.top = `${random(4, 96)}%`;
    spark.style.setProperty("--size", `${random(1, 3)}px`);
    spark.style.setProperty("--duration", `${random(2.6, 6.4)}s`);
    spark.style.setProperty("--delay", `${random(-7, 0)}s`);
    spark.style.setProperty("--glow", colors[index % colors.length]);
    container.append(spark);
  }
}
addSparks(document.querySelector(".sky-sparks"), 50);

const canvas = byId("celebration");
const context = canvas.getContext("2d");
let animationFrame = 0;
let particles = [];

function celebrate(x, y, count) {
  if (reducedMotion.matches || !context) return;
  if (!animationFrame) {
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * scale);
    canvas.height = Math.round(window.innerHeight * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
  }

  for (let index = 0; index < count; index++) {
    const angle = random(0, Math.PI * 2);
    const speed = random(1.4, 5.2);
    particles.push({
      x, y, dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed - 1.4,
      size: random(.7, 2.2), life: random(.65, 1),
      color: colors[index % colors.length]
    });
  }
  if (!animationFrame) animationFrame = requestAnimationFrame(drawCelebration);
}

function drawCelebration() {
  context.clearRect(0, 0, window.innerWidth, window.innerHeight);
  for (const particle of particles) {
    particle.x += particle.dx;
    particle.y += particle.dy;
    particle.dx *= .985;
    particle.dy += .052;
    particle.life -= .014;
    context.globalAlpha = Math.max(0, particle.life);
    context.fillStyle = particle.color;
    context.beginPath();
    context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    context.fill();
  }
  particles = particles.filter((particle) => particle.life > 0);
  animationFrame = particles.length ? requestAnimationFrame(drawCelebration) : 0;
  if (!animationFrame) context.clearRect(0, 0, window.innerWidth, window.innerHeight);
}

const targetDate = new Date(anio + 1, 0, 1).getTime();
const clockValues = [...document.querySelectorAll("[data-time]")];
let previouslyCounting = false;
let countdownInterval;

function updateCountdown() {
  const remaining = targetDate - Date.now();
  if (remaining <= 0) {
    clearInterval(countdownInterval);
    byId("countdown-title").textContent = `¡Feliz ${anio + 1}!`;
    byId("countdown-clock").hidden = true;
    if (previouslyCounting) celebrate(window.innerWidth * .75, window.innerHeight * .33, 110);
    return;
  }
  previouslyCounting = true;
  const seconds = Math.floor(remaining / 1000);
  const values = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
  clockValues.forEach((value, index) => { value.textContent = formatNumber(values[index]); });
}

countdownInterval = setInterval(updateCountdown, 1000);
updateCountdown();

const navLinks = [...document.querySelectorAll(".navigation a")];
const sections = navLinks.map((link) => document.querySelector(link.hash));
let navFrame = 0;

function syncNavigation() {
  const headerBottom = document.querySelector(".site-header").getBoundingClientRect().bottom;
  const active = sections.findLastIndex((section) => section.getBoundingClientRect().top <= headerBottom + 15);
  navLinks.forEach((link, index) => {
    if (index === Math.max(0, active)) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
  navFrame = 0;
}

window.addEventListener("scroll", () => {
  if (!navFrame) navFrame = requestAnimationFrame(syncNavigation);
}, { passive: true });
syncNavigation();
