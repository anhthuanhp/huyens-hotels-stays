const fs = require("fs");
const path = require("path");
const cp = require("child_process");

const paths = {
  admin: "app/admin/(dashboard)/khach-san/page.tsx",
  page: "app/page.tsx",
  home: "app/HomeClient.tsx",
  data: "app/khach-san/[slug]/hotel-data.ts",
  detail: "app/khach-san/[slug]/HotelDetailClient.tsx",
  hero: "app/khach-san/[slug]/bolt/components/HotelHero.tsx"
};

const original = {};
const source = {};

function fail(message) {
  throw new Error(message);
}

function change(key, pattern, replacement, label) {
  if (!pattern.test(source[key])) {
    fail("Không tìm thấy " + label + " trong " + paths[key]);
  }
  source[key] = source[key].replace(pattern, replacement);
}

function addTypeFields(key, typeName, fields) {
  const escaped = typeName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(
    "((?:export\\s+)?type\\s+" + escaped +
    "\\s*=\\s*\\{)([\\s\\S]*?)(\\n\\s*\\};)"
  );

  const match = source[key].match(pattern);
  if (!match) fail("Không tìm thấy type " + typeName + " trong " + paths[key]);

  let body = match[2];
  for (const [field, declaration] of Object.entries(fields)) {
    const exists = new RegExp("\\b" + field + "\\s*:");
    if (!exists.test(body)) body += "\n  " + field + ": " + declaration + ";";
  }

  source[key] = source[key].replace(
    match[0],
    match[1] + body + match[3]
  );
}

function addToHotelSelect(key) {
  const pattern = /(\.from\(["']hotels["']\)\s*\.select\(\s*([`"']))([\s\S]*?)(\2\s*\))/;
  const m = source[key].match(pattern);
  if (!m) fail("Không tìm thấy truy vấn hotels trong " + paths[key]);

  if (m[3].includes("property_type")) return;

  const columns = m[3].trim() === "*"
    ? m[3]
    : m[3].trimEnd() + ", property_type, official_star_rating";

  source[key] = source[key].replace(
    m[0],
    m[1] + columns + m[4]
  );
}

function addAfter(key, marker, text, label) {
  if (source[key].includes(text.trim())) return;
  const index = source[key].indexOf(marker);
  if (index < 0) fail("Không tìm thấy " + label);
  source[key] =
    source[key].slice(0, index + marker.length) +
    text +
    source[key].slice(index + marker.length);
}

function typeFields(key, name, fields) {
  addTypeFields(key, name, fields);
}

function install() {
  // 1. ADMIN: khai báo dữ liệu.
  addAfter(
    "admin",
    'type BusinessModel = "daily" | "monthly";',
    '\ntype PropertyType = "hotel" | "guesthouse" | "homestay" | "serviced_apartment";',
    "PropertyType"
  );

  typeFields("admin", "Hotel", {
    property_type: "PropertyType | null",
    official_star_rating: "number | null"
  });

  typeFields("admin", "HotelForm", {
    property_type: 'PropertyType | ""',
    official_star_rating: "string"
  });

  if (!/property_type:\s*""/.test(source.admin)) {
    change(
      "admin",
      /(const EMPTY_FORM:\s*HotelForm\s*=\s*\{)/,
      '$1\n  property_type: "",\n  official_star_rating: "",',
      "EMPTY_FORM"
    );
  }

  // Admin: nạp giá trị khi sửa khách sạn.
  if (!/property_type:\s*hotel\.property_type/.test(source.admin)) {
    change(
      "admin",
      /(setForm\(\{\s*slug:\s*hotel\.slug[\s\S]*?)(\n\s*business_model:\s*[\s\S]*?(?:\?|:)[^;]*?,)(?=\s*\n\s*\}\);)/,
      (match) => match +
        '\n      property_type: hotel.property_type || "",' +
        '\n      official_star_rating: hotel.official_star_rating == null ? "" : String(hotel.official_star_rating),',
      "Admin edit form"
    );
  }

  // Admin: lưu vào Supabase.
  if (!/property_type:\s*form\.property_type/.test(source.admin)) {
    change(
      "admin",
      /(business_model:\s*form\.business_model\s*,)/,
      '$1\n        property_type: form.property_type,\n        official_star_rating: form.official_star_rating === "" ? null : Number(form.official_star_rating),',
      "Admin save payload"
    );
  }

  if (!source.admin.includes('Vui lòng chọn loại hình cơ sở lưu trú.')) {
    change(
      "admin",
      /(\s*if\s*\(!form\.business_model\)\s*\{)/,
      '\n    if (!form.property_type) {\n      setError("Vui lòng chọn loại hình cơ sở lưu trú.");\n      return;\n    }\n$1',
      "Admin validation"
    );
  }

  // Admin: hai trường nhập trong mục Thông tin cơ bản.
  if (!source.admin.includes('value={form.official_star_rating}')) {
    const controls = `
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">
                        Loại cơ sở lưu trú *
                      </label>
                      <select
                        value={form.property_type}
                        onChange={(e) => updateField("property_type", e.target.value as PropertyType | "")}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
                      >
                        <option value="">Chọn loại cơ sở</option>
                        <option value="hotel">Khách sạn</option>
                        <option value="guesthouse">Guesthouse / Nhà khách</option>
                        <option value="homestay">Homestay</option>
                        <option value="serviced_apartment">Căn hộ dịch vụ</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">
                        Hạng sao chính thức
                      </label>
                      <select
                        value={form.official_star_rating}
                        onChange={(e) => updateField("official_star_rating", e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
                      >
                        <option value="">Chưa xếp hạng</option>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={String(n)}>{n} sao</option>
                        ))}
                      </select>
                      <p className="mt-1 text-xs text-slate-500">
                        Chỉ chọn hạng sao được xác nhận, không phải điểm Google.
                      </p>
                    </div>
`;
    change(
      "admin",
      /(\s*<div>\s*<label[^>]*>\s*Mô hình kinh doanh \*[\s\S]*?<\/label>)/,
      controls + '$1',
      "Admin form controls"
    );
  }

  // 2. HOME SERVER: lấy trường từ Supabase.
  typeFields("page", "Hotel", {
    property_type: "string | null",
    official_star_rating: "number | null"
  });
  addToHotelSelect("page");

  // 3. HOME CLIENT: hiển thị đúng loại cơ sở.
  typeFields("home", "Hotel", {
    property_type: "string | null",
    official_star_rating: "number | null"
  });

  const labels = `const typeLabels: Record<string, [string, string]> = {
                    hotel: ["Khách sạn", "Hotel"],
                    guesthouse: ["Guesthouse / Nhà khách", "Guesthouse"],
                    homestay: ["Homestay", "Homestay"],
                    serviced_apartment: ["Căn hộ dịch vụ", "Serviced apartment"]
                  };
                  const propertyType =
                    typeLabels[hotel.property_type || ""]?.[isVi ? 0 : 1] ||
                    (isVi ? "Cơ sở lưu trú" : "Property");
                  const officialStars =
                    hotel.official_star_rating != null &&
                    Number.isInteger(hotel.official_star_rating) &&
                    hotel.official_star_rating >= 1 &&
                    hotel.official_star_rating <= 5
                      ? hotel.official_star_rating
                      : null;
                  `;

  if (!source.home.includes("const typeLabels:")) {
    change(
      "home",
      /const propertyType\s*=[\s\S]*?(?=const href\s*=\s*`\/khach-san\/)/,
      labels,
      "Home property type"
    );
  }

  if (!source.home.includes('{"★".repeat(officialStars)}')) {
    change(
      "home",
      /(\{propertyType\}\s*<\/span>)/,
      `$1
                           {officialStars !== null && (
                             <span
                               className="ml-2 text-[13px] tracking-[1px] text-amber-500"
                               aria-label={isVi ? officialStars + " sao" : officialStars + " stars"}
                             >
                               {"★".repeat(officialStars)}
                             </span>
                           )}`,
      "Home stars"
    );
  }

  // Chỉ sửa địa chỉ nếu vẫn đang ghi cứng thành phố.
  if (!source.home.includes("hotel.address_vi || hotel.address_en")) {
    change(
      "home",
      /\{isVi\s*\?\s*"TP\. Hồ Chí Minh"\s*:\s*"Ho Chi Minh City"\}/,
      `{(isVi
          ? hotel.address_vi || hotel.address_en
          : hotel.address_en || hotel.address_vi
        )?.normalize("NFC") ||
          (isVi ? "TP. Hồ Chí Minh" : "Ho Chi Minh City")}`,
      "Home address"
    );
  }

  // 4. HOTEL DETAIL: cập nhật kiểu dữ liệu và truy vấn.
  typeFields("data", "Hotel", {
    property_type: "string | null",
    official_star_rating: "number | null"
  });
  addToHotelSelect("data");

  typeFields("detail", "Hotel", {
    property_type: "string | null",
    official_star_rating: "number | null"
  });

  if (!source.detail.includes("propertyType={initialHotel.property_type}")) {
    change(
      "detail",
      /(\bhotelName=\{displayH1\})/,
      '$1\n        propertyType={initialHotel.property_type}\n        officialStarRating={initialHotel.official_star_rating}',
      "Hotel Hero props"
    );
  }

  // 5. HOTEL HERO: nhãn loại hình và số sao.
  if (!source.hero.includes("propertyType: string | null;")) {
    change(
      "hero",
      /(\bhotelName:\s*string\s*;)/,
      '$1\n  propertyType: string | null;\n  officialStarRating: number | null;',
      "HotelHero Props"
    );
  }

  if (!/function HotelHero\(\{[^}]*propertyType/.test(source.hero)) {
    change(
      "hero",
      /(function HotelHero\(\{)([^}]*)(\}\s*:\s*Props\))/,
      (all, before, args, after) =>
        before + args.trimEnd().replace(/,\s*$/, "") +
        ", propertyType, officialStarRating " + after,
      "HotelHero function"
    );
  }

  if (!source.hero.includes("HOTEL_CLASSIFICATION_V2")) {
    const info = `
        {/* HOTEL_CLASSIFICATION_V2 */}
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {propertyType && (
            <span className="rounded-full bg-sage px-3 py-1.5 text-xs font-semibold text-brand">
              {({
                hotel: locale === "vi" ? "Khách sạn" : "Hotel",
                guesthouse: locale === "vi" ? "Guesthouse / Nhà khách" : "Guesthouse",
                homestay: "Homestay",
                serviced_apartment: locale === "vi" ? "Căn hộ dịch vụ" : "Serviced apartment"
              } as Record<string, string>)[propertyType] || (locale === "vi" ? "Cơ sở lưu trú" : "Property")}
            </span>
          )}
          {officialStarRating !== null &&
           Number.isInteger(officialStarRating) &&
           officialStarRating >= 1 &&
           officialStarRating <= 5 && (
            <span
              className="text-lg tracking-[2px] text-amber-500"
              aria-label={locale === "vi" ? officialStarRating + " sao" : officialStarRating + " stars"}
            >
              {"★".repeat(officialStarRating)}
            </span>
          )}
        </div>
`;
    change(
      "hero",
      /(<h1\b[^>]*>[\s\S]*?\{hotelName\}[\s\S]*?<\/h1>)/,
      '$1\n' + info,
      "HotelHero classification"
    );
  }
}

try {
  for (const [key, file] of Object.entries(paths)) {
    original[key] = fs.readFileSync(file, "utf8");
    source[key] = original[key];
  }

  install();

  const backup = path.join(
    ".hotel-fields-backup",
    "v2-" + new Date().toISOString().replace(/[:.]/g, "-")
  );

  fs.mkdirSync(backup, { recursive: true });

  for (const [key, file] of Object.entries(paths)) {
    const target = path.join(backup, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, original[key], "utf8");
  }

  for (const [key, file] of Object.entries(paths)) {
    fs.writeFileSync(file, source[key], "utf8");
  }

  console.log("Đã tạo bản sao lưu:", backup);
  console.log("Đang kiểm tra build...");

  const build = cp.spawnSync(
    "cmd.exe",
    ["/d", "/s", "/c", "npm.cmd run build"],
    { stdio: "inherit" }
  );

  if (build.status !== 0) {
    throw new Error("BUILD FAILED");
  }

  console.log("HOTEL FIELDS V2 INTEGRATION OK");
  console.log("Chưa push GitHub.");

} catch (error) {
  if (Object.keys(original).length === Object.keys(paths).length) {
    for (const [key, file] of Object.entries(paths)) {
      if (fs.existsSync(file)) {
        fs.writeFileSync(file, original[key], "utf8");
      }
    }
  }

  console.error("ERROR:", error.message);
  console.error("Các file gốc đã được giữ lại hoặc khôi phục.");
  process.exitCode = 1;
}
