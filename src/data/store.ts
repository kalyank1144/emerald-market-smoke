/**
 * Owner file. Change the store name, tagline, hours, and contact here.
 * The live shelf is edited at /counter. src/data/products.ts only seeds an empty database.
 */
import { products } from "@/data/products";

export { products };

export type CategoryId = string;

export type Product = {
  id: string;
  name: string;
  category: CategoryId;
  price: string;
  blurb: string;
  detail: string;
  image: string;
  featured?: boolean;
  /** Shown on the card when a size or variety is still open. */
  confirm?: string;
};

export type Category = {
  id: CategoryId;
  name: string;
  blurb: string;
  image: string;
};

export const store = {
  name: "Emerald Market & Smoke",
  tagline: "The counter, kept well.",
  lede: "Vapes, cigarettes, and hookah. This page is a shelf — nothing is sold online.",
  cityLine: "Seattle, Washington",
  ageNote: "21+ only. ID checked at the counter. Nothing on this page is for sale.",
  phoneDisplay: "(253) 555-0148",
  phoneHref: "tel:+12535550148",
  email: "hello@emberandoak.example",
  address: {
    line1: "9823 15th Ave SW, Suite A",
    city: "Seattle",
    region: "WA",
    postal: "98106",
  },
  geo: { lat: 47.5144, lng: -122.3543 },
  hours: [
    { days: "Monday – Thursday", time: "10:00 – 9:00" },
    { days: "Friday – Saturday", time: "10:00 – 10:00" },
    { days: "Sunday", time: "11:00 – 7:00" },
  ],
  socials: [
    { label: "Instagram", href: "https://instagram.com/" },
    { label: "Facebook", href: "https://facebook.com/" },
  ],
  about: [
    "Emerald Market & Smoke is a counter at 9823 15th Ave SW. The shelf is what is actually in the case: the vapes we can set up, the cigarette boxes on the list, and a hookah with the shisha tins beside it.",
    "If a card says ask in store, the price is the one on the shelf tag that week. A card marked to confirm still needs a size or a variety from the counter. We do not take orders, holds, or payments on this site.",
  ],
};

export const categories: Category[] = [
  {
    id: "vapes",
    name: "Vapes",
    blurb: "Disposables, kits, and the pods that fit them.",
    image: "/images/products/geek-bar-pulse-x.jpg",
  },
  {
    id: "cigarettes",
    name: "Cigarettes",
    blurb: "The boxes on the shelf, by name and size.",
    image: "/images/products/marlboro-gold.jpg",
  },
  {
    id: "hookah",
    name: "Hookah",
    blurb: "A hookah, and the shisha tins next to it.",
    image: "/images/products/hookah.jpg",
  },
];

const dayToRow: Record<string, string> = {
  Monday: "Monday – Thursday",
  Tuesday: "Monday – Thursday",
  Wednesday: "Monday – Thursday",
  Thursday: "Monday – Thursday",
  Friday: "Friday – Saturday",
  Saturday: "Friday – Saturday",
  Sunday: "Sunday",
};

export function categoryName(id: string, list: Category[] = categories) {
  return list.find((category) => category.id === id)?.name ?? id;
}

export function categoryImage(category: Category, list: Product[]) {
  if (category.image) return category.image;
  return list.find((product) => product.category === category.id)?.image || "/images/shelves.jpg";
}

export function productsIn(id: CategoryId, list: Product[] = products) {
  return list.filter((product) => product.category === id);
}

export function todayRow(date = new Date()) {
  const name = date.toLocaleDateString("en-US", { weekday: "long" });
  return dayToRow[name] ?? null;
}

export function addressLine() {
  const { line1, city, region, postal } = store.address;
  return `${line1}, ${city}, ${region} ${postal}`;
}

export function mapEmbedSrc() {
  const { lat, lng } = store.geo;
  const pad = 0.012;
  const bbox = [lng - pad, lat - pad, lng + pad, lat + pad].join("%2C");
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lng}`;
}

export function directionsHref() {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addressLine())}`;
}
