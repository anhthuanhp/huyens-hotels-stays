const fs = require("fs");
const { spawnSync } = require("child_process");

const files = {
  css: "app/globals.css",
  list: "app/blog/bolt/BlogPageClient.tsx",
  i18n: "app/blog/bolt/blog-i18n.ts",
  detail: "app/blog/[slug]/BlogDetailClient.tsx"
};

const originals = {};

function replace(file, oldText, newText) {
  const content = fs.readFileSync(file, "utf8");
  if (!content.includes(oldText)) {
    throw new Error("Khong tim thay doan can sua: " + file);
  }
  fs.writeFileSync(file, content.replace(oldText, newText), "utf8");
}

try {
  for (const f of Object.values(files)) {
    originals[f] = fs.readFileSync(f, "utf8");
  }

  replace(
    files.list,
    'className="min-h-screen bg-cream font-sans',
    'className="blog-journal min-h-screen bg-cream font-sans'
  );

  replace(
    files.detail,
    'className="min-h-screen bg-white text-slate-900"',
    'className="blog-article min-h-screen bg-white text-slate-900"'
  );

  replace(
    files.i18n,
    'return (language === "en" ? post.title_en || post.title_vi : post.title_vi) || post.title_en;',
    'return ((language === "en" ? post.title_en || post.title_vi : post.title_vi) || post.title_en || "").normalize("NFC");'
  );

  replace(
    files.detail,
    '  const category = isVi',
    '  const normalizedTitle = (title || "").normalize("NFC");\n\n  const category = isVi'
  );

  replace(
    files.detail,
    '            {title}\n          </h1>',
    '            {normalizedTitle}\n          </h1>'
  );

  fs.appendFileSync(files.css, `

/* Blog Vietnamese typography fix */
.blog-journal .font-serif,
.blog-article h1,
.blog-article h2,
.blog-article h3 {
  font-family: Cambria, "Times New Roman", serif;
}
`);

  const result = spawnSync(
    "cmd.exe",
    ["/d", "/s", "/c", "npm.cmd run build"],
    { stdio: "inherit" }
  );

  if (result.status !== 0) {
    throw new Error("Build failed");
  }

  console.log("BLOG VIETNAMESE FONT FIX OK");

} catch (error) {
  for (const [file, content] of Object.entries(originals)) {
    fs.writeFileSync(file, content, "utf8");
  }
  console.error("DA KHOI PHUC FILE GOC:", error.message);
  process.exitCode = 1;
}
