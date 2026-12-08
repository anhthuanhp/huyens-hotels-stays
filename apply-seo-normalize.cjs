const fs = require("fs");
const path = require("path");
const os = require("os");
const cp = require("child_process");

const files = [
  "app/sitemap.ts",
  "app/khach-san/[slug]/phong/[roomSlug]/page.tsx",
  "app/components/EnglishSite.tsx",
];

const newFiles = [
  "app/lib/room-seo-slugs.ts",
  "proxy.ts",
];

const original = new Map();

function read(file) {
  const s = fs.readFileSync(file, "utf8");
  original.set(file, s);
  return s;
}

function replaceOnce(source, before, after, file) {
  if (!source.includes(before)) {
    throw new Error("Không tìm thấy đoạn cần sửa: " + file);
  }
  return source.replace(before, after);
}

if (!fs.existsSync("package.json")) {
  throw new Error("Không đứng trong thư mục dự án.");
}

for (const file of newFiles) {
  if (fs.existsSync(file)) {
    throw new Error(
      "File đã tồn tại, không ghi đè: " + file
    );
  }
}

const changes = new Map();

let sitemap = read("app/sitemap.ts");
sitemap = replaceOnce(
  sitemap,
  'import { englishInventory, englishPaths } from "./lib/english-data";',
  'import { englishInventory, englishPaths } from "./lib/english-data";\nimport { canonicalRoomSlug, canonicalSeoPath } from "./lib/room-seo-slugs";',
  "app/sitemap.ts"
);

sitemap = replaceOnce(
  sitemap,
  'encodeURIComponent(room.slug)}`',
  'encodeURIComponent(canonicalRoomSlug(hotelSlug!, room.slug))}`',
  "app/sitemap.ts"
);

sitemap = replaceOnce(
  sitemap,
  '.filter(path => path !== "/");',
  '.filter(path => path !== "/")\n    .map(canonicalSeoPath);',
  "app/sitemap.ts"
);
changes.set("app/sitemap.ts", sitemap);

const detailFile =
  "app/khach-san/[slug]/phong/[roomSlug]/page.tsx";
let detail = read(detailFile);

detail = replaceOnce(
  detail,
  'import { languageAlternates } from "@/app/lib/localized-path";',
  'import { languageAlternates } from "@/app/lib/localized-path";\nimport { canonicalRoomSlug } from "@/app/lib/room-seo-slugs";',
  detailFile
);

detail = replaceOnce(
  detail,
  'encodeURIComponent(roomSlug)}`;',
  'encodeURIComponent(canonicalRoomSlug(slug, roomSlug))}`;',
  detailFile
);
changes.set(detailFile, detail);

const englishFile = "app/components/EnglishSite.tsx";
let english = read(englishFile);

english =
  'import { canonicalSeoPath } from "@/app/lib/room-seo-slugs";\n' +
  english;

english = replaceOnce(
  english,
  'const canonical = origin + localizedHref(data.path, "en");',
  'const canonicalPath = canonicalSeoPath(data.path);\n  const canonical = origin + localizedHref(canonicalPath, "en");',
  englishFile
);

english = replaceOnce(
  english,
  'const vietnamese = origin + (data.path === "/" ? "" : data.path);',
  'const vietnamese = origin + (canonicalPath === "/" ? "" : canonicalPath);',
  englishFile
);
changes.set(englishFile, english);

const helper = String.raw`
const aliases = [
  {
    hotel: "anh-kim-hotel",
    old: "deluxe double",
    current: "deluxe-double-balcony",
  },
  {
    hotel: "ae-guesthouse",
    old: "deluxe-windown",
    current: "deluxe-window",
  },
];

export function canonicalRoomSlug(
  hotel: string,
  slug: string
): string {
  return (
    aliases.find(
      (a) => a.hotel === hotel && a.old === slug
    )?.current ?? slug
  );
}

export function legacyRoomSlug(
  hotel: string,
  slug: string
): string {
  return (
    aliases.find(
      (a) => a.hotel === hotel && a.current === slug
    )?.old ?? slug
  );
}

export function canonicalSeoPath(path: string): string {
  const match = path.match(
    /^\/khach-san\/([^/]+)\/phong\/([^/]+)\/?$/
  );

  if (!match) return path;

  const hotel = decodeURIComponent(match[1]);
  const slug = decodeURIComponent(match[2]);
  const normalized = canonicalRoomSlug(hotel, slug);

  if (normalized === slug) return path;

  return (
    "/khach-san/" +
    encodeURIComponent(hotel) +
    "/phong/" +
    encodeURIComponent(normalized)
  );
}
`;

const proxy = String.raw`
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  canonicalRoomSlug,
  legacyRoomSlug,
} from "./app/lib/room-seo-slugs";

export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();

  let decoded: string;

  try {
    decoded = decodeURIComponent(url.pathname);
  } catch {
    return NextResponse.next();
  }

  const match = decoded.match(
    /^\/(en\/)?khach-san\/([^/]+)\/phong\/([^/]+)\/?$/
  );

  if (!match) return NextResponse.next();

  const prefix = match[1] ?? "";
  const hotel = match[2];
  const slug = match[3];

  const canonical = canonicalRoomSlug(hotel, slug);

  if (canonical !== slug) {
    url.pathname =
      "/" + prefix + "khach-san/" +
      hotel + "/phong/" + canonical;

    return NextResponse.redirect(url, 308);
  }

  const legacy = legacyRoomSlug(hotel, slug);

  if (legacy !== slug) {
    url.pathname =
      "/" + prefix + "khach-san/" +
      hotel + "/phong/" +
      encodeURIComponent(legacy);

    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/khach-san/:path*",
    "/en/khach-san/:path*",
  ],
};
`;

const backup = fs.mkdtempSync(
  path.join(os.tmpdir(), "huyen-seo-backup-")
);

for (const [file, content] of original) {
  const destination = path.join(backup, file);
  fs.mkdirSync(path.dirname(destination), {
    recursive: true,
  });
  fs.writeFileSync(destination, content, "utf8");
}

console.log("Backup:", backup);

try {
  for (const [file, content] of changes) {
    fs.writeFileSync(file, content, "utf8");
  }

  fs.writeFileSync(newFiles[0], helper.trimStart(), "utf8");
  fs.writeFileSync(newFiles[1], proxy.trimStart(), "utf8");

  console.log("Đã cập nhật 5 file SEO.");
  console.log("Đang chạy build...");

  const result = cp.spawnSync(
    "cmd.exe",
    ["/d", "/s", "/c", "npm.cmd run build"],
    { stdio: "inherit" }
  );

  if (result.error || result.status !== 0) {
    throw new Error("Build thất bại.");
  }

  console.log("SEO URL NORMALIZATION BUILD OK");
  console.log("Chưa push GitHub.");
} catch (error) {
  for (const [file, content] of original) {
    fs.writeFileSync(file, content, "utf8");
  }

  for (const file of newFiles) {
    fs.rmSync(file, { force: true });
  }

  console.error("Đã khôi phục mã nguồn cũ.");
  throw error;
}
