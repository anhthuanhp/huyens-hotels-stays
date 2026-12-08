const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const root = "D:\\huyengroup";
const heroFile = path.join(root, "app/phong/bolt/RoomsHero.tsx");
const clientFile = path.join(root, "app/phong/bolt/RoomsClient.tsx");

const originalHero = fs.readFileSync(heroFile, "utf8");
const originalClient = fs.readFileSync(clientFile, "utf8");

const backup = path.join(
  root,
  ".bolt-rooms-backup",
  "hero-gallery-" + new Date().toISOString().replace(/[:.]/g, "-")
);

function requiredReplace(source, find, replacement, name) {
  if (!source.includes(find)) {
    throw Error("Khong tim thay: " + name);
  }
  return source.replace(find, replacement);
}

let modified = false;

try {
  let hero = originalHero;
  let client = originalClient;

  if (hero.includes("ROOMS_HERO_COMPACT_GALLERY_V2")) {
    throw Error("Giao dien Hero nay da duoc cap nhat.");
  }

  // Reduce Hero height.
  hero = requiredReplace(
    hero,
    "pb-16 pt-24 sm:pb-24 sm:pt-28",
    "pb-12 pt-14 sm:pb-16 sm:pt-20",
    "Hero spacing"
  );

  hero = requiredReplace(
    hero,
    "lg:pb-32 lg:pt-36",
    "lg:pb-20 lg:pt-20",
    "Desktop Hero spacing"
  );

  hero = requiredReplace(
    hero,
    "text-4xl font-medium leading-[1.15] text-cream sm:text-5xl lg:text-6xl",
    "text-3xl font-medium leading-[1.15] text-cream sm:text-4xl lg:text-5xl",
    "Hero heading"
  );

  hero = requiredReplace(
    hero,
    "flex-col gap-10 px-6",
    "flex-col gap-7 px-6",
    "Hero columns"
  );

  // Pass the third real room image.
  hero = requiredReplace(
    hero,
    "secondaryCover?: string",
    "secondaryCover?: string; thirdCover?: string",
    "Hero image props"
  );

  hero = requiredReplace(
    hero,
    "{ lang, cover, secondaryCover }",
    "{ lang, cover, secondaryCover, thirdCover }",
    "Hero image arguments"
  );

  // Replace single right image with a 3-photo collage.
  const start = hero.indexOf('<div className="hidden aspect-[4/3]');
  const end = start >= 0 ? hero.indexOf("</div>", start) : -1;

  if (start < 0 || end < 0) {
    throw Error("Khong tim thay anh ben phai Hero.");
  }

  const gallery = `
        {/* ROOMS_HERO_COMPACT_GALLERY_V2 */}
        <div className="hidden h-[280px] w-full max-w-xl grid-cols-[1.35fr_1fr] gap-3 lg:grid xl:h-[320px]">
          <div className="overflow-hidden rounded-2xl border border-cream/15 bg-sage/10">
            {cover ? (
              <img
                src={cover}
                alt={lang === "vi" ? "Không gian phòng tại Huyen's" : "Huyen's room"}
                className="h-full w-full object-cover"
              />
            ) : null}
          </div>

          <div className="grid min-h-0 grid-rows-2 gap-3">
            <div className="min-h-0 overflow-hidden rounded-2xl border border-cream/15 bg-sage/10">
              {secondaryCover ? (
                <img
                  src={secondaryCover}
                  alt={lang === "vi" ? "Phòng nghỉ Huyen's" : "Huyen's guest room"}
                  className="h-full w-full object-cover"
                />
              ) : null}
            </div>

            <div className="min-h-0 overflow-hidden rounded-2xl border border-cream/15 bg-sage/10">
              {thirdCover ? (
                <img
                  src={thirdCover}
                  alt={lang === "vi" ? "Bộ sưu tập phòng Huyen's" : "Huyen's room collection"}
                  className="h-full w-full object-cover"
                />
              ) : null}
            </div>
          </div>
        </div>`;

  hero = hero.slice(0, start) +
    gallery +
    hero.slice(end + "</div>".length);

  // Feed gallery from existing Supabase room covers.
  client = requiredReplace(
    client,
    "secondaryCover={Object.values(roomCovers)[1]}",
    `secondaryCover={Object.values(roomCovers)[1]}
        thirdCover={Object.values(roomCovers)[2]}`,
    "Third room cover"
  );

  fs.mkdirSync(backup, { recursive: true });
  fs.writeFileSync(path.join(backup, "RoomsHero.tsx"), originalHero);
  fs.writeFileSync(path.join(backup, "RoomsClient.tsx"), originalClient);

  modified = true;

  fs.writeFileSync(heroFile, hero, "utf8");
  fs.writeFileSync(clientFile, client, "utf8");

  const result = spawnSync(
    "cmd.exe",
    ["/d", "/s", "/c", "npm.cmd run build"],
    { cwd: root, stdio: "inherit" }
  );

  if (result.status !== 0) {
    throw Error("BUILD FAILED");
  }

  console.log("==================================");
  console.log("ROOMS HERO COMPACT GALLERY OK");
  console.log("BACKUP:", backup);
  console.log("No Git commit or push.");
  console.log("==================================");

} catch (error) {
  console.error("ERROR:", error.message);
  if (modified) {
    fs.writeFileSync(heroFile, originalHero);
    fs.writeFileSync(clientFile, originalClient);
    console.log("Original files restored.");
  }
  process.exitCode = 1;
}
