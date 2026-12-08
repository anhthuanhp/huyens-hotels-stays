const fs = require("fs");
const cp = require("child_process");
const path = require("path");
const os = require("os");

const files = {
  seo: "app/lib/seo.ts",
  room: "app/khach-san/[slug]/phong/[roomSlug]/page.tsx",
  en: "app/components/EnglishSite.tsx",
  blog: "app/blog/[slug]/page.tsx"
};

const originals = new Map();
const updates = new Map();

function replace(file, before, after) {
  const source = updates.get(file) ?? originals.get(file);

  const first = source.indexOf(before);

  if (
    first < 0 ||
    source.indexOf(before, first + before.length) >= 0
  ) {
    throw new Error("Không tìm thấy đúng một vị trí: " + file);
  }

  updates.set(
    file,
    source.slice(0, first) +
    after +
    source.slice(first + before.length)
  );
}

function replaceRegex(file, regex, replacement) {
  const source = updates.get(file) ?? originals.get(file);
  const matches = [...source.matchAll(new RegExp(regex.source, "g"))];

  if (matches.length !== 1) {
    throw new Error(
      "Không xác định được vị trí metadata: " + file +
      " (" + matches.length + ")"
    );
  }

  updates.set(
    file,
    source.replace(regex, () => replacement)
  );
}

try {
  for (const file of Object.values(files)) {
    if (!fs.existsSync(file)) {
      throw new Error("Thiếu file: " + file);
    }

    const check = cp.spawnSync(
      "git",
      ["diff", "--quiet", "HEAD", "--", file],
      { stdio: "ignore" }
    );

    if (check.status !== 0) {
      throw new Error(
        "File có thay đổi chưa commit, dừng bảo vệ: " + file
      );
    }

    originals.set(file, fs.readFileSync(file, "utf8"));
  }

  // 1. Tên ngắn chỉ sử dụng trong SEO metadata.
  const helper = [
    "export function seoHotelName(slug: string, fallback: string): string {",
    "  const names: Record<string, string> = {",
    '    "anh-kim-hotel": "Anh Kim Hotel",',
    '    "ae-guesthouse": "A&E Guesthouse",',
    '    "huyen-house": "Huyen House",',
    '    "huyenhomestay": "Huyen Homestay",',
    "  };",
    "  return names[slug] || cleanSeoText(fallback);",
    "}",
    ""
  ].join("\n");

  replace(
    files.seo,
    "export function hotelSeo(hotel: HotelSeoData) {",
    helper + "\nexport function hotelSeo(hotel: HotelSeoData) {"
  );

  const titleChanges = [
    [
      "Anh Kim Hotel – Khách sạn Cô Bắc, gần Bùi Viện",
      "Anh Kim Hotel – Cô Bắc, gần Bùi Viện"
    ],
    [
      "A&E Guesthouse – Gần Bùi Viện, Phạm Ngũ Lão",
      "A&E Guesthouse – Gần Bùi Viện"
    ],
    [
      "Huyen House – Lưu trú gần Tổng Lãnh sự quán Mỹ",
      "Huyen House – Gần Lãnh sự quán Mỹ"
    ],
    [
      "Huyen Homestay – Ở dài ngày tại Nguyễn Thị Minh Khai",
      "Huyen Homestay – Thuê tháng TP.HCM"
    ]
  ];

  for (const [oldTitle, newTitle] of titleChanges) {
    replace(
      files.seo,
      'title: "' + oldTitle + '"',
      'title: "' + newTitle + '"'
    );
  }

  // 2. SEO title phòng tiếng Việt.
  replace(
    files.room,
    'import { cleanSeoText, seoDescription } from "../../../../lib/seo";',
    'import { cleanSeoText, seoDescription, seoHotelName } from "../../../../lib/seo";'
  );

  replaceRegex(
    files.room,
    /const title\s*=\s*`\$\{cleanSeoText\(roomName\)\} – \$\{hotelName\} \| Huyen's`;/,
    "const title =\n    `${cleanSeoText(roomName)} | ${seoHotelName(slug, hotelName)}`;"
  );

  // 3. SEO title tiếng Anh.
  replace(
    files.en,
    'import { canonicalSeoPath, canonicalRoomSlug } from "@/app/lib/room-seo-slugs";',
    'import { canonicalSeoPath, canonicalRoomSlug } from "@/app/lib/room-seo-slugs";\nimport { cleanSeoText, seoHotelName } from "@/app/lib/seo";'
  );

  const englishTitleCode = [
    "  const englishHotelTitles: Record<string, string> = {",
    '    "anh-kim-hotel": "Anh Kim Hotel – Co Bac, Saigon | Huyen\'s",',
    '    "ae-guesthouse": "A&E Guesthouse – Near Bui Vien | Huyen\'s",',
    '    "huyen-house": "Huyen House – Near US Consulate | Huyen\'s",',
    '    "huyenhomestay": "Huyen Homestay – Monthly Stays | Huyen\'s",',
    "  };",
    "  const fullTitle =",
    '    data.kind === "hotel" && data.hotel',
    '      ? englishHotelTitles[data.hotel.slug] || `${seoHotelName(data.hotel.slug, data.hotel.name_en || "")} | Huyen\'s`',
    '      : data.kind === "room" && data.hotel && data.room',
    '        ? `${cleanSeoText(data.room.name_en || data.room.name_vi || "")} | ${seoHotelName(data.hotel.slug, data.hotel.name_en || "")}`',
    '        : data.kind === "blog"',
    '          ? "Saigon Travel Guides | Huyen\'s"',
    '          : data.kind === "article"',
    '            ? `${data.title.length > 45 ? data.title.slice(0, 45).trimEnd() + "…" : data.title} | Huyen\'s`',
    '            : `${data.title} | Huyen\'s`;'
  ].join("\n");

  replace(
    files.en,
    '  const fullTitle = data.title + " | Huyen\'s Hotels & Stays";',
    englishTitleCode
  );

  // 4. SEO title các bài Blog đã bị cảnh báo.
  const blogTitleCode = [
    "  const shortBlogTitles: Record<string, string> = {",
    '    "anh-kim-hotel-co-bac-chon-phong-cap-doi-gia-dinh":',
    '      "Anh Kim Hotel: Chọn phòng đôi hay phòng gia đình",',
    '    "huyen-homestay-sinh-vien-quoc-te-su-kien-chay-bo":',
    '      "Huyen Homestay: Chỗ ở đi học và dự giải chạy",',
    '    "huyen-house-nguyen-thi-minh-khai-phong-mot-hai-nguoi":',
    '      "Huyen House: Phòng cho 1–2 người",',
    '    "khach-san-cong-tac-tap-huan-mb-di-hoc-kham-rang-anh-kim":',
    '      "Khách sạn công tác, học tại Sài Gòn",',
    "  };",
    '  const metaTitle = `${shortBlogTitles[post.slug] || copy?.title || titleVi || titleEn} | Huyen\'s`;'
  ].join("\n");

  replace(
    files.blog,
    '  const metaTitle = `${copy?.title || titleVi || titleEn} | Huyen\'s`;',
    blogTitleCode
  );

  // Sao lưu sau khi tất cả thay đổi đã qua kiểm tra.
  const backup = fs.mkdtempSync(
    path.join(os.tmpdir(), "huyen-seo-title-")
  );

  for (const [file, source] of originals) {
    const destination = path.join(backup, file);
    fs.mkdirSync(path.dirname(destination), {
      recursive: true
    });
    fs.writeFileSync(destination, source, "utf8");
  }

  console.log("BACKUP:", backup);

  try {
    for (const [file, source] of updates) {
      fs.writeFileSync(file, source, "utf8");
    }

    console.log("Đã sửa SEO title trong 4 file.");
    console.log("Đang chạy Next.js build...");

    const result = cp.spawnSync(
      "cmd.exe",
      ["/d", "/s", "/c", "npm.cmd run build"],
      { stdio: "inherit" }
    );

    if (result.error || result.status !== 0) {
      throw new Error("Build thất bại");
    }

    console.log("SEO TITLE BUILD OK");
    console.log("Chưa push GitHub.");

  } catch (error) {
    for (const [file, source] of originals) {
      fs.writeFileSync(file, source, "utf8");
    }

    console.error("Đã khôi phục toàn bộ 4 file gốc.");
    throw error;
  }

} catch (error) {
  console.error("SEO TITLE ERROR:", error.message);
  process.exitCode = 1;
}
