const fs = require("fs");
const cp = require("child_process");
const os = require("os");
const path = require("path");

const files = [
  "app/phong/bolt/RoomCard.tsx",
  "app/khach-san/[slug]/HotelDetailClient.tsx",
  "app/components/EnglishSite.tsx",
  "app/lib/seo.ts",
  "app/blog/[slug]/page.tsx",
  "app/khach-san/[slug]/phong/[roomSlug]/page.tsx",
];

const originals = new Map();
const changes = new Map();

function replace(file, oldText, newText) {
  const source = changes.get(file) ?? originals.get(file);
  const first = source.indexOf(oldText);

  if (first < 0 || source.indexOf(oldText, first + 1) >= 0) {
    throw new Error("Không tìm thấy đúng một vị trí: " + file);
  }

  changes.set(
    file,
    source.slice(0, first) +
    newText +
    source.slice(first + oldText.length)
  );
}

try {
  for (const file of files) {
    if (!fs.existsSync(file)) {
      throw new Error("Thiếu file: " + file);
    }

    const dirty = cp.spawnSync(
      "git",
      ["diff", "--quiet", "--", file],
      { stdio: "ignore" }
    );

    if (dirty.status !== 0) {
      throw new Error(
        "File có thay đổi cục bộ. Không ghi đè: " + file
      );
    }

    originals.set(file, fs.readFileSync(file, "utf8"));
  }

  const cards = files[0];
  changes.set(
    cards,
    'import { canonicalRoomSlug } from "@/app/lib/room-seo-slugs";\n' +
    originals.get(cards)
  );

  replace(
    cards,
    'encodeURIComponent(room.room.slug)',
    'encodeURIComponent(canonicalRoomSlug(room.hotel.slug, room.room.slug))'
  );

  const hotel = files[1];
  changes.set(
    hotel,
    'import { canonicalRoomSlug } from "@/app/lib/room-seo-slugs";\n' +
    originals.get(hotel)
  );

  replace(
    hotel,
    'href={`/khach-san/${initialHotel.slug}/phong/${room.slug}`}',
    'href={`/khach-san/${initialHotel.slug}/phong/${canonicalRoomSlug(initialHotel.slug, room.slug)}`}'
  );

  const english = files[2];

  replace(
    english,
    'import { canonicalSeoPath } from "@/app/lib/room-seo-slugs";',
    'import { canonicalRoomSlug, canonicalSeoPath } from "@/app/lib/room-seo-slugs";'
  );

  replace(
    english,
    'encodeURIComponent(room.slug);',
    'encodeURIComponent(canonicalRoomSlug(hotel.slug, room.slug));'
  );

  replace(
    english,
    'href={data.path} lang="vi"',
    'href={canonicalPath} lang="vi"'
  );

  replace(
    english,
    'const fullTitle = data.title + " | Huyen\'s Hotels & Stays";',
    `const fullTitle =
    data.kind === "hotel" && data.hotel?.slug === "ae-guesthouse"
      ? "A&E Guesthouse near Bui Vien | Huyen's"
      : data.title + " | Huyen's";`
  );

  const seo = files[3];

  replace(
    seo,
    'title: "Huyen Homestay – Ở dài ngày tại Nguyễn Thị Minh Khai"',
    'title: "Huyen Homestay – Ở dài ngày tại Sài Gòn"'
  );

  const blog = files[4];

  replace(
    blog,
    "const metaTitle = `${copy?.title || titleVi || titleEn} | Huyen's`;",
    `const shortTitles: Record<string, string> = {
    "anh-kim-hotel-co-bac-chon-phong-cap-doi-gia-dinh":
      "Anh Kim Hotel: Chọn phòng đôi hay phòng gia đình",
    "huyen-homestay-sinh-vien-quoc-te-su-kien-chay-bo":
      "Huyen Homestay: Chỗ ở đi học và dự giải chạy",
    "huyen-house-nguyen-thi-minh-khai-phong-mot-hai-nguoi":
      "Huyen House: Phòng cho 1–2 người",
    "khach-san-cong-tac-tap-huan-mb-di-hoc-kham-rang-anh-kim":
      "Chọn khách sạn công tác, học tại Sài Gòn",
  };
  const metaTitle = \`\${shortTitles[post.slug] || copy?.title || titleVi || titleEn} | Huyen's\`;`
  );

  const detail = files[5];
  const detailSource = originals.get(detail);

  const matches = [...detailSource.matchAll(
    /const title\s*=\s*`[^`]*cleanSeoText\(roomName\)[^`]*`;/g
  )];

  if (matches.length !== 1) {
    throw new Error(
      "Không xác định được duy nhất SEO title phòng: " +
      matches.length
    );
  }

  replace(
    detail,
    matches[0][0],
    `const title =
    slug === "anh-kim-hotel" && roomSlug === "deluxe double"
      ? "Deluxe Double có ban công – Anh Kim Hotel | Huyen's"
      : \`\${cleanSeoText(roomName)} – \${hotelName} | Huyen's\`;`
  );

  const backupDir = fs.mkdtempSync(
    path.join(os.tmpdir(), "huyen-seo2-")
  );

  for (const [file, content] of originals) {
    const dest = path.join(backupDir, file);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, content, "utf8");
  }

  console.log("Backup:", backupDir);

  try {
    for (const [file, content] of changes) {
      fs.writeFileSync(file, content, "utf8");
    }

    const build = cp.spawnSync(
      "cmd.exe",
      ["/d", "/s", "/c", "npm.cmd run build"],
      { stdio: "inherit" }
    );

    if (build.error || build.status !== 0) {
      throw new Error("Build thất bại");
    }

    console.log("SEO PHASE 2 BUILD OK");
    console.log("Chưa push GitHub.");
  } catch (err) {
    for (const [file, content] of originals) {
      fs.writeFileSync(file, content, "utf8");
    }

    console.error("Đã khôi phục 6 file gốc.");
    throw err;
  }
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
}


