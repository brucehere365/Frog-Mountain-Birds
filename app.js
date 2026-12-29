"use strict";

// The colour groups, in the order they appear on the page.
const GROUPS = [
  ["red-orange", "Red & Orange"],
  ["yellow", "Yellow"],
  ["green", "Green"],
  ["blue-purple", "Blue & Purple"],
  ["brown", "Brown"],
  ["grey", "Grey"],
  ["black", "Black"],
  ["black-white", "Black & White"],
];

const byName = (a, b) => a.name.localeCompare(b.name, "en");
const bySmall = (a, b) => a.grams - b.grams || byName(a, b);
const byBig = (a, b) => b.grams - a.grams || byName(a, b);
const groupIndex = (bird) => GROUPS.findIndex(([key]) => key === bird.colour);
const SORTS = {
  small: bySmall,
  big: byBig,
  colour: (a, b) => groupIndex(a) - groupIndex(b) || bySmall(a, b),
  az: byName,
  spotted: bySmall,
};

const $ = (id) => document.getElementById(id);
const picture = (bird) => `images/${bird.id}.webp`;

function weightText(grams) {
  return grams < 1000 ? `about ${grams} g` : `about ${Number((grams / 1000).toFixed(1))} kg`;
}

function make(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

/* ---------- Spotted birds ----------
   The list numbers of ticked birds, remembered on this phone. */

const SPOTTED_KEY = "frog-birds-spotted";
let spotted = new Set();
try {
  spotted = new Set(JSON.parse(localStorage.getItem(SPOTTED_KEY)) || []);
} catch { /* nothing saved yet */ }

function setSpotted(no, isSpotted) {
  if (isSpotted) spotted.add(no);
  else spotted.delete(no);
  try {
    localStorage.setItem(SPOTTED_KEY, JSON.stringify([...spotted]));
  } catch { /* the phone will not let us save */ }
  plates.get(no).querySelector("input").checked = isSpotted;
  if (no === currentNo) $("big-tick").checked = isSpotted;
  const count = $("spotted-count");
  if (count) count.textContent = spottedText();
}

const spottedText = () => `Spotted: ${spotted.size} of ${BIRDS.length}`;

/* ---------- The page of plates ---------- */

let order = []; // the birds in the order now on screen

// Each small plate is made once, then only moved around when sorting.
const plates = new Map(BIRDS.map((bird) => {
  const item = make("li");
  const button = make("button", "plate");
  button.type = "button";
  const img = make("img");
  img.loading = "lazy";
  img.decoding = "async";
  img.alt = "";
  img.src = picture(bird);
  button.append(
    make("span", "plate-no", `Plate No. ${bird.no}`),
    img,
    make("span", "name", bird.name),
    make("span", "weight", weightText(bird.grams)),
  );
  button.addEventListener("click", () => openBird(bird.no));

  const label = make("label", "tick");
  const box = make("input");
  box.type = "checkbox";
  box.checked = spotted.has(bird.no);
  box.setAttribute("aria-label", `Spotted ${bird.name}`);
  box.addEventListener("change", () => setSpotted(bird.no, box.checked));
  label.append(box);
  item.append(button, label);
  return [bird.no, item];
}));

function makeGrid(birds) {
  const grid = make("ul", "grid");
  grid.append(...birds.map((bird) => plates.get(bird.no)));
  return grid;
}

function showSort(name) {
  order = [...BIRDS].sort(SORTS[name]);
  if (name === "spotted") order = order.filter((bird) => spotted.has(bird.no));
  if (name === "colour") {
    $("plates").replaceChildren(...GROUPS.map(([key, label]) => {
      const section = make("section");
      section.id = `group-${key}`;
      const title = make("h2", "group-title", label);
      title.prepend(make("span", `dot ${key}`));
      section.append(title, makeGrid(order.filter((bird) => bird.colour === key)));
      return section;
    }));
  } else if (name === "spotted") {
    // An unticked bird stays until the list is opened again, so a slip is easy to fix.
    const title = make("h2", "group-title", spottedText());
    title.id = "spotted-count";
    $("plates").replaceChildren(title, order.length
      ? makeGrid(order)
      : make("p", "empty", "No birds yet. Tick the box on a bird when you see one."));
  } else {
    $("plates").replaceChildren(makeGrid(order));
  }
  $("dots").hidden = name !== "colour";
  for (const button of document.querySelectorAll("[data-sort]")) {
    button.setAttribute("aria-pressed", String(button.dataset.sort === name));
  }
}

// Scroll so that an element sits just below the sort buttons.
function scrollBelowBar(element) {
  const top = element.getBoundingClientRect().top + window.scrollY - $("bar").offsetHeight;
  window.scrollTo(0, top);
}

for (const button of document.querySelectorAll("[data-sort]")) {
  button.addEventListener("click", () => {
    const barIsStuck = $("bar").getBoundingClientRect().top <= 0;
    showSort(button.dataset.sort);
    if (barIsStuck) scrollBelowBar($("plates"));
  });
}

for (const [key, label] of GROUPS) {
  const button = make("button");
  button.type = "button";
  button.setAttribute("aria-label", label);
  button.append(make("span", `dot ${key}`));
  button.addEventListener("click", () => scrollBelowBar($(`group-${key}`)));
  $("dots").append(button);
}

/* ---------- One big plate ----------
   Opening a bird adds a step to the browser history, so the phone's
   back button closes the bird instead of leaving the page. */

const dialog = $("big-plate");
let currentNo = null;
let goingBack = false;
let lastSwitch = -1000; // when a bird was last opened or closed

// A quick double tap should not also press whatever appears underneath.
window.addEventListener("click", (event) => {
  if (performance.now() - lastSwitch < 350) {
    event.preventDefault();
    event.stopPropagation();
  }
}, true);

function drawBird(no) {
  const bird = BIRDS.find((b) => b.no === no);
  const place = order.indexOf(bird);
  currentNo = no;

  const img = make("img");
  img.alt = bird.name;
  img.src = picture(bird);
  $("big-picture").replaceChildren(img);
  $("big-plate-no").textContent = `Plate No. ${bird.no}`;
  $("big-name").textContent = bird.name;
  $("big-latin").textContent = bird.id.replace("_", " ");
  $("big-tick").checked = spotted.has(no);
  $("big-note").hidden = !bird.heardOnly;
  $("big-weight").textContent = weightText(bird.grams);
  $("big-colour").textContent = GROUPS[groupIndex(bird)][1];
  $("big-number").textContent = `No. ${bird.no}`;
  $("previous").disabled = place === 0;
  $("next").disabled = place === order.length - 1;

  if (!dialog.open) {
    dialog.showModal();
    lastSwitch = performance.now();
  }
  document.querySelector(".big-page").scrollTop = 0;
}

function openBird(no) {
  if (dialog.open || goingBack) return;
  history.pushState({ bird: no }, "");
  drawBird(no);
}

function step(by) {
  const bird = order[order.findIndex((b) => b.no === currentNo) + by];
  if (!bird) return;
  history.replaceState({ bird: bird.no }, "");
  drawBird(bird.no);
}

$("big-tick").addEventListener("change", () => setSpotted(currentNo, $("big-tick").checked));
$("previous").addEventListener("click", () => step(-1));
$("next").addEventListener("click", () => step(1));
$("close").addEventListener("click", () => {
  dialog.close();
  lastSwitch = performance.now();
});

// Closed with the button (or the Escape key): remove the extra history step.
dialog.addEventListener("close", () => {
  if (history.state?.bird) {
    goingBack = true;
    history.back();
  }
});

// The phone's back (or forward) button was used.
window.addEventListener("popstate", () => {
  goingBack = false;
  if (history.state?.bird) drawBird(history.state.bird);
  else if (dialog.open) dialog.close();
});

showSort("small");
if (history.state?.bird) drawBird(history.state.bird); // page reloaded with a bird open

/* ---------- Saving everything for offline ---------- */

const say = (text) => { $("offline-status").textContent = text; };
let saving = false;

// Resolves once the service worker (which saves the page itself) is running.
function workerIsRunning(registration) {
  if (registration.active) return Promise.resolve();
  const worker = registration.installing || registration.waiting;
  return new Promise((resolve, reject) => {
    const check = () => {
      if (worker.state === "activated") resolve();
      if (worker.state === "redundant") reject(new Error("The page could not be saved"));
    };
    worker.addEventListener("statechange", check);
    check();
  });
}

async function savePicture(cache, url) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url);
      // Hotel wifi can answer with a login page, so check it really is a picture.
      const isPicture = (response.headers.get("content-type") || "").startsWith("image/");
      if (response.ok && isPicture) {
        await cache.put(url, response);
        return true;
      }
    } catch { /* no signal: try once more, then leave it for next time */ }
  }
  return false;
}

async function saveForOffline() {
  if (saving) return;
  if (!("serviceWorker" in navigator) || !("caches" in window)) {
    say("This browser can’t save the birds for offline");
    return;
  }
  saving = true;
  try {
    const running = navigator.serviceWorker
      .register("sw.js", { updateViaCache: "none" })
      .then(workerIsRunning);
    running.catch(() => {}); // dealt with below, after the pictures

    const cache = await caches.open(IMAGE_CACHE);
    const urls = BIRDS.map((bird) => new URL(picture(bird), document.baseURI).href);
    const alreadySaved = new Set((await cache.keys()).map((request) => request.url));
    const waiting = urls.filter((url) => !alreadySaved.has(url));
    let saved = urls.length - waiting.length;

    if (waiting.length) say(`Saving birds… ${saved} of ${urls.length}`);
    const helper = async () => {
      while (waiting.length) {
        if (await savePicture(cache, waiting.shift())) {
          saved++;
          say(`Saving birds… ${saved} of ${urls.length}`);
        }
      }
    };
    await Promise.all([helper(), helper(), helper(), helper()]);

    if (saved < urls.length) {
      say(`${saved} of ${urls.length} birds saved. Will try the rest next time`);
      return;
    }

    await running;
    const pageFiles = await Promise.all(PAGE_FILES.map((file) => caches.match(file)));
    if (!pageFiles.every(Boolean)) throw new Error("Part of the page is not saved");
    say("Ready for offline");

    // Everything is safe in the newest picture store, so older ones can go.
    for (const name of await caches.keys()) {
      if (name.startsWith("frog-birds-images-") && name !== IMAGE_CACHE) await caches.delete(name);
    }
  } catch {
    say("Not saved for offline yet. Will try again next time");
  } finally {
    saving = false;
  }
}

window.addEventListener("load", saveForOffline);
window.addEventListener("online", saveForOffline);
