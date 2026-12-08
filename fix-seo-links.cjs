const fs = require("fs");
const cp = require("child_process");
const path = require("path");
const os = require("os");

const targets = [
  "app/phong/bolt/RoomCard.tsx",
  "app/khach-san/[slug]/HotelDetailClient.tsx",
  "app/components/EnglishSite.tsx"
];

const originals = new Map();
const updates = new Map();

function replaceExact(file, before, after) {
  const src = updates.get(file) ?? originals.get(file);
  const pos = src.indexOf(before);

  if (pos < 0 || src.indexOf(before, pos + before.length) >= 0) {
    throw new Error("Không tìm thấy duy nhất đoạn cần sửa: " + file);
  }

  updates.set(
    file,
    src.slice(0, pos) + after + src.slice(pos + before.length)
  );
}

try {
  for (const file of targets) {
    if (!fs.existsSync(file)) {
      throw new Error("Thiếu file: " + file);
    }

    const status = cp.spawnSync(
      "git", ["diff", "--quiet", "--", file],
      { stdio: "ignore" }
    );

    if (status.status !== 0) {
      throw new Error("File đang có thay đổi, dừng để bảo vệ: " + file);
    }

    originals.set(file, fs.readFileSync(file, "utf8"));
  }

  const card = targets[0];
  replaceExact(
    card,
    "import { LayoutTemplate,",
    'import { canonicalRoomSlug } from "@/app/lib/room-seo-slugs";\nimport { LayoutTemplate,'
  );
  replaceExact(
    card,
    "encodeURIComponent(room.room.slug)",
    "encodeURIComponent(canonicalRoomSlug(room.hotel.slug, room.room.slug))"
  );

  const hotel = targets[1];
  replaceExact(
    hotel,
    "export default function HotelDetailClient(",
    "export default function HotelDetailClient("
  );

  replaceExact(
    hotel,
    '"use client";',
    '"use client";\nimport { canonicalRoomSlug } from "@/app/lib/room-seo-slugs";'
  );

  replaceExact(
    hotel,
    'href={`/khach-san/${initialHotel.slug}/phong/${room.slug}`}',
    'href={`/khach-san/${initialHotel.slug}/phong/${canonicalRoomSlug(initialHotel.slug, room.slug)}`}'
  );

  const english = targets[2];
  replaceExact(
    english,
    'import { canonicalSeoPath } from "@/app/lib/room-seo-slugs";',
    'import { canonicalSeoPath, canonicalRoomSlug } from "@/app/lib/room-seo-slugs";'
  );

  replaceExact(
    english,
    'encodeURIComponent(room.slug);',
    'encodeURIComponent(canonicalRoomSlug(hotel.slug, room.slug));'
  );

  replaceExact(
    english,
    'href={data.path} lang="vi"',
    'href={canonicalPath} lang="vi"'
  );

  const backup = fs.mkdtempSync(
    path.join(os.tmpdir(), "huyen-seo-links-")
  );

  for (const [file, src] of originals) {
    const dest = path.join(backup, file);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, src, "utf8");
  }

  console.log("Backup:", backup);

  try {
    for (const [file, src] of updates) {
      fs.writeFileSync(file, src, "utf8");
    }

    console.log("Đã sửa liên kết SEO. Đang build...");

    const build = cp.spawnSync(
      "cmd.exe",
      ["/d", "/s", "/c", "npm.cmd run build"],
      { stdio: "inherit" }
    );

    if (build.error || build.status !== 0) {
      throw new Error("Build thất bại");
    }

    console.log("SEO INTERNAL LINKS BUILD OK");
    console.log("Chưa push GitHub.");

  } catch (error) {
    for (const [file, src] of originals) {
      fs.writeFileSync(file, src, "utf8");
    }

    console.error("Đã khôi phục 3 file.");
    throw error;
  }

} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

