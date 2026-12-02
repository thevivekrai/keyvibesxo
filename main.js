const root = document.documentElement;
root.classList.add("js");

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(pointer: fine)").matches;

const topBar = document.querySelector(".top");
const progress = document.querySelector(".progress span");

function onScroll() {
  const max = root.scrollHeight - window.innerHeight;
  const ratio = max > 0 ? window.scrollY / max : 0;
  progress.style.width = `${Math.min(100, ratio * 100)}%`;
  topBar.classList.toggle("is-stuck", window.scrollY > 8);
}

document.addEventListener("scroll", onScroll, { passive: true });
onScroll();

const menuBtn = document.querySelector(".menu-toggle");
const nav = document.querySelector("#site-nav");
const menuLabel = menuBtn.querySelector(".menu-label");

function setMenu(open) {
  nav.classList.toggle("is-open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
  menuLabel.textContent = open ? "Close" : "Menu";
}

menuBtn.addEventListener("click", () => {
  setMenu(!nav.classList.contains("is-open"));
});

nav.addEventListener("click", (event) => {
  if (event.target.closest("a")) setMenu(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav.classList.contains("is-open")) {
    setMenu(false);
    menuBtn.focus();
  }
});

const filterButtons = [...document.querySelectorAll(".filters button")];
const cards = [...document.querySelectorAll(".card")];
const countEl = document.querySelector(".count");
const emptyEl = document.querySelector(".empty");
const filterLabels = {
  all: "previews",
  acrylic: "acrylic previews",
  enamel: "enamel previews",
  metal: "metal previews",
};

function applyFilter(name) {
  let shown = 0;
  cards.forEach((card) => {
    const match = name === "all" || card.dataset.material === name;
    card.classList.toggle("is-out", !match);
    if (match) shown += 1;
  });
  countEl.textContent = `${shown} ${filterLabels[name]}`;
  emptyEl.hidden = shown !== 0;
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    filterButtons.forEach((item) => {
      item.setAttribute("aria-pressed", String(item === button));
    });
    applyFilter(button.dataset.filter);
  });
});

const dialog = document.querySelector("#quick-look");
const qlMedia = document.querySelector("#ql-media");
const qlTitle = document.querySelector("#ql-title");
const qlMat = document.querySelector(".ql-mat");
const qlBlurb = document.querySelector(".ql-blurb");
const qlDetail = document.querySelector(".ql-detail");
let opener = null;

function openLook(card, button) {
  const charm = card.querySelector(".charm");
  opener = button;
  qlMedia.replaceChildren(charm.cloneNode(true));
  qlTitle.textContent = card.querySelector("h3").textContent;
  qlMat.textContent = card.querySelector(".mat").textContent;
  qlBlurb.textContent = card.querySelector(".blurb").textContent;
  qlDetail.textContent = card.dataset.detail || "";
  const style = getComputedStyle(card);
  qlMedia.style.setProperty("--wash", style.getPropertyValue("--wash"));
  qlMedia.style.setProperty("--enamel", style.getPropertyValue("--enamel"));
  dialog.showModal();
}

document.querySelector(".grid").addEventListener("click", (event) => {
  const card = event.target.closest(".card");
  if (!card || card.classList.contains("is-out")) return;
  const button = event.target.closest(".look");
  const selection = window.getSelection();
  if (!button && selection && !selection.isCollapsed) return;
  openLook(card, button || card.querySelector(".look"));
});

dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());

dialog.addEventListener("click", (event) => {
  const rect = dialog.getBoundingClientRect();
  const inside =
    event.clientX >= rect.left &&
    event.clientX <= rect.right &&
    event.clientY >= rect.top &&
    event.clientY <= rect.bottom;
  if (!inside) dialog.close();
});

dialog.addEventListener("close", () => {
  if (opener) opener.focus();
});

const revealables = document.querySelectorAll(".reveal");
if (!reduceMotion && "IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.16, rootMargin: "0px 0px -8% 0px" }
  );
  revealables.forEach((element) => observer.observe(element));
} else {
  revealables.forEach((element) => element.classList.add("in"));
}

if (!reduceMotion && finePointer) {
  const stage = document.querySelector(".stage");
  stage.addEventListener("pointermove", (event) => {
    const rect = stage.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    stage.style.setProperty("--px", `${(x * 16).toFixed(2)}px`);
    stage.style.setProperty("--py", `${(y * 12).toFixed(2)}px`);
  });
  stage.addEventListener("pointerleave", () => {
    stage.style.setProperty("--px", "0px");
    stage.style.setProperty("--py", "0px");
  });

  cards.forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      card.style.setProperty("--spin", `${(x * -12).toFixed(2)}deg`);
    });
    card.addEventListener("pointerleave", () => {
      card.style.removeProperty("--spin");
    });
  });

  const cursor = document.querySelector(".cursor");
  root.classList.add("has-cursor");
  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;
  let frame = 0;

  function paintCursor() {
    currentX += (targetX - currentX) * 0.28;
    currentY += (targetY - currentY) * 0.28;
    cursor.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%)`;
    if (Math.abs(targetX - currentX) > 0.4 || Math.abs(targetY - currentY) > 0.4) {
      frame = requestAnimationFrame(paintCursor);
    } else {
      frame = 0;
    }
  }

  window.addEventListener(
    "pointermove",
    (event) => {
      targetX = event.clientX;
      targetY = event.clientY;
      cursor.classList.add("is-on");
      cursor.classList.toggle("is-hot", Boolean(event.target.closest("a, button, .card")));
      if (!frame) frame = requestAnimationFrame(paintCursor);
    },
    { passive: true }
  );

  document.addEventListener("pointerleave", () => {
    cursor.classList.remove("is-on");
  });
}
