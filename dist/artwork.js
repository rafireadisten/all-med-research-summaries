import { regionalScenery } from "./regional-scenery.js";

const figure = document.querySelector(".artwork-banner");
const image = figure.querySelector("img");
const video = figure.querySelector("video");
const toggle = figure.querySelector("[data-artwork-toggle]");
const source = figure.querySelector("[data-artwork-source]");
const credit = figure.querySelector("[data-artwork-credit]");
const license = figure.querySelector("[data-artwork-license]");
const changes = figure.querySelector("[data-artwork-changes]");

const defaultArtwork = {
  file: image.src,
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
  ...regionalScenery,
  ...[
  {
    "title": "The Mall, Central Park",
    "credit": "Maurice Prendergast, 1900–1903 · National Gallery of Art",
    "source": "https://www.nga.gov/artworks/76216-mall-central-park",
    "file": "https://api.nga.gov/iiif/9b310ad8-1929-4f07-a2bc-015db9c75eb1/full/%21800%2C800/0/default.jpg",
    "alt": "The Mall, Central Park",
    "license": {
      "label": "Public domain",
      "href": "https://creativecommons.org/publicdomain/mark/1.0/"
    }
  },
  {
    "title": "The Bridge at Argenteuil",
    "credit": "Claude Monet, 1874 · National Gallery of Art",
    "source": "https://www.nga.gov/artworks/61374-bridge-argenteuil",
    "file": "https://api.nga.gov/iiif/7372b15a-3830-43bf-8c41-4836619312b7/full/%21800%2C800/0/default.jpg",
    "alt": "The Bridge at Argenteuil",
    "license": {
      "label": "Public domain",
      "href": "https://creativecommons.org/publicdomain/mark/1.0/"
    }
  },
  {
    "title": "Bridge at Argenteuil on a Gray Day",
    "credit": "Claude Monet, c. 1876 · National Gallery of Art",
    "source": "https://www.nga.gov/artworks/52188-bridge-argenteuil-gray-day",
    "file": "https://api.nga.gov/iiif/823405e0-599f-4fd8-ae71-4d901edc36b0/full/%21800%2C800/0/default.jpg",
    "alt": "Bridge at Argenteuil on a Gray Day",
    "license": {
      "label": "Public domain",
      "href": "https://creativecommons.org/publicdomain/mark/1.0/"
    }
  },
  {
    "title": "Nevada Falls, Yosemite",
    "credit": "Albert Bierstadt, 1872 or 1873 · Metropolitan Museum of Art",
    "source": "https://www.metmuseum.org/art/collection/search/10152",
    "file": "https://collectionapi.metmuseum.org/api/collection/v1/iiif/10152/35681/main-image",
    "alt": "Nevada Falls, Yosemite",
    "license": {
      "label": "Public domain",
      "href": "https://creativecommons.org/publicdomain/mark/1.0/"
    }
  }
],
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
  "kensett-hudson-river", "lauterbrunnen-valley",
  "wadi-rum", "douro-valley", "peru-sacred-valley", "webb-tarantula-nebula",
];
const videos = videoNames.map(name => ({
  ...artworks.find(artwork => artwork.file === `assets/${name}.webp`),
  video: `assets/banner-video/${name}-10s.mp4`,
  illustrative: name === "webb-tarantula-nebula",
}));
const slides = artworks.flatMap((artwork, index) => {
  const start = Math.ceil(index * videos.length / artworks.length);
  const end = Math.ceil((index + 1) * videos.length / artworks.length);
  return [artwork, ...videos.slice(start, end)];
});

const storageKey = "all-medicine.homepage-artwork";
const mediaUrl = file => new URL(file, import.meta.url).href;
const slideUrl = slide => mediaUrl(slide.video || slide.file);

function selectBanner() {
  let previous = null;
  try {
    const saved = sessionStorage.getItem(storageKey);
    if (saved) previous = mediaUrl(saved);
  } catch {
    // Storage may be blocked; random selection still works.
  }
  const candidates = slides.filter(slide => slideUrl(slide) !== previous);
  const pool = candidates.length ? candidates : slides;
  const slide = pool[Math.floor(Math.random() * pool.length)];
  try {
    sessionStorage.setItem(storageKey, slideUrl(slide));
  } catch {
    // Keep the selected slide when storage is unavailable.
  }
  return slide;
}

function showArtwork(artwork) {
  image.alt = artwork.alt;
  source.href = artwork.source;
  source.textContent = artwork.title;
  credit.textContent = artwork.credit;
  license.href = artwork.license.href;
  license.textContent = artwork.license.label;
  changes.hidden = artwork === defaultArtwork;
  changes.textContent = artwork.video
    ? ` · Animated adaptation${artwork.illustrative ? " (illustrative motion)" : ""}`
    : " · Resized and cropped for display";
  image.src = mediaUrl(artwork.file);
}

const slide = selectBanner();
if (slide !== defaultArtwork) {
  image.addEventListener("error", () => {
    const showFallback = () => {
      video.hidden = true;
      toggle.hidden = true;
      showArtwork(defaultArtwork);
    };
    if (slide.original) {
      image.addEventListener("error", showFallback, { once: true });
      image.src = mediaUrl(slide.original);
    } else {
      showFallback();
    }
  }, { once: true });
}
showArtwork(slide);

if (slide.video) {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  video.poster = mediaUrl(slide.file);
  video.setAttribute("aria-label", slide.alt);
  toggle.hidden = false;

  const showStill = () => {
    video.hidden = true;
    image.hidden = false;
  };

  const playVideo = () => {
    if (!video.hasAttribute("src")) video.src = mediaUrl(slide.video);
    video.hidden = false;
    image.hidden = true;
    video.play().catch(showStill);
  };

  video.addEventListener("playing", () => {
    toggle.textContent = "Pause banner video";
  });
  video.addEventListener("pause", () => {
    toggle.textContent = "Play banner video";
  });
  video.addEventListener("error", () => {
    showStill();
    toggle.hidden = true;
  });
  toggle.addEventListener("click", () => {
    if (video.paused) playVideo();
    else video.pause();
  });
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) {
      video.pause();
      showStill();
    }
  });
}
