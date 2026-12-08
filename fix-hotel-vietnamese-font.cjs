const fs = require("fs");
const { spawnSync } = require("child_process");

const root = "app/khach-san/[slug]";
const clientFile = root + "/HotelDetailClient.tsx";
const heroFile = root + "/bolt/components/HotelHero.tsx";

const files = [clientFile, heroFile];
const originals = {};

try {
  for (const file of files) {
    originals[file] = fs.readFileSync(file, "utf8");
  }

  let client = originals[clientFile];
  let hero = originals[heroFile];

  // Chuẩn hóa H1, gồm tiêu đề SEO và tên khách sạn từ Supabase.
  const oldH1 = "seoH1?.[language] || hotelName;";
  const newH1 = '(seoH1?.[language] || hotelName).normalize("NFC");';

  if (client.includes(oldH1)) {
    client = client.replace(oldH1, newH1);
  } else if (!client.includes(newH1)) {
    throw new Error("Khong tim thay displayH1");
  }

  // Chuẩn hóa tên được truyền vào HotelHero.
  const oldHeroName = "export default function HotelHero({ images, hotelName, locale, placeholderText }: Props) {";
  const newHeroName = oldHeroName +
    '\n  hotelName = hotelName.normalize("NFC");';

  if (!hero.includes('hotelName = hotelName.normalize("NFC");')) {
    if (!hero.includes(oldHeroName)) {
      throw new Error("Khong tim thay HotelHero");
    }
    hero = hero.replace(oldHeroName, newHeroName);
  }

  // Font tương thích tiếng Việt, bỏ letter spacing bất thường.
  const oldClass = 'className="font-display text-4xl leading-tight text-brand sm:text-5xl lg:text-6xl"';
  const newClass = 'className="text-4xl leading-[1.2] tracking-normal text-brand sm:text-5xl lg:text-6xl" style={{ fontFamily: \'Cambria, "Times New Roman", serif\' }}';

  if (hero.includes(oldClass)) {
    hero = hero.replace(oldClass, newClass);
  } else if (!hero.includes(newClass)) {
    throw new Error("Khong tim thay class H1");
  }

  fs.writeFileSync(clientFile, client, "utf8");
  fs.writeFileSync(heroFile, hero, "utf8");

  const result = spawnSync(
    "cmd.exe",
    ["/d", "/s", "/c", "npm.cmd run build"],
    { stdio: "inherit" }
  );

  if (result.status !== 0) throw new Error("BUILD FAILED");

  console.log("HOTEL VIETNAMESE TYPOGRAPHY FIX OK");

} catch (err) {
  for (const [file, content] of Object.entries(originals)) {
    fs.writeFileSync(file, content, "utf8");
  }

  console.error("DA KHOI PHUC FILE GOC:", err.message);
  process.exitCode = 1;
}
