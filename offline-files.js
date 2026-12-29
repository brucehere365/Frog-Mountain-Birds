// Used by both the page (app.js) and the offline helper (sw.js).
//
// CHANGED THE WEBSITE? Add 1 to PAGE_VERSION, or phones will keep the old page.
// CHANGED A PICTURE?   Add 1 to IMAGE_VERSION too (phones then download all pictures again).
const PAGE_VERSION = 2;
const IMAGE_VERSION = 1;

const PAGE_CACHE = `frog-birds-page-v${PAGE_VERSION}`;
const IMAGE_CACHE = `frog-birds-images-v${IMAGE_VERSION}`;

const PAGE_FILES = [
  "index.html",
  "style.css",
  "birds.js",
  "offline-files.js",
  "app.js",
  "manifest.webmanifest",
  "fonts/eb-garamond-latin-400-normal.woff2",
  "fonts/eb-garamond-latin-400-italic.woff2",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "icons/apple-touch-icon.png",
];
