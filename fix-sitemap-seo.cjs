const fs = require("fs");
const cp = require("child_process");
const os = require("os");
const path = require("path");

const file = "app/sitemap.ts";

function run(command, args, options = {}) {
  return cp.spawnSync(command, args, {
    encoding: "utf8",
    ...options
  });
}

try {
  if (!fs.existsSync(file)) {
    throw new Error("Không tìm thấy app/sitemap.ts");
  }

  const status = run("git", [
    "status", "--porcelain", "--", file
  ]);

  if (status.status !== 0 || status.stdout.trim()) {
    throw new Error(
      "sitemap.ts có thay đổi chưa commit. Dừng bảo vệ."
    );
  }

  const original = fs.readFileSync(file, "utf8");
  let updated = original;

  function patch(regex, replacement, label) {
    const matches = [
      ...updated.matchAll(new RegExp(regex.source, "g"))
    ];

    if (matches.length !== 1) {
      throw new Error(
        label + ": cần 1 vị trí, tìm thấy " + matches.length
      );
    }

    updated = updated.replace(regex, () => replacement);
  }

  // 1. Hàm kiểm tra ngày lastmod và loại URL trùng.
  const helpers = `
function validLastModified(
  ...values: (string | null | undefined)[]
): Date | undefined {
  for (const value of values) {
    if (!value) continue;

    const time = Date.parse(value);

    if (
      Number.isFinite(time) &&
      time <= Date.now() + 86400000
    ) {
      return new Date(time);
    }
  }

  return undefined;
}

function uniqueSitemap(
  entries: MetadataRoute.Sitemap
): MetadataRoute.Sitemap {
  const seen = new Set<string>();

  return entries.filter((entry) => {
    if (seen.has(entry.url)) return false;
    seen.add(entry.url);
    return true;
  });
}

`;

  patch(
    /export default async function sitemap\(\): Promise<MetadataRoute\.Sitemap> \{/,
    helpers +
    "export default async function sitemap(): Promise<MetadataRoute.Sitemap> {",
    "Thêm hàm hỗ trợ"
  );

  // 2. Không trả sitemap chỉ có trang tĩnh khi thiếu cấu hình.
  patch(
    /if \(!supabaseUrl \|\| !supabaseKey\) \{[\s\S]*?return staticUrls;\s*\}/,
    `if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      "Sitemap: missing Supabase environment variables"
    );
  }`,
    "Kiểm tra cấu hình"
  );

  // 3. Không bỏ qua lỗi truy vấn từng bảng.
  for (const [name, result] of [
    ["hotels", "hotelsResult"],
    ["rooms", "roomsResult"],
    ["blog_posts", "blogPostsResult"]
  ]) {
    const pattern = new RegExp(
      "if \\(" + result +
      "\\.error\\) \\{\\s*console\\.error\\([\\s\\S]*?\\);\\s*\\} else \\{"
    );

    patch(
      pattern,
      `if (${result}.error) {
      throw new Error(
        "Sitemap: cannot load ${name}: " +
        ${result}.error.message
      );
    } else {`,
      "Xử lý lỗi " + name
    );
  }

  // 4. Nếu Supabase lỗi, để Next.js xử lý lỗi tái tạo,
  // không trả sitemap thiếu dữ liệu như thể hợp lệ.
  patch(
    /\} catch \(error\) \{\s*console\.error\(\s*"Sitemap: Supabase request failed:",\s*error\s*\);\s*return staticUrls;\s*\}/,
    `} catch (error) {
    console.error(
      "Sitemap: Supabase request failed:",
      error
    );
    throw error;
  }`,
    "Xử lý lỗi kết nối"
  );

  // 5. lastmod Blog: chỉ dùng ngày có thật và hợp lệ.
  patch(
    /lastModified: post\.updated_at\s*\?\s*new Date\(post\.updated_at\)\s*:\s*post\.date\s*\?\s*new Date\(post\.date\)\s*:\s*undefined,/,
    "lastModified: validLastModified(post.updated_at, post.date),",
    "Ngày cập nhật Blog"
  );

  // 6. URL tiếng Anh: loại trùng sau chuẩn hóa slug.
  patch(
    /\.filter\(path => path !== "\/"\)\s*\.map\(canonicalSeoPath\);/,
    `.filter(path => path !== "/")
    .map(canonicalSeoPath)
    .filter((url, index, urls) => urls.indexOf(url) === index);`,
    "Loại URL EN trùng"
  );

  // 7. Loại trùng trong toàn bộ sitemap.
  patch(
    /return \[\.\.\.vietnamese, \.\.\.english\.map\(path => \(\{ url: siteUrl \+ localizedHref\(path, "en"\), changeFrequency: "weekly" as const, priority: 0\.7, alternates: \{ languages: languageAlternates\(path, siteUrl\)\.languages \} \}\)\)\];/,
    `return uniqueSitemap([
    ...vietnamese,
    ...english.map(path => ({
      url: siteUrl + localizedHref(path, "en"),
      changeFrequency: "weekly" as const,
      priority: 0.7,
      alternates: {
        languages: languageAlternates(path, siteUrl).languages
      }
    }))
  ]);`,
    "Loại trùng sitemap"
  );

  if (original === updated) {
    throw new Error("Không có thay đổi.");
  }

  const backupDir = fs.mkdtempSync(
    path.join(os.tmpdir(), "huyen-sitemap-")
  );

  fs.writeFileSync(
    path.join(backupDir, "sitemap.ts"),
    original,
    "utf8"
  );

  console.log("Backup:", backupDir);

  try {
    fs.writeFileSync(file, updated, "utf8");

    console.log("Đã cập nhật sitemap.");
    console.log("Đang chạy Next.js build...");

    const build = cp.spawnSync(
      "cmd.exe",
      ["/d", "/s", "/c", "npm.cmd run build"],
      { stdio: "inherit" }
    );

    if (build.error || build.status !== 0) {
      throw new Error("Build thất bại.");
    }

    cp.spawnSync(
      "git",
      ["diff", "--stat", "--", file],
      { stdio: "inherit" }
    );

    console.log("SITEMAP BUILD OK");
    console.log("Chưa push GitHub.");

  } catch (error) {
    fs.writeFileSync(file, original, "utf8");
    console.error("Đã khôi phục sitemap.ts");
    throw error;
  }

} catch (error) {
  console.error("SITEMAP ERROR:", error.message);
  process.exitCode = 1;
}
