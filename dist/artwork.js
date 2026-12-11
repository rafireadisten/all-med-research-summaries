const figure = document.querySelector(".hero-art");
const image = figure.querySelector("img");
const source = figure.querySelector("[data-artwork-source]");
const credit = figure.querySelector("[data-artwork-credit]");
const license = figure.querySelector("[data-artwork-license]");
const changes = figure.querySelector("[data-artwork-changes]");

const defaultArtwork = { file: image.getAttribute("src") };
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
];

function nextArtwork() {
  const storageKey = "all-medicine.homepage-artwork";
  try {
    const lastFile = sessionStorage.getItem(storageKey);
    const lastIndex = artworks.findIndex(artwork => artwork.file === lastFile);
    const next = artworks[(lastIndex + 1) % artworks.length];
    sessionStorage.setItem(storageKey, next.file);
    return next;
  } catch {
    return artworks[Math.floor(Math.random() * artworks.length)];
  }
}

async function showArtwork(artwork) {
  const replacement = new Image();
  replacement.src = artwork.file;
  try {
    await replacement.decode();
  } catch {
    return; // Keep the credited fallback when the next image cannot load.
  }
  image.src = artwork.file;
  image.alt = artwork.alt;
  source.href = artwork.source;
  source.textContent = artwork.title;
  credit.textContent = artwork.credit;
  license.href = artwork.license.href;
  license.textContent = artwork.license.label;
  changes.hidden = false;
}

const artwork = nextArtwork();
if (artwork !== defaultArtwork) showArtwork(artwork);
