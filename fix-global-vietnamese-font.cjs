const fs = require("fs");
const { spawnSync } = require("child_process");

const cssFile = "app/globals.css";
const homeFile = "app/HomeClient.tsx";

const cssOld = fs.readFileSync(cssFile, "utf8");
const homeOld = fs.readFileSync(homeFile, "utf8");

try {
  let css = cssOld;
  let home = homeOld;

  // 1. Font serif hỗ trợ tiếng Việt
  css = css.replaceAll(
    'Georgia, "Times New Roman", serif',
    'Cambria, "Times New Roman", serif'
  );

  // 2. Font riêng của Hero trang chủ
  if (!home.includes("'Playfair Display', Georgia, serif")) {
    throw new Error("Khong tim thay font Hero cu");
  }

  home = home.replaceAll(
    "'Playfair Display', Georgia, serif",
    'Cambria, "Times New Roman", serif'
  );

  // 3. Chuẩn hóa tiêu đề lấy từ Supabase
  const oldTitle = `const title = isVi
                        ? slide.title_vi?.trim() || fallback.titleVi
                        : slide.title_en?.trim() || fallback.titleEn;`;

  const newTitle = `const title = (isVi
                        ? slide.title_vi?.trim() || fallback.titleVi
                        : slide.title_en?.trim() || fallback.titleEn).normalize("NFC");`;

  if (!home.includes(oldTitle)) {
    throw new Error("Khong tim thay xu ly tieu de Hero");
  }

  home = home.replace(oldTitle, newTitle);

  fs.writeFileSync(cssFile, css, "utf8");
  fs.writeFileSync(homeFile, home, "utf8");

  const result = spawnSync(
    "cmd.exe",
    ["/d", "/s", "/c", "npm.cmd run build"],
    { stdio: "inherit" }
  );

  if (result.status !== 0) {
    throw new Error("Build failed");
  }

  console.log("GLOBAL VIETNAMESE FONT FIX OK");

} catch (err) {
  fs.writeFileSync(cssFile, cssOld, "utf8");
  fs.writeFileSync(homeFile, homeOld, "utf8");

  console.error("DA KHOI PHUC FILE GOC:", err.message);
  process.exitCode = 1;
}
