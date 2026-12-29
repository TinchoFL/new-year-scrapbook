const albumSections = new Set(["#inicio", "#recuerdos", "#contenido"]);
if (albumSections.has(window.location.hash)) {
  window.location.replace(`album.html${window.location.search}${window.location.hash}`);
}

const answers = document.getElementById("answers");
const yes = document.getElementById("answer-yes");
const no = document.getElementById("answer-no");
const status = document.getElementById("answer-status");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const directions = [0, -.65, .65, -1.3, 1.3, -2, 2, Math.PI];

function resetMagnet() {
  no.style.removeProperty("--magnet-x");
  no.style.removeProperty("--magnet-y");
}

function repel(event, touch = false) {
  if (reducedMotion.matches || no.matches(":focus-visible")) return;

  const field = answers.getBoundingClientRect();
  const button = no.getBoundingClientRect();
  const centerX = button.left + button.width / 2 - field.left;
  const centerY = button.top + button.height / 2 - field.top;
  const cursorX = event.clientX - field.left;
  const cursorY = event.clientY - field.top;
  const distanceX = centerX - cursorX;
  const distanceY = centerY - cursorY;
  const distance = Math.hypot(distanceX, distanceY);
  const radius = no.offsetWidth / 2 + 47;
  if (!touch && distance >= radius) return;

  const angle = distance > 1 ? Math.atan2(distanceY, distanceX) : Math.PI / 6;
  const push = touch ? 112 : 27 + (radius - distance) * .95;
  const baseX = no.offsetLeft + no.offsetWidth / 2;
  const baseY = no.offsetTop + no.offsetHeight / 2;
  const minX = Math.min(baseX, yes.getBoundingClientRect().right - field.left + button.width / 2 + 6);
  const maxX = Math.max(baseX, field.width - button.width / 2 - 3);
  const minY = button.height / 2 + 2;
  const maxY = field.height - button.height / 2 - 2;

  let destination;
  let bestScore = distance;
  for (const rotation of directions) {
    const x = Math.min(maxX, Math.max(minX, centerX + Math.cos(angle + rotation) * push));
    const y = Math.min(maxY, Math.max(minY, centerY + Math.sin(angle + rotation) * push));
    const score = Math.hypot(x - cursorX, y - cursorY) - Math.abs(rotation) * 3;
    if (score > bestScore) {
      bestScore = score;
      destination = { x, y };
    }
  }

  if (destination) {
    no.style.setProperty("--magnet-x", `${destination.x - baseX}px`);
    no.style.setProperty("--magnet-y", `${destination.y - baseY}px`);
  }
}

answers.addEventListener("pointermove", (event) => {
  if (event.pointerType !== "touch") repel(event);
});

answers.addEventListener("pointerleave", (event) => {
  if (event.pointerType !== "touch") resetMagnet();
});

no.addEventListener("pointerdown", (event) => {
  if (reducedMotion.matches) return;
  event.preventDefault();
  repel(event, true);
});

no.addEventListener("click", (event) => {
  if (event.detail === 0 || reducedMotion.matches) {
    status.textContent = "Uy, ese botón es tímido.";
  }
});

window.addEventListener("resize", resetMagnet);
reducedMotion.addEventListener("change", resetMagnet);
