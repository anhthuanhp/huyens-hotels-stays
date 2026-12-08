const fs = require("fs");
const cp = require("child_process");
const os = require("os");
const path = require("path");

const file = "app/lib/seo.ts";

function git(args) {
  return cp.spawnSync("git", args, {
    encoding: "utf8"
  });
}

function fail(message) {
  throw new Error(message);
}

try {
  if (!fs.existsSync(file)) {
    fail("Không tìm thấy app/lib/seo.ts");
  }

  if (git(["branch", "--show-current"]).stdout.trim() !== "master") {
    fail("Không ở nhánh master.");
  }

  const status = git(["status", "--porcelain", "--", file]);
  if (status.status !== 0 || status.stdout.trim()) {
    fail("seo.ts có thay đổi chưa commit. Dừng để bảo vệ.");
  }

  const original = fs.readFileSync(file, "utf8");

  const hotelStart = original.indexOf("export function hotelSeo(");
  const blogStart = original.indexOf("export const BLOG_SEO:");

  if (hotelStart < 0 || blogStart <= hotelStart) {
    fail("Không nhận diện được cấu trúc SEO hiện tại.");
  }

  let hotelPart = original.slice(hotelStart, blogStart);

  const hotelDescriptions = {
    "anh-kim-hotel":
      "Anh Kim Hotel tại 310 Cô Bắc, trung tâm TP.HCM, gần Bùi Viện. Xem phòng đôi, phòng gia đình, tiện nghi, giá theo đêm và gửi yêu cầu đặt phòng trực tiếp.",

    "ae-guesthouse":
      "A&E Guesthouse tại 26/3 Đỗ Quang Đẩu, gần Bùi Viện và Phạm Ngũ Lão, TP.HCM. Khám phá phòng đôi, phòng gia đình, giá lưu trú và đặt phòng trực tiếp.",

    "huyen-house":
      "Huyen House tại 18A/139 Nguyễn Thị Minh Khai, TP.HCM, thuận tiện cho lịch hẹn lãnh sự, đi học và công tác. Xem loại phòng, giá và thông tin đặt phòng.",

    "huyenhomestay":
      "Huyen Homestay tại 18A/43 Nguyễn Thị Minh Khai, trung tâm TP.HCM. Khám phá lựa chọn ở dài ngày, phòng cho cá nhân hoặc gia đình và thông tin thuê tháng."
  };

  for (const [slug, description] of Object.entries(hotelDescriptions)) {
    const start = hotelPart.indexOf('"' + slug + '": { title: "');

    if (start < 0) {
      fail("Không tìm thấy SEO khách sạn: " + slug);
    }

    const end = hotelPart.indexOf("\n", start);
    const lineEnd = end < 0 ? hotelPart.length : end;
    const line = hotelPart.slice(start, lineEnd);

    if (!/description: "[^"]*"/.test(line)) {
      fail("Không nhận diện được description: " + slug);
    }

    const updatedLine = line.replace(
      /description: "[^"]*"/,
      'description: ' + JSON.stringify(description)
    );

    hotelPart =
      hotelPart.slice(0, start) +
      updatedLine +
      hotelPart.slice(lineEnd);
  }

  const blogDescriptions = [
    {
      slug: "anh-kim-hotel-co-bac-chon-phong-cap-doi-gia-dinh",
      title: "Anh Kim Hotel: Chọn phòng đôi hay phòng gia đình",
      description:
        "So sánh phòng Standard Double, phòng có cửa sổ, ban công và Family tại Anh Kim Hotel, 310 Cô Bắc. Gợi ý chọn phòng theo số khách và nhu cầu lưu trú."
    },
    {
      slug: "huyen-house-di-hoc-hen-lanh-su-nguyen-thi-minh-khai",
      title: "Huyen House: Lưu trú khi đi học và hẹn lãnh sự",
      description:
        "Tìm nơi lưu trú ở Nguyễn Thị Minh Khai khi có lịch hẹn Tổng Lãnh sự quán Mỹ hoặc đi học tại TP.HCM? Tham khảo phòng và kinh nghiệm tại Huyen House."
    },
    {
      slug: "huyen-house-nguyen-thi-minh-khai-phong-mot-hai-nguoi",
      title: "Huyen House: Phòng cho 1–2 người",
      description:
        "Tìm hiểu Huyen House tại 18A/139 Nguyễn Thị Minh Khai: phòng Cozy cho một người và Deluxe Double cho hai người. Xem thông tin trước khi đặt phòng."
    }
  ];

  const anchor =
    /export const BLOG_SEO: Record<string, \{ title: string; description: string \}> = \{\r?\n/;

  const matches = [...original.matchAll(
    new RegExp(anchor.source, "g")
  )];

  if (matches.length !== 1) {
    fail("Không tìm thấy duy nhất danh mục BLOG_SEO.");
  }

  const blogPart = original.slice(blogStart);

  for (const item of blogDescriptions) {
    if (blogPart.includes('"' + item.slug + '":')) {
      fail("Blog đã có SEO riêng, không ghi đè: " + item.slug);
    }
  }

  const newline = original.includes("\r\n") ? "\r\n" : "\n";

  const additions = blogDescriptions.map(item =>
    "  " + JSON.stringify(item.slug) +
    ": { title: " + JSON.stringify(item.title) +
    ", description: " + JSON.stringify(item.description) +
    " },"
  ).join(newline) + newline;

  let updated =
    original.slice(0, hotelStart) +
    hotelPart +
    original.slice(blogStart);

  updated = updated.replace(
    anchor,
    match => match + additions
  );

  if (updated === original) {
    fail("Không có thay đổi nào được tạo.");
  }

  const backupDir = fs.mkdtempSync(
    path.join(os.tmpdir(), "huyen-gsc-seo-")
  );

  fs.writeFileSync(
    path.join(backupDir, "seo.ts"),
    original,
    "utf8"
  );

  console.log("Backup:", backupDir);

  try {
    fs.writeFileSync(file, updated, "utf8");

    console.log("Đã cập nhật 4 khách sạn và 3 bài Blog.");
    console.log("Đang kiểm tra build...");

    const build = cp.spawnSync(
      "cmd.exe",
      ["/d", "/s", "/c", "npm.cmd run build"],
      { stdio: "inherit" }
    );

    if (build.error || build.status !== 0) {
      fail("Next.js build thất bại.");
    }

    console.log("\n===== FILE ĐÃ THAY ĐỔI =====");
    cp.spawnSync(
      "git",
      ["diff", "--stat", "--", file],
      { stdio: "inherit" }
    );

    console.log("\nGSC SEO BUILD OK");
    console.log("Chưa push GitHub.");

  } catch (error) {
    fs.writeFileSync(file, original, "utf8");
    console.error("Đã khôi phục seo.ts.");
    throw error;
  }

} catch (error) {
  console.error("GSC SEO ERROR:", error.message);
  process.exitCode = 1;
}
