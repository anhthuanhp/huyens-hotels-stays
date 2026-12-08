const fs = require("fs");
const cp = require("child_process");

const files = {
  admin: "app/admin/(dashboard)/khach-san/page.tsx",
  homeServer: "app/page.tsx",
  home: "app/HomeClient.tsx",
  hotelData: "app/khach-san/[slug]/hotel-data.ts",
  hotelClient: "app/khach-san/[slug]/HotelDetailClient.tsx",
  hotelHero: "app/khach-san/[slug]/bolt/components/HotelHero.tsx"
};

const original = {};
const updated = {};

function edit(key, find, replacement, label) {
  const file = files[key];
  const source = updated[key];

  if (!source.includes(find)) {
    throw new Error("Không tìm thấy: " + label + " (" + file + ")");
  }

  updated[key] = source.replace(find, replacement);
}

function matchEdit(key, pattern, replacement, label) {
  if (!pattern.test(updated[key])) {
    throw new Error("Không tìm thấy: " + label);
  }
  updated[key] = updated[key].replace(pattern, replacement);
}

try {
  for (const [key, file] of Object.entries(files)) {
    original[key] = fs.readFileSync(file, "utf8");
    updated[key] = original[key];
  }

  // ADMIN: Type definitions.
  edit(
    "admin",
    'type BusinessModel = "daily" | "monthly";',
    'type BusinessModel = "daily" | "monthly";\ntype PropertyType = "hotel" | "guesthouse" | "homestay" | "serviced_apartment";',
    "Admin PropertyType"
  );

  edit(
    "admin",
    "  business_model: BusinessModel;\n  created_at:",
    "  business_model: BusinessModel;\n  property_type: PropertyType | null;\n  official_star_rating: number | null;\n  created_at:",
    "Admin Hotel type"
  );

  edit(
    "admin",
    "  business_model: BusinessModel;\n};",
    '  business_model: BusinessModel;\n  property_type: PropertyType | "";\n  official_star_rating: string;\n};',
    "Admin HotelForm type"
  );

  edit(
    "admin",
    '  business_model: "daily",\n};',
    '  business_model: "daily",\n  property_type: "",\n  official_star_rating: "",\n};',
    "Admin empty form"
  );

  edit(
    "admin",
    '        google_business_url: item.google_business_url || null,',
    '        google_business_url: item.google_business_url || null,\n        property_type: item.property_type || null,\n        official_star_rating: item.official_star_rating ?? null,',
    "Admin load"
  );

  edit(
    "admin",
    '      business_model:\n        hotel.business_model === "monthly" ? "monthly" : "daily",',
    '      business_model:\n        hotel.business_model === "monthly" ? "monthly" : "daily",\n      property_type: hotel.property_type || "",\n      official_star_rating: hotel.official_star_rating == null ? "" : String(hotel.official_star_rating),',
    "Admin edit form"
  );

  edit(
    "admin",
    '    if (!form.business_model) {',
    '    if (!form.property_type) {\n      setError("Vui lòng chọn loại hình cơ sở lưu trú.");\n      return;\n    }\n\n    if (!form.business_model) {',
    "Admin validation"
  );

  edit(
    "admin",
    "        business_model: form.business_model,\n      };",
    '        business_model: form.business_model,\n        property_type: form.property_type,\n        official_star_rating: form.official_star_rating === "" ? null : Number(form.official_star_rating),\n      };',
    "Admin save payload"
  );

  const adminControls = `
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">
                        Loại hình cơ sở lưu trú *
                      </label>
                      <select
                        value={form.property_type}
                        onChange={(event) =>
                          updateField("property_type", event.target.value as PropertyType | "")
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      >
                        <option value="">-- Chọn loại cơ sở --</option>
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
                        onChange={(event) =>
                          updateField("official_star_rating", event.target.value)
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      >
                        <option value="">Chưa xếp hạng</option>
                        {[1,2,3,4,5].map((n) => (
                          <option key={n} value={String(n)}>{n} sao</option>
                        ))}
                      </select>
                      <p className="mt-1 text-xs text-slate-500">
                        Chỉ khai báo hạng sao đã được xác nhận, không phải điểm đánh giá Google.
                      </p>
                    </div>

`;

  const businessAnchor = `                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">
                        Mô hình kinh doanh *`;

  edit("admin", businessAnchor, adminControls + businessAnchor, "Admin controls");

  // HOME SERVER: Read new fields - flexible patch.
  {
    let source = updated.homeServer;

    const hotelType = /type Hotel\s*=\s*\{[\s\S]*?\};/;
    const found = source.match(hotelType);

    if (!found) {
      throw new Error("Không tìm thấy type Hotel trong app/page.tsx");
    }

    if (!found[0].includes("property_type:")) {
      const replacement = found[0].replace(
        /(\bid:\s*number\s*;)/,
        "$1\n  property_type: string | null;\n  official_star_rating: number | null;"
      );

      if (replacement === found[0]) {
        throw new Error("Không tìm thấy id trong type Hotel");
      }

      source = source.replace(found[0], replacement);
    }

    const queryPattern =
      /(\.from\(["']hotels["']\)\s*\.select\(\s*["'`])([^"'`]+)(["'`]\s*\))/;

    const query = source.match(queryPattern);

    if (!query) {
      throw new Error("Không tìm thấy truy vấn hotels trong app/page.tsx");
    }

    if (!query[2].includes("property_type")) {
      source = source.replace(
        queryPattern,
        (_, before, columns, after) =>
          before +
          columns.trimEnd() +
          ", property_type, official_star_rating" +
          after
      );
    }

    updated.homeServer = source;
  }
  // HOME CLIENT.
  edit(
    "home",
    "  address_en: string | null;\n  description_vi:",
    "  address_en: string | null;\n  property_type: string | null;\n  official_star_rating: number | null;\n  description_vi:",
    "Home Hotel type"
  );

  matchEdit(
    "home",
    /const propertyType\s*=[\s\S]*?const href = `\/khach-san\/\$\{hotel\.slug\}`;/,
    `const propertyTypeLabels: Record<string, [string, string]> = {
                      hotel: ["Khách sạn", "Hotel"],
                      guesthouse: ["Guesthouse / Nhà khách", "Guesthouse"],
                      homestay: ["Homestay", "Homestay"],
                      serviced_apartment: ["Căn hộ dịch vụ", "Serviced apartment"]
                    };
                    const propertyType = propertyTypeLabels[hotel.property_type || ""]?.[isVi ? 0 : 1] ||
                      (isVi ? "Cơ sở lưu trú" : "Property");
                    const officialStars =
                      Number.isInteger(hotel.official_star_rating) &&
                      hotel.official_star_rating! >= 1 &&
                      hotel.official_star_rating! <= 5
                        ? hotel.official_star_rating
                        : null;
                    const href = \`/khach-san/\${hotel.slug}\`;`,
    "Home property type logic"
  );

  // HOME STARS - Find by JSX structure, not whitespace.
  {
    let source = updated.home;

    const pattern = /(\{propertyType\}\s*<\/span>)/;

    if (!pattern.test(source)) {
      throw new Error("Không tìm thấy nhãn loại cơ sở trên Home");
    }

    if (!source.includes('{"★".repeat(officialStars)}')) {
      source = source.replace(pattern, `$1
                           {officialStars !== null && (
                             <span
                               className="ml-2 inline-block text-[13px] tracking-[1px] text-amber-500"
                               aria-label={isVi ? officialStars + " sao" : officialStars + " stars"}
                             >
                               {"★".repeat(officialStars)}
                             </span>
                           )}`);
    }

    updated.home = source;
  }
  // HOME ADDRESS: Preserve the previously updated Supabase address.
  {
    let source = updated.home;

    const addressBlock = source.match(
      /<p className="mt-\[6px\][^"]*"[\s\S]*?<\/p>/
    );

    if (!addressBlock) {
      throw new Error("Không tìm thấy khối địa chỉ trên thẻ khách sạn Home");
    }

    if (!addressBlock[0].includes("hotel.address_vi") &&
        !addressBlock[0].includes("hotel.address_en")) {
      const cityPattern =
        /\{isVi\s*\?\s*"TP\. Hồ Chí Minh"\s*:\s*"Ho Chi Minh City"\}/;

      if (!cityPattern.test(addressBlock[0])) {
        throw new Error("Chưa xác định được biểu thức địa chỉ Home");
      }

      const updatedBlock = addressBlock[0].replace(
        cityPattern,
        `{(isVi
          ? hotel.address_vi || hotel.address_en
          : hotel.address_en || hotel.address_vi
        )?.normalize("NFC") ||
          (isVi ? "TP. Hồ Chí Minh" : "Ho Chi Minh City")}`
      );

      source = source.replace(addressBlock[0], updatedBlock);
    }

    updated.home = source;
  }


  updated.home = updated.home.replace(
    'className="relative min-h-[78px] px-[14px] pb-[10px] pt-[7px]"',
    'className="relative min-h-[112px] px-[14px] pb-[12px] pt-[7px]"'
  );

  updated.home = updated.home.replace(
    'className="mt-[6px] flex items-center gap-1 text-[10px] text-[#5b625d]"',
    'className="mt-[6px] flex items-start gap-1 pr-8 text-[11px] leading-[1.5] text-[#5b625d]"'
  );

  // HOTEL DETAIL DATA.
  edit(
    "hotelData",
    "  business_model: string | null;\n  latitude:",
    "  business_model: string | null;\n  property_type: string | null;\n  official_star_rating: number | null;\n  latitude:",
    "Hotel data type"
  );

  edit(
    "hotelData",
    "             business_model,\n             latitude,",
    "             business_model,\n             property_type,\n             official_star_rating,\n             latitude,",
    "Hotel detail select"
  );

  edit(
    "hotelClient",
    "  business_model: string | null;\n};",
    "  business_model: string | null;\n  property_type: string | null;\n  official_star_rating: number | null;\n};",
    "Hotel client type"
  );

  edit(
    "hotelClient",
    "        hotelName={displayH1}\n        locale={language}",
    "        hotelName={displayH1}\n        propertyType={initialHotel.property_type}\n        officialStarRating={initialHotel.official_star_rating}\n        locale={language}",
    "Hotel Hero props"
  );

  // HOTEL HERO.
  edit(
    "hotelHero",
    "  hotelName: string;\n  locale: Locale;",
    "  hotelName: string;\n  propertyType: string | null;\n  officialStarRating: number | null;\n  locale: Locale;",
    "Hotel Hero type"
  );

  edit(
    "hotelHero",
    "export default function HotelHero({ images, hotelName, locale, placeholderText }: Props)",
    "export default function HotelHero({ images, hotelName, propertyType, officialStarRating, locale, placeholderText }: Props)",
    "Hotel Hero function"
  );

  const heroInfo = `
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
          {Number.isInteger(officialStarRating) &&
           officialStarRating !== null &&
           officialStarRating >= 1 &&
           officialStarRating <= 5 && (
            <span
              className="text-lg tracking-[2px] text-amber-500"
              aria-label={locale === "vi" ? \`\${officialStarRating} sao\` : \`\${officialStarRating} stars\`}
            >
              {"★".repeat(officialStarRating)}
            </span>
          )}
        </div>
`;

  edit(
    "hotelHero",
    "          {hotelName}\n        </h1>",
    "          {hotelName}\n        </h1>\n" + heroInfo,
    "Hotel Hero badges"
  );

  // Save and test.
  const backupDir = ".hotel-fields-backup/" +
    new Date().toISOString().replace(/[:.]/g, "-");

  fs.mkdirSync(backupDir, { recursive: true });

  for (const [key, file] of Object.entries(files)) {
    fs.mkdirSync(require("path").join(backupDir, require("path").dirname(file)), {
      recursive: true
    });
    fs.writeFileSync(require("path").join(backupDir, file), original[key]);
    fs.writeFileSync(file, updated[key]);
  }

  console.log("Đã cập nhật 6 file. Đang kiểm tra build...");

  const build = cp.spawnSync(
    "cmd.exe",
    ["/d", "/s", "/c", "npm.cmd run build"],
    { stdio: "inherit" }
  );

  if (build.status !== 0) {
    for (const [key, file] of Object.entries(files)) {
      fs.writeFileSync(file, original[key]);
    }
    throw new Error("Build lỗi. Đã khôi phục 6 file gốc.");
  }

  console.log("========================================");
  console.log("HOTEL PROPERTY TYPE + STAR RATING OK");
  console.log("Backup:", backupDir);
  console.log("Chưa push GitHub.");
  console.log("========================================");

} catch (err) {
  console.error("ERROR:", err.message);
  process.exitCode = 1;
}
