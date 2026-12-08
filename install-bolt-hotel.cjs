const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const root = "D:\\huyengroup";
const bolt = "D:\\bolt_huyen_hotel\\project\\src";
const dest = "app/khach-san/[slug]";
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const backup = path.join(root, ".bolt-hotel-backup", stamp);
const changes = new Map();
const originals = new Map();

function read(file) {
  if (!fs.existsSync(file)) throw Error("Missing: " + file);
  return fs.readFileSync(file, "utf8");
}
function stage(rel, content) {
  changes.set(path.join(root, rel), content);
}
function replaceRequired(s, from, to, label) {
  if (!s.includes(from)) throw Error("Mismatch: " + label);
  return s.replace(from, to);
}
function save() {
  fs.mkdirSync(backup, {recursive:true});
  for (const [file, content] of changes) {
    const old = fs.existsSync(file) ? fs.readFileSync(file) : null;
    originals.set(file, old);
    if (old) {
      const out = path.join(backup, path.relative(root,file));
      fs.mkdirSync(path.dirname(out), {recursive:true});
      fs.writeFileSync(out, old);
    }
    fs.mkdirSync(path.dirname(file), {recursive:true});
    fs.writeFileSync(file, content, "utf8");
    console.log("UPDATED:", path.relative(root,file));
  }
}
function rollback() {
  for (const [file, old] of originals) {
    if (old === null) fs.rmSync(file, {force:true});
    else fs.writeFileSync(file, old);
  }
  console.log("ROLLBACK COMPLETED");
}

try {
  const original = path.join(root,dest,"HotelDetailClient.tsx");
  const heroFile = path.join(bolt,"components/hotel/HotelHero.tsx");
  const ctaFile = path.join(bolt,"components/hotel/FinalCta.tsx");

  let page = read(original);
  let hero = read(heroFile);
  let cta = read(ctaFile);

  if (page.includes("BoltHotelHero")) {
    throw Error("Bolt Hotel integration already exists.");
  }

  for (const name of ["HotelHero.tsx","FinalCta.tsx"]) {
    let s = name === "HotelHero.tsx" ? hero : cta;
    s = s.replaceAll("@/types/hotel","../types/hotel")
         .replaceAll("@/lib/i18n","../lib/i18n")
         .replaceAll("@/lib/uiText","../lib/uiText")
         .replaceAll("container-page",
           "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8");
    stage(`${dest}/bolt/components/${name}`,s);
  }

  stage(`${dest}/bolt/types/hotel.ts`,
    read(path.join(bolt,"types/hotel.ts")));
  stage(`${dest}/bolt/lib/i18n.ts`,
    read(path.join(bolt,"lib/i18n.ts")));
  stage(`${dest}/bolt/lib/uiText.ts`,
    read(path.join(bolt,"lib/uiText.ts")));

  page = replaceRequired(page,
    'import HotelBookingSidebar from "./HotelBookingSidebar";',
    `import HotelBookingSidebar from "./HotelBookingSidebar";
import BoltHotelHero from "./bolt/components/HotelHero";
import BoltFinalCta from "./bolt/components/FinalCta";`,
    "imports"
  );

  const galleryData = `
  // Real room photos belonging to this hotel.
  // No stock or demo imagery is used.
  const galleryImages = Array.from(
    new Set(
      activeRooms
        .map((room) => roomCovers[room.id])
        .filter((url): url is string =>
          typeof url === "string" && url.trim().length > 0
        )
    )
  ).map((url) => ({
    url,
    alt: {
      vi: "Hình ảnh phòng tại " + hotelName,
      en: "Room photo at " + hotelName
    }
  }));

`;

  page = replaceRequired(page,
    '  return (\n    <main className="min-h-screen bg-white text-slate-900">',
    galleryData + `  return (
    <main className="min-h-screen bg-cream text-ink">
      <BoltHotelHero
        images={galleryImages}
        hotelName={displayH1}
        locale={language}
        placeholderText={language === "vi"
          ? "Hình ảnh phòng đang được cập nhật"
          : "Room photos coming soon"}
      />`,
    "main and gallery"
  );

  page = replaceRequired(page,
    `              <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                {displayH1}
              </h1>`,
    "",
    "duplicate H1"
  );

  page = replaceRequired(page,
    '      </div>\n    </main>\n  );',
    `      </div>
      <BoltFinalCta hotelName={hotelName} locale={language} />
    </main>
  );`,
    "final CTA"
  );

  // Boutique Hotel palette: style changes only, preserve business logic.
  const colors = [
    ["text-slate-950","text-brand"],
    ["text-slate-900","text-ink"],
    ["text-slate-800","text-ink"],
    ["text-slate-700","text-mist"],
    ["text-slate-600","text-mist"],
    ["text-slate-500","text-mist"],
    ["text-sky-600","text-brand-accent"],
    ["text-sky-700","text-brand-accent"],
    ["bg-sky-600","bg-brand"],
    ["hover:bg-sky-700","hover:bg-brand-accent"],
    ["bg-slate-900","bg-brand-deep"],
    ["bg-slate-50","bg-sage/50"],
    ["bg-slate-100","bg-sage"],
    ["border-slate-200","border-brand/10"],
    ["border-slate-100","border-brand/10"],
    ["border-slate-300","border-brand/20"]
  ];

  for (const [from,to] of colors) {
    page = page.replace(
      new RegExp("(?<![\\w-])"+from+"(?![\\w-])","g"),
      to
    );
  }

  page = page.replace(
    'mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8',
    'mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14'
  );

  stage(`${dest}/HotelDetailClient.tsx`,page);

  let css=read(path.join(root,"app/globals.css"));
  if (!css.includes("/* Bolt Hotel Detail Theme */")) {
    css += `
/* Bolt Hotel Detail Theme */
@theme {
  --color-brand: #103A29;
  --color-brand-deep: #092B1E;
  --color-brand-accent: #24603F;
  --color-cream: #F7F6F1;
  --color-sage: #E9EFE8;
  --color-ink: #17392A;
  --color-muted: #56645A;
  --color-mist: #56645A;
  --font-display: Georgia, "Times New Roman", serif;
  --tracking-widest2: 0.20em;
  --shadow-card: 0 12px 32px -12px rgba(9,43,30,.14);
  --shadow-lift: 0 24px 48px -16px rgba(9,43,30,.22);
}
@keyframes hotelZoomIn {
  from {opacity:0; transform:scale(.97);}
  to {opacity:1; transform:scale(1);}
}
.animate-zoom-in {
  animation: hotelZoomIn .25s ease-out both;
}
`;
    stage("app/globals.css",css);
  }

  console.log("Prepared",changes.size,"files.");
  save();

  const result=spawnSync("cmd.exe",
    ["/d","/s","/c","npm.cmd run build"],
    {cwd:root,stdio:"inherit"}
  );

  if(result.status!==0) throw Error("BUILD FAILED");

  console.log("==================================");
  console.log("BOLT HOTEL INTEGRATION OK");
  console.log("BACKUP:",backup);
  console.log("No Git commit or push was made.");
  console.log("==================================");

} catch(e) {
  console.error("ERROR:",e.message);
  if(originals.size) rollback();
  process.exitCode=1;
}
