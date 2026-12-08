const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const root = "D:\\huyengroup";
const bolt = "D:\\bolt_huyen_rooms\\project\\src";
const target = "app/phong/bolt";
const backup = path.join(
  root, ".bolt-rooms-backup",
  new Date().toISOString().replace(/[:.]/g, "-")
);
const changes = new Map();
const originals = new Map();

function read(p) {
  if (!fs.existsSync(p)) throw new Error("Missing file: " + p);
  return fs.readFileSync(p, "utf8");
}

function stage(relative, content) {
  changes.set(path.join(root, relative), content);
}

function mustReplace(source, oldText, newText, label) {
  if (!source.includes(oldText)) {
    throw new Error("Source mismatch: " + label);
  }
  return source.replace(oldText, newText);
}

function save() {
  fs.mkdirSync(backup, { recursive: true });
  for (const [file, content] of changes) {
    const previous = fs.existsSync(file)
      ? fs.readFileSync(file)
      : null;
    originals.set(file, previous);
    if (previous !== null) {
      const saved = path.join(backup, path.relative(root, file));
      fs.mkdirSync(path.dirname(saved), { recursive: true });
      fs.writeFileSync(saved, previous);
    }
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content, "utf8");
    console.log("UPDATED:", path.relative(root, file));
  }
}

function rollback() {
  for (const [file, previous] of originals) {
    if (previous === null) fs.rmSync(file, { force: true });
    else fs.writeFileSync(file, previous);
  }
  console.log("Original files restored.");
}

try {
  if (!fs.existsSync(path.join(root, "package.json"))) {
    throw new Error("Huyengroup project not found.");
  }
  if (!fs.existsSync(path.join(bolt, "pages", "rooms"))) {
    throw new Error("Bolt rooms source not found.");
  }

  const sourceDir = path.join(bolt, "pages", "rooms");
  const files = [
    "copy.ts",
    "RoomCard.tsx",
    "RoomsClient.tsx",
    "RoomsEmptyState.tsx",
    "RoomsFinalCta.tsx",
    "RoomsHero.tsx"
  ];

  const source = {};
  for (const name of files) {
    source[name] = read(path.join(sourceDir, name))
      .replace(/from ['"]@\/types['"]/g, "from './types'");
  }

  // Use real image covers, never Bolt's Pexels images.
  let hero = source["RoomsHero.tsx"];
  hero = mustReplace(
    hero,
    "export type RoomsHeroProps = { lang: Lang };",
    "export type RoomsHeroProps = { lang: Lang; cover?: string; secondaryCover?: string };",
    "Hero props"
  );
  hero = mustReplace(
    hero,
    "export function RoomsHero({ lang }: RoomsHeroProps)",
    "export function RoomsHero({ lang, cover, secondaryCover }: RoomsHeroProps)",
    "Hero component"
  );

  const pexelsHero = /<img\s+src="https:\/\/images\.pexels\.com\/photos\/39836716\/[^"]+"[\s\S]*?\/>/;
  const pexelsDetail = /<img\s+src="https:\/\/images\.pexels\.com\/photos\/39836722\/[^"]+"[\s\S]*?\/>/;

  if (!pexelsHero.test(hero) || !pexelsDetail.test(hero)) {
    throw new Error("Bolt Hero structure does not match.");
  }

  hero = hero.replace(
    pexelsHero,
    '{cover ? <img src={cover} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" /> : null}'
  );
  hero = hero.replace(
    pexelsDetail,
    '{(secondaryCover || cover) ? <img src={secondaryCover || cover} alt="" className="h-full w-full object-cover" /> : null}'
  );
  source["RoomsHero.tsx"] = hero;

  // Preserve the original room and hotel slugs.
  let card = source["RoomCard.tsx"];
  card = mustReplace(
    card,
    "return `/khach-san/${room.hotel.slug}/phong/${room.room.slug}`;",
    "return `/khach-san/${encodeURIComponent(room.hotel.slug)}/phong/${encodeURIComponent(room.room.slug)}`;",
    "Room detail URL"
  );

  // Support the amenities formats already used by Huyenhotels.
  card = card.replace(
    /export function getAmenities\(raw: unknown\): string\[\] \{[\s\S]*?\n\}/,
    `export function getAmenities(raw: unknown): string[] {
  let value = raw;
  if (typeof value === "string") {
    try { value = JSON.parse(value); }
    catch { return []; }
  }
  if (Array.isArray(value)) {
    return value.filter((x): x is string => typeof x === "string");
  }
  if (value && typeof value === "object") {
    return Object.values(value).filter(
      (x): x is string => typeof x === "string"
    );
  }
  return [];
}`
  );

  // Monthly price view is not a verified discount or promotion.
  card = card.replace(
    /\s*\{isMonthly && \([\s\S]*?\)\}/,
    ""
  );
  card = card.replace(
    /const isMonthly = priceMode === 'monthly';/,
    ""
  );
  card = card.replace(
    "Hình ảnh phòng sớp cập nhật",
    "Ảnh phòng đang cập nhật"
  );
  source["RoomCard.tsx"] = card;

  // Connect Hero to actual room images from Supabase.
  let rooms = source["RoomsClient.tsx"];
  rooms = mustReplace(
    rooms,
    "<RoomsHero lang={lang} />",
    '<RoomsHero lang={lang} cover={Object.values(roomCovers)[0]} secondaryCover={Object.values(roomCovers)[1]} />',
    "Room Hero"
  );
  rooms = rooms.replace(
    "RoomCard, getAmenities, type PriceMode",
    "RoomCard, type PriceMode"
  );
  source["RoomsClient.tsx"] = rooms;

  for (const name of files) {
    stage(`${target}/${name}`, source[name]);
  }
  stage(
    `${target}/types.ts`,
    read(path.join(bolt, "types.ts"))
  );

  // Existing global language switcher remains the only language source.
  const wrapper = `"use client";

import { useLanguage } from "../lib/use-language";
import BoltRoomsClient from "./bolt/RoomsClient";
import type { RoomsClientProps } from "./bolt/types";

export default function RoomsClient({
  rooms,
  roomCovers
}: RoomsClientProps) {
  const lang = useLanguage();

  return (
    <BoltRoomsClient
      rooms={rooms}
      roomCovers={roomCovers}
      lang={lang}
    />
  );
}
`;
  stage("app/phong/RoomsClient.tsx", wrapper);

  // Tailwind v4 additions: keep existing Explore palette.
  const cssPath = path.join(root, "app", "globals.css");
  let css = read(cssPath);
  if (!css.includes("/* Bolt Rooms Palette */")) {
    css += `
/* Bolt Rooms Palette */
@theme {
  --color-pinedeep: #092B1E;
  --color-mist: #56645A;
  --shadow-card: 0 1px 2px rgba(9,43,30,.04), 0 12px 32px -12px rgba(9,43,30,.14);
  --shadow-card-hover: 0 2px 4px rgba(9,43,30,.05), 0 24px 48px -16px rgba(9,43,30,.22);
}
`;
    stage("app/globals.css", css);
  }

  // Normalize Bolt-specific utility classes.
  for (const name of files) {
    const file = path.join(root, target, name);
    let value = changes.get(file);
    value = value
      .replace(/shadow-cardHover/g, "shadow-card-hover")
      .replace(/text-accent\b/g, "text-pine");
    changes.set(file, value);
  }

  console.log("Prepared", changes.size, "files.");
  save();

  console.log("Running production build...");
  const result = spawnSync(
    "cmd.exe",
    ["/d", "/s", "/c", "npm.cmd run build"],
    { cwd: root, stdio: "inherit" }
  );

  if (result.status !== 0) {
    throw new Error("BUILD FAILED");
  }

  console.log("==================================");
  console.log("BOLT ROOMS INTEGRATION OK");
  console.log("BACKUP:", backup);
  console.log("No Git commit or push was made.");
  console.log("==================================");

} catch (error) {
  console.error("INTEGRATION ERROR:", error.message);
  if (originals.size) rollback();
  process.exitCode = 1;
}
