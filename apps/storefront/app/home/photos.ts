export interface PhotoCredit {
  author: string;
  licence: string;
  licenceUrl: string;
  page: string;
}

export interface Photo {
  src: string;
  srcSet: string;
  width: number;
  height: number;
  alt: string;
  subject: string;
  credit: PhotoCredit;
}

const COMMONS = "https://commons.wikimedia.org/wiki/File:";

const licences = {
  "CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0/",
  "CC BY-SA 3.0": "https://creativecommons.org/licenses/by-sa/3.0/",
  "CC BY 2.0": "https://creativecommons.org/licenses/by/2.0/",
} as const;

function commons(file: string, author: string, licence: keyof typeof licences): PhotoCredit {
  return { author, licence, licenceUrl: licences[licence], page: `${COMMONS}${file}` };
}

const IMG = "/assets/img";

function photo(
  id: string,
  sizes: ReadonlyArray<readonly [file: string, width: number]>,
  ratio: number,
  alt: string,
  subject: string,
  credit: PhotoCredit,
): Photo {
  const [largest] = sizes.slice(-1);
  const [file, width] = largest ?? ["", 0];

  return {
    src: `${IMG}/${file}`,
    srcSet: sizes.map(([name, w]) => `${IMG}/${name} ${w}w`).join(", "),
    width,
    height: Math.round(width / ratio),
    alt,
    subject: `${subject} (${id})`,
    credit,
  };
}

export const heroPhoto = photo(
  "f86461943",
  [
    ["photo-f86461943-500.jpg", 500],
    ["photo-f86461943-960.jpg", 960],
    ["photo-f86461943-1280.jpg", 1280],
  ],
  4 / 3,
  "Czerwony miś wydrukowany w 3D z ażurowej siatki komórek",
  "ażurowa figurka wydrukowana w 3D",
  commons("Printed_red_bear.jpg", "Robin Zitt", "CC BY-SA 4.0"),
);

const categoryPhotos: Readonly<Record<string, Photo>> = {
  "figurki-i-modele": photo(
    "f95727026",
    [
      ["photo-f95727026-500.jpg", 500],
      ["photo-f95727026-960.jpg", 960],
    ],
    1,
    "Szare drzewo bez liści wydrukowane z żywicy jako makieta do gier",
    "figurka lub makieta wydrukowana w 3D",
    commons("Skeleton_tree_mini.jpg", "Dystopiamatt", "CC BY-SA 4.0"),
  ),
  "dom-i-dekoracje": photo(
    "f94499252",
    [
      ["photo-f94499252-500.jpg", 500],
      ["photo-f94499252-960.jpg", 960],
      ["photo-f94499252.jpg", 1280],
    ],
    1280 / 1261,
    "Biała doniczka z puzzli w kształcie kuli, wydrukowana w 3D, z rośliną na biurku",
    "doniczka wydrukowana w 3D",
    commons("Wikipedia_Plant.jpg", "Akainacephalus", "CC BY-SA 4.0"),
  ),
  "organizery-i-biuro": photo(
    "f76133102",
    [
      ["photo-f76133102-500.jpg", 500],
      ["photo-f76133102-960.jpg", 960],
    ],
    3 / 4,
    "Ażurowy przybornik wydrukowany w 3D, pełen kolorowych markerów",
    "organizer na biurko wydrukowany w 3D",
    commons("Hyperboloid_Pen_Holder_(5874134092).jpg", "syvwlch", "CC BY 2.0"),
  ),
  "czesci-zamienne": photo(
    "f116819319",
    [
      ["photo-f116819319-500.jpg", 500],
      ["photo-f116819319-960.jpg", 960],
    ],
    1,
    "Trzy zazębione koła zębate wydrukowane w 3D z białego proszku",
    "koła zębate wydrukowane w 3D",
    commons("Triple_Gear.jpg", "Saul Schleimer i Henry Segerman", "CC BY-SA 3.0"),
  ),
};

export function categoryPhoto(slug: string): Photo | null {
  return Object.hasOwn(categoryPhotos, slug) ? (categoryPhotos[slug] ?? null) : null;
}

export const photoCredits: ReadonlyArray<Pick<Photo, "alt" | "credit">> = [
  heroPhoto,
  ...Object.values(categoryPhotos),
];

export const PHOTO_CREDITS_PATH = "/zdjecia";
