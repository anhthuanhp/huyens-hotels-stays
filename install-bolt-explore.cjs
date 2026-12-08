const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const root = "D:\\huyengroup";
const bolt = "D:\\bolt_huyen_explore\\project\\src";
const target = "app/kham-pha-huyens";
const backup = path.join(root, ".bolt-explore-backup",
  new Date().toISOString().replace(/[:.]/g, "-"));
const pending = new Map();
const originals = new Map();

function read(file) {
  if (!fs.existsSync(file)) throw Error("Missing: " + file);
  return fs.readFileSync(file, "utf8");
}
function put(rel, value) {
  pending.set(path.join(root, rel), value);
}
function requireReplace(s, a, b, label) {
  if (!s.includes(a)) throw Error("Source mismatch: " + label);
  return s.replace(a, b);
}
function save() {
  fs.mkdirSync(backup, {recursive:true});
  for (const [file, value] of pending) {
    const old = fs.existsSync(file) ? fs.readFileSync(file) : null;
    originals.set(file, old);
    if (old !== null) {
      const dest = path.join(backup, path.relative(root,file));
      fs.mkdirSync(path.dirname(dest), {recursive:true});
      fs.writeFileSync(dest,old);
    }
    fs.mkdirSync(path.dirname(file), {recursive:true});
    fs.writeFileSync(file,value,"utf8");
    console.log("UPDATED",path.relative(root,file));
  }
}
function restore() {
  for (const [file, old] of originals) {
    if (old === null) fs.rmSync(file,{force:true});
    else fs.writeFileSync(file,old);
  }
  console.log("RESTORED original files");
}

try {
  if (!fs.existsSync(path.join(root,"package.json")))
    throw Error("Run from the Huyengroup project");
  if (!fs.existsSync(bolt))
    throw Error("Bolt source folder not found: " + bolt);

  const base = path.join(bolt,"components","explore");
  const files = [
    "HeroSection.tsx",
    "StorySection.tsx",
    "CollectionSection.tsx",
    "PhilosophySection.tsx",
    "FinalCtaSection.tsx"
  ];
  const src = {};
  for (const f of files) src[f] = read(path.join(base,f));

  let story=src["StorySection.tsx"];
  story=requireReplace(story,
    "import { storyImage, storyImageSecondary } from '../../content/explore';",
    "", "story import");
  story=requireReplace(story,
    "export function StorySection({ t }: { t: Strings })",
    "export function StorySection({ t, images }: { t: Strings; images: string[] })",
    "story props");
  story=requireReplace(story,"src={storyImage}",
    "src={images[0] || '/images/huyens-hotels-stays-logo.webp'}",
    "story image");
  story=requireReplace(story,"src={storyImageSecondary}",
    "src={images[1] || images[0] || '/images/huyens-hotels-stays-logo.webp'}",
    "story image 2");
  src["StorySection.tsx"]=story;

  let cta=src["FinalCtaSection.tsx"];
  cta=requireReplace(cta,
    "import { ctaImage } from '../../content/explore';",
    "", "cta import");
  cta=requireReplace(cta,
    "export function FinalCtaSection({ t }: { t: Strings })",
    "export function FinalCtaSection({ t, image }: { t: Strings; image?: string })",
    "cta props");
  cta=requireReplace(cta,"src={ctaImage}",
    "src={image || '/images/huyens-hotels-stays-logo.webp'}",
    "cta image");
  src["FinalCtaSection.tsx"]=cta;

  let collection=src["CollectionSection.tsx"];
  collection=requireReplace(collection,
    "import { cardImages, hotelTypeLabel } from '../../content/explore';",
    "", "collection import");
  collection=requireReplace(collection,
    "  hotels,\n}: {",
    "  hotels,\n  hotelCovers,\n}: {",
    "collection props");
  collection=requireReplace(collection,
    "  hotels: Hotel[];\n})",
    "  hotels: Hotel[];\n  hotelCovers: Record<number, string>;\n})",
    "collection types");
  collection=requireReplace(collection,
    "image={cardImages[i % cardImages.length]}",
    "image={hotelCovers[hotel.id]}",
    "hotel cover");
  collection=collection.replace(
    /<span className="shrink-0 rounded-full bg-sage[\s\S]*?<\/span>/,
    "");
  collection=collection.replace(
    /<span className="pointer-events-none absolute bottom-3 left-4[\s\S]*?<\/span>/,
    "");
  collection=collection.replace('title={t.cardPlaceholder}',"");
  src["CollectionSection.tsx"]=collection;

  for(const f of files) {
    put(`${target}/bolt/components/explore/${f}`,src[f]);
  }
  put(`${target}/bolt/types/explore.ts`,
      read(path.join(bolt,"types","explore.ts")));

  const vi = {
    eyebrow:"Khám phá Huyen's",
    heroTitle:"Mỗi nơi ở, một câu chuyện riêng.",
    heroSub:"Every stay has its own story.",
    heroDesc:"Huyen's Hotels & Stays mang đến những không gian lưu trú có cá tính riêng, kết nối sự thoải mái, riêng tư và thuận tiện trong mỗi hành trình tại TP.HCM.",
    heroCta:"Khám phá hệ thống Huyen's",
    storyEyebrow:"Câu chuyện của chúng tôi",
    storyTitle:"Không chỉ là một nơi để ở.",
    storyP1:"Huyen's Hotels & Stays phát triển các loại hình khách sạn, guesthouse và homestay, hướng đến không gian lưu trú gần gũi, tiện nghi, riêng tư và phù hợp với nhiều nhu cầu.",
    storyP2:"Mỗi cơ sở mang phong cách riêng nhưng cùng chia sẻ định hướng đem đến kỳ lưu trú thuận tiện và thoải mái.",
    collectionEyebrow:"Bộ sưu tập",
    collectionTitle:"Khám phá những nơi ở của Huyen's",
    collectionSub:"Mỗi cơ sở mang một trải nghiệm riêng. Chọn nơi lưu trú phù hợp với hành trình của bạn.",
    cardCta:"Khám phá cơ sở",
    cardPlaceholder:"Ảnh thực tế",
    philosophyEyebrow:"Triết lý của chúng tôi",
    philosophyTitle:"Một trải nghiệm, nhiều phong cách.",
    comfort:"Thoải mái",
    comfortDesc:"Tiện nghi cần thiết, không gian phù hợp với mỗi nhu cầu.",
    privacy:"Riêng tư",
    privacyDesc:"Không gian để khách hàng tận hưởng kỳ lưu trú theo cách riêng.",
    convenience:"Thuận tiện",
    convenienceDesc:"Những lựa chọn lưu trú kết nối với nhịp sống thành phố.",
    ctaTitle:"Tìm một nơi ở dành cho bạn.",
    ctaDesc:"Từ chuyến đi ngắn ngày đến kỳ lưu trú dài hạn, khám phá những lựa chọn tại Huyen's Hotels & Stays.",
    ctaButton:"Khám phá các loại phòng"
  };
  const en = {
    eyebrow:"Explore Huyen's",
    heroTitle:"Every stay has its own story.",
    heroSub:"Mỗi nơi ở, một câu chuyện riêng.",
    heroDesc:"Huyen's Hotels & Stays offers distinctive places to stay, combining comfort, privacy and convenience in Ho Chi Minh City.",
    heroCta:"Explore Huyen's stays",
    storyEyebrow:"Our Story",
    storyTitle:"More than just a place to stay.",
    storyP1:"Huyen's Hotels & Stays develops hotels, guesthouses and homestays with welcoming, comfortable and private spaces.",
    storyP2:"Each property has its own character while sharing the same commitment to a comfortable and convenient stay.",
    collectionEyebrow:"The Collection",
    collectionTitle:"Explore Huyen's places to stay",
    collectionSub:"Each property offers its own experience. Find the stay that suits your journey.",
    cardCta:"Explore property",
    cardPlaceholder:"Actual property photo",
    philosophyEyebrow:"Our Philosophy",
    philosophyTitle:"One experience, many styles.",
    comfort:"Comfort",
    comfortDesc:"Thoughtful essentials and spaces suited to your needs.",
    privacy:"Privacy",
    privacyDesc:"A space to enjoy your stay your own way.",
    convenience:"Convenience",
    convenienceDesc:"Stay connected to the rhythm of the city.",
    ctaTitle:"Find a stay that's yours.",
    ctaDesc:"From short trips to extended stays, discover Huyen's Hotels & Stays.",
    ctaButton:"Explore room types"
  };
  const content = `export type Lang = "vi" | "en";\n`+
    `export const content = ${JSON.stringify({vi,en},null,2)};\n`;
  put(`${target}/bolt/content/explore.ts`,content);

  const client = `"use client";
import { useLanguage } from "../lib/use-language";
import { content } from "./bolt/content/explore";
import type { Hotel, HeroSlide } from "./bolt/types/explore";
import { HeroSection } from "./bolt/components/explore/HeroSection";
import { StorySection } from "./bolt/components/explore/StorySection";
import { CollectionSection } from "./bolt/components/explore/CollectionSection";
import { PhilosophySection } from "./bolt/components/explore/PhilosophySection";
import { FinalCtaSection } from "./bolt/components/explore/FinalCtaSection";

type Props = {
  hotels: Hotel[];
  heroSlides: HeroSlide[];
  hotelCovers: Record<number,string>;
};

export default function ExploreClient({hotels,heroSlides,hotelCovers}:Props) {
  const lang = useLanguage();
  const t = content[lang];
  const images = heroSlides.map(x=>x.image_url)
    .filter((x):x is string=>Boolean(x));
  return (
    <div className="min-h-screen bg-cream antialiased">
      <HeroSection t={t} slides={heroSlides}/>
      <StorySection t={t} images={images}/>
      <CollectionSection t={t} lang={lang}
        hotels={hotels} hotelCovers={hotelCovers}/>
      <PhilosophySection t={t}/>
      <FinalCtaSection t={t} image={images[2] || images[0]}/>
    </div>
  );
}
`;
  put(`${target}/ExploreClient.tsx`,client);

  const page = `import { createClient } from "@supabase/supabase-js";
import ExploreClient from "./ExploreClient";
import type { Hotel, HeroSlide } from "./bolt/types/explore";

export const revalidate = 60;

async function getExploreData() {
  const empty = {
    hotels: [] as Hotel[],
    heroSlides: [] as HeroSlide[],
    hotelCovers: {} as Record<number,string>
  };
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return empty;

  try {
    const supabase = createClient(url,key,{
      auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}
    });
    const [hr,hot] = await Promise.all([
      supabase.from("hero_slides")
        .select("id,image_url,title_vi,title_en")
        .eq("status","active")
        .order("position",{ascending:true}),
      supabase.from("hotels")
        .select("id,slug,name_vi,name_en,address_vi,address_en")
        .eq("status","active")
        .order("created_at",{ascending:true})
    ]);
    if(hr.error) console.error(hr.error);
    if(hot.error) console.error(hot.error);

    const hotels = (hot.data || []) as Hotel[];
    const covers:Record<number,string> = {};
    if(hotels.length) {
      const {data,error} = await supabase.from("media")
        .select("entity_id,public_url")
        .eq("entity_type","hotel")
        .eq("is_cover",true)
        .eq("status","active")
        .in("entity_id",hotels.map(h=>h.id));
      if(error) console.error(error);
      for(const m of data || []) {
        const id=Number(m.entity_id);
        if(Number.isFinite(id) && typeof m.public_url==="string" &&
           m.public_url.trim()) covers[id]=m.public_url;
      }
    }
    return {
      hotels,
      heroSlides:(hr.data || []) as HeroSlide[],
      hotelCovers:covers
    };
  } catch(e) {
    console.error("Explore page:",e);
    return empty;
  }
}
export default async function KhamPhaHuyensPage() {
  const data=await getExploreData();
  return <ExploreClient {...data}/>;
}
`;
  put(`${target}/page.tsx`,page);

  const cssFile=path.join(root,"app","globals.css");
  let css=read(cssFile);
  if(!css.includes("/* Huyen Explore Bolt Palette */")) {
    css+=`
/* Huyen Explore Bolt Palette */
@theme {
  --color-pine: #103A29;
  --color-pine-deep: #092B1E;
  --color-pine-accent: #24603F;
  --color-cream: #F7F6F1;
  --color-sage: #E9EFE8;
  --color-ink: #17392A;
  --color-moss: #56645A;
  --font-serif: Georgia, "Times New Roman", serif;
}
`;
    put("app/globals.css",css);
  }

  console.log("Files prepared:",pending.size);
  save();

  const run=spawnSync("npm.cmd",["run","build"],{
    cwd:root,stdio:"inherit",shell:true
  });
  if(run.status!==0) throw Error("BUILD FAILED");

  console.log("==================================");
  console.log("BOLT EXPLORE INTEGRATION OK");
  console.log("BACKUP:",backup);
  console.log("No git commit or push was made.");
  console.log("==================================");
} catch(e) {
  console.error("ERROR:",e.message);
  if(originals.size) restore();
  process.exitCode=1;
}
