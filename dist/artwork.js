const figure = document.querySelector(".hero-art");
const image = figure.querySelector("img");
const video = figure.querySelector("video");
const toggle = figure.querySelector("[data-artwork-toggle]");
const source = figure.querySelector("[data-artwork-source]");
const credit = figure.querySelector("[data-artwork-credit]");
const license = figure.querySelector("[data-artwork-license]");
const changes = figure.querySelector("[data-artwork-changes]");

const defaultArtwork = {
  file: image.getAttribute("src"),
  alt: image.alt,
  title: source.textContent,
  credit: credit.textContent,
  source: source.href,
  license: { href: license.href, label: license.textContent },
};
const publicDomain = {
  label: "Public domain",
  href: "https://creativecommons.org/publicdomain/mark/1.0/",
};
const shareAlike = {
  label: "CC BY-SA 4.0",
  href: "https://creativecommons.org/licenses/by-sa/4.0/",
};
const artworks = [
  defaultArtwork,
  {
    file: "assets/cole-catskill-creek.webp",
    title: 'Study for "Catskill Creek"',
    alt: "A broad Catskill landscape beneath a sky of warm orange and pink clouds",
    credit: "Thomas Cole, c. 1844/1845 · National Gallery of Art",
    source: "https://www.nga.gov/artworks/106485-study-catskill-creek",
    license: publicDomain,
  },
  {
    file: "assets/doughty-hudson-autumn.webp",
    title: "View on the Hudson in Autumn",
    alt: "Autumn trees and rolling hills beside a broad stretch of the Hudson River",
    credit: "Thomas Doughty, 1850 · National Gallery of Art",
    source: "https://www.nga.gov/artworks/195077-view-hudson-autumn",
    license: publicDomain,
  },
  {
    file: "assets/storm-king-breakneck.webp",
    title: "Storm King Mountain from Breakneck Ridge",
    alt: "Wooded Storm King Mountain rising above the Hudson River, with another ridge in the distance",
    credit: "PointsofNoReturn, 2010",
    source: "https://commons.wikimedia.org/wiki/File:Storm_King_Mountain_from_Breakneck_Ridge.JPG",
    license: shareAlike,
  },
  {
    file: "assets/yosemite-tunnel-view.webp",
    title: "Tunnel View at Yosemite",
    alt: "A panoramic view of Yosemite Valley, with steep granite cliffs above the forest",
    credit: "Dllu, 2021",
    source: "https://commons.wikimedia.org/wiki/File:Tunnel_view_at_Yosemite_dllu.jpg",
    license: shareAlike,
  },
  {
    file: "assets/hudson-west-bank.webp",
    title: "Western bank of the Hudson River",
    alt: "The wooded western bank of the Hudson River and tracks along its shore, viewed from the Poughkeepsie walkway",
    credit: "Juliancolton, 2010",
    source: "https://commons.wikimedia.org/wiki/File:Western_bank_of_Hudson_River.JPG",
    license: publicDomain,
  },
  {
    file: "assets/bierstadt-sierra-nevada.webp",
    title: "Among the Sierra Nevada, California",
    alt: "Albert Bierstadt’s painting of sunlit peaks above a clear lake with deer on the shore",
    credit: "Albert Bierstadt, 1868 · Smithsonian American Art Museum",
    source: "https://commons.wikimedia.org/wiki/File:Among_the_Sierra_Nevada,_California-saam_1977.107.1.jpg",
    license: {
      label: "CC0 1.0",
      href: "https://creativecommons.org/publicdomain/zero/1.0/",
    },
  },
  {
    file: "assets/cole-early-autumn.webp",
    title: "View on the Catskill—Early Autumn",
    alt: "A farmhouse and early autumn trees beside Catskill Creek in New York",
    credit: "Thomas Cole, 1836–37 · The Metropolitan Museum of Art",
    source: "https://www.metmuseum.org/art/collection/search/10501",
    license: publicDomain,
  },
  {
    file: "assets/lauterbrunnen-valley.webp",
    title: "Lauterbrunnen Valley, Switzerland",
    alt: "A Swiss alpine village and green meadows between steep mountain walls",
    credit: "kuhnmi, 2020",
    source: "https://commons.wikimedia.org/wiki/File:Lauterbrunnen_Valley_(50094290591).jpg",
    license: {
      label: "CC BY 2.0",
      href: "https://creativecommons.org/licenses/by/2.0/",
    },
  },
  {
    file: "assets/mars-valles-marineris.webp",
    title: "Valles Marineris, Mars",
    alt: "An orbital mosaic showing the vast Martian canyon system and its branching valleys",
    credit: "NASA/JPL/ASU · Labels by Jim Secosky",
    source: "https://commons.wikimedia.org/wiki/File:Valles_Marineris.jpg",
    license: publicDomain,
  },
  {
    file: "assets/cold-spring-waterfront.webp",
    title: "Cold Spring Waterfront, New York",
    alt: "The village waterfront along the Hudson River in Cold Spring, New York",
    credit: "Alexisrael, 2012",
    source: "https://commons.wikimedia.org/wiki/File:Cold_Spring_Waterfront.JPG",
    license: {
      label: "CC BY-SA 3.0",
      href: "https://creativecommons.org/licenses/by-sa/3.0/",
    },
  },
  {
    file: "assets/wadi-rum.webp",
    title: "Wadi Rum, Jordan",
    alt: "A panorama of the desert valley and sandstone massifs of Wadi Rum",
    credit: "David Bjorgen, 2005",
    source: "https://commons.wikimedia.org/wiki/File:Wadi_Rum_Panorama.jpg",
    license: {
      label: "CC BY-SA 2.5",
      href: "https://creativecommons.org/licenses/by-sa/2.5/",
    },
  },
  {
    file: "assets/peru-sacred-valley.webp",
    title: "Cusco and the Sacred Valley, Peru",
    alt: "A mountain landscape in Peru’s Cusco region",
    credit: "David Berkowitz, 2010",
    source: "https://commons.wikimedia.org/wiki/File:Cusco_and_Sacred_Valley_-_Peru.jpg",
    license: {
      label: "CC BY 2.0",
      href: "https://creativecommons.org/licenses/by/2.0/",
    },
  },
  {
    file: "assets/kensett-hudson-river.webp",
    title: "Hudson River Scene",
    alt: "Sunlit hills frame the calm Hudson River near West Point, New York",
    credit: "John Frederick Kensett, 1857 · The Metropolitan Museum of Art",
    source: "https://www.metmuseum.org/art/collection/search/11310",
    license: publicDomain,
  },
  {
    file: "assets/hunza-valley.webp",
    title: "Hunza Valley, Pakistan",
    alt: "Settlements and fields in the Hunza Valley beneath rugged mountains",
    credit: "Najeebmahmud, 2016",
    source: "https://commons.wikimedia.org/wiki/File:Hugging_the_Mountains_-_Hunza_Valley.jpg",
    license: shareAlike,
  },
  {
    file: "assets/webb-tarantula-nebula.webp",
    title: "Tarantula Nebula, Large Magellanic Cloud",
    alt: "Webb infrared image of a cavity and ridges of gas and dust in the Tarantula Nebula",
    credit: "NASA, ESA, CSA, and STScI",
    source: "https://esawebb.org/images/weic2212a/",
    license: {
      label: "CC BY 4.0",
      href: "https://creativecommons.org/licenses/by/4.0/",
    },
  },
  {
    file: "assets/douro-valley.webp",
    title: "Douro Valley near Pinhão, Portugal",
    alt: "The Douro River winding between hillsides near Pinhão in northern Portugal",
    credit: "Turismoenportugal",
    source: "https://commons.wikimedia.org/wiki/File:Douro_Valley.jpg",
    license: {
      label: "CC BY-SA 3.0",
      href: "https://creativecommons.org/licenses/by-sa/3.0/",
    },
  },
];

const videoNames = [
  "cold-spring-waterfront", "cole-early-autumn", "hunza-valley",
  "kensett-hudson-river", "lauterbrunnen-valley", "mars-valles-marineris",
  "wadi-rum", "douro-valley", "peru-sacred-valley", "webb-tarantula-nebula",
];
const videos = videoNames.map(name => ({
  ...artworks.find(artwork => artwork.file === `assets/${name}.webp`),
  video: `assets/banner-video/${name}-10s.mp4`,
  illustrative: name === "mars-valles-marineris" || name === "webb-tarantula-nebula",
}));
const slides = artworks.flatMap((artwork, index) => {
  const start = Math.ceil(index * videos.length / artworks.length);
  const end = Math.ceil((index + 1) * videos.length / artworks.length);
  return [artwork, ...videos.slice(start, end)];
});

const slideDuration = 10_000;
const storageKey = "all-medicine.homepage-artwork";
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let enabled = !reducedMotion.matches;
let currentSlide = defaultArtwork;
let index = 0;
let timer;

function previousSlide() {
  try {
    const key = sessionStorage.getItem(storageKey);
    return slides.findIndex(slide => (slide.video || slide.file) === key);
  } catch {
    return -1;
  }
}

function resetTimer() {
  clearTimeout(timer);
  if (enabled && !document.hidden) timer = setTimeout(advance, slideDuration);
}

function hideVideo() {
  video.pause();
  video.hidden = true;
  image.hidden = false;
}

function playVideo() {
  if (!enabled || document.hidden || !currentSlide.video) return;
  const slide = currentSlide;
  // Expose the poster before requesting playback so the video is on-screen.
  video.hidden = false;
  image.hidden = true;
  video.play().catch(() => {
    if (currentSlide === slide) hideVideo();
  });
}

function showSlide(slide) {
  currentSlide = slide;
  hideVideo();
  video.removeAttribute("src");
  video.load();

  image.src = slide.file;
  image.alt = slide.alt;
  source.href = slide.source;
  source.textContent = slide.title;
  credit.textContent = slide.credit;
  license.href = slide.license.href;
  license.textContent = slide.license.label;
  changes.hidden = slide === defaultArtwork;
  changes.textContent = slide.video
    ? ` · Animated adaptation${slide.illustrative ? " (illustrative motion)" : ""}`
    : " · Resized and cropped for display";

  if (slide.video) {
    video.poster = slide.file;
    video.setAttribute("aria-label", slide.alt);
    video.src = slide.video;
    playVideo();
  }
  try {
    sessionStorage.setItem(storageKey, slide.video || slide.file);
  } catch {
    // Playback remains available without session storage.
  }
  resetTimer();
}

function advance() {
  if (!enabled || document.hidden) return;
  if (source === document.activeElement || license === document.activeElement) {
    resetTimer();
    return;
  }
  index = (index + 1) % slides.length;
  showSlide(slides[index]);
}

function updatePlayback() {
  toggle.textContent = enabled ? "Pause slideshow" : "Play slideshow";
  if (!enabled || document.hidden) video.pause();
  else playVideo();
  resetTimer();
}

video.addEventListener("playing", () => {
  if (!enabled || document.hidden || !currentSlide.video) return;
  video.hidden = false;
  image.hidden = true;
  resetTimer();
});
video.addEventListener("ended", advance);
video.addEventListener("error", hideVideo);
toggle.addEventListener("click", () => {
  enabled = !enabled;
  updatePlayback();
});
reducedMotion.addEventListener("change", () => {
  enabled = !reducedMotion.matches;
  if (!enabled) hideVideo();
  updatePlayback();
});
document.addEventListener("visibilitychange", updatePlayback);

toggle.hidden = false;
toggle.textContent = enabled ? "Pause slideshow" : "Play slideshow";
if (enabled) {
  index = (previousSlide() + 1) % slides.length;
  showSlide(slides[index]);
}
