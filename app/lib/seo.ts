import type { Metadata } from "next";
import { isLocalizedPath, languageAlternates, localizedHref } from "./localized-path";

export const SITE_NAME = "Huyen's Hotels & Stays";
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://huyenhotels.com").replace(/\/+$/, "");
export const DEFAULT_SHARE_IMAGE = "/images/huyens-hotels-stays-logo.png";

export function cleanSeoText(value: string | null | undefined): string {
  return (value || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()
    .replace(/Doulbe/g, "Double").replace(/Windown/g, "Window").replace(/tiết kiếm/g, "tiết kiệm");
}

export function seoDescription(value: string, limit = 158): string {
  const text = cleanSeoText(value);
  if (text.length <= limit) return text;
  const shortened = text.slice(0, limit - 1);
  const space = shortened.lastIndexOf(" ");
  return shortened.slice(0, space > limit * 0.6 ? space : shortened.length).trimEnd() + "…";
}

export const STATIC_SEO: Record<string, { title: string; description: string }> = {
  "/khach-san-quan-1-cu": { title: "Khách sạn Quận 1 cũ Sài Gòn", description: "Tìm hiểu cách chọn khách sạn Quận 1 cũ, trung tâm Sài Gòn cùng Huyen's. So sánh vị trí, loại phòng và chính sách trước khi gửi yêu cầu đặt phòng." },
  "/": { title: "Huyen's Hotels & Stays \| Khách sạn, homestay TP.HCM", description: "Khám phá khách sạn và homestay Huyen’s tại Quận 1 cũ, trung tâm Sài Gòn. Xem cơ sở ở Cô Bắc, Đỗ Quang Đẩu, Nguyễn Thị Minh Khai và đặt phòng trực tiếp." },
  "/phong": { title: "Phòng và giá lưu trú tại TP.HCM", description: "So sánh phòng theo giá mỗi đêm, diện tích, sức chứa và tiện nghi tại Huyen's Hotels & Stays ở TP.HCM. Chọn ngày lưu trú và xem thông tin đặt phòng." },
  "/kham-pha-huyens": { title: "Khám phá Huyen's Hotels & Stays tại TP.HCM", description: "Tìm hiểu Huyen's Hotels & Stays và các cơ sở lưu trú tại TP.HCM. Khám phá phong cách từng khách sạn, guesthouse, homestay và cách liên hệ đặt phòng." },
  "/trai-nghiem": { title: "Trải nghiệm và khám phá TP.HCM", description: "Khám phá hoạt động, ẩm thực và những góc phố tại TP.HCM cùng Huyen's Hotels & Stays. Tham khảo ý tưởng trải nghiệm để lên kế hoạch cho kỳ lưu trú." },
  "/blog": { title: "Blog và kinh nghiệm du lịch TP.HCM", description: "Đọc kinh nghiệm chọn khách sạn, khám phá ẩm thực và lịch trình du lịch TP.HCM trên blog Huyen's Hotels & Stays để chuẩn bị cho chuyến đi của bạn." },
  "/lien-he": { title: "Liên hệ và hỗ trợ đặt phòng", description: "Liên hệ Huyen's Hotels & Stays để hỏi phòng, giá và điều kiện lưu trú tại TP.HCM. Xem số điện thoại, email và gửi yêu cầu hỗ trợ qua website." },
  "/chinh-sach-dat-phong": { title: "Chính sách đặt phòng", description: "Đọc quy định đặt phòng tại Huyen's Hotels & Stays: thông tin khách, giá phòng, nhận và trả phòng, thay đổi yêu cầu và trách nhiệm khi lưu trú." },
  "/chinh-sach-huy-phong": { title: "Chính sách hoàn và hủy phòng", description: "Tìm hiểu điều kiện hoàn tiền, hủy phòng, đổi ngày lưu trú và trường hợp không đến tại Huyen's Hotels & Stays trước khi xác nhận đặt phòng." },
  "/chinh-sach-bao-mat": { title: "Chính sách bảo mật thông tin", description: "Xem cách Huyen's Hotels & Stays thu thập, sử dụng và bảo vệ thông tin khi bạn tìm phòng, gửi yêu cầu đặt phòng hoặc liên hệ qua website." },
  "/chinh-sach-khac": { title: "Chính sách giá, cọc và thanh toán", description: "Xem chính sách giá, đặt cọc, thanh toán, khiếu nại và chấm dứt thuê phòng tại Huyen's Hotels & Stays. Xác nhận điều kiện áp dụng trước khi thanh toán." },
  "/tim-phong": { title: "Tìm phòng theo ngày tại TP.HCM", description: "Chọn khách sạn, ngày nhận và trả phòng, số khách tại Huyen's Hotels & Stays. Xem phòng và giá theo đêm trước khi gửi yêu cầu đặt phòng." },
  "/dat-phong": { title: "Xác nhận yêu cầu đặt phòng", description: "Kiểm tra khách sạn, loại phòng, ngày lưu trú và tổng tiền tại Huyen's Hotels & Stays. Nhập thông tin liên hệ và gửi yêu cầu đặt phòng trực tiếp." },
};

export function staticMetadata(path: string): Metadata {
  const copy = STATIC_SEO[path];
  if (!copy) throw new Error(`Missing SEO copy: ${path}`);
  const title = path === "/" || path === "/kham-pha-huyens" ? copy.title : `${copy.title} | Huyen's`;
  const description = seoDescription(copy.description);
  const url = path === "/" ? SITE_URL : SITE_URL + path;
  const index = path !== "/tim-phong" && path !== "/dat-phong";
  return {
    title: { absolute: title }, description,
    alternates: isLocalizedPath(path) && index ? languageAlternates(path, SITE_URL) : { canonical: url },
    robots: { index, follow: true, googleBot: { index, follow: true, "max-image-preview": "large" } },
    openGraph: { type: "website", locale: "vi_VN", siteName: SITE_NAME, title, description, url, images: [DEFAULT_SHARE_IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [DEFAULT_SHARE_IMAGE] },
  };
}


export function englishInformationMetadata(path: string, title: string, description: string): Metadata {
  const url = SITE_URL + localizedHref(path, "en");
  const fullTitle = `${title} | ${SITE_NAME}`;
  return {
    title: { absolute: fullTitle },
    description,
    alternates: { ...languageAlternates(path, SITE_URL), canonical: url },
    openGraph: { type: "website", title: fullTitle, description, url, locale: "en_US", siteName: SITE_NAME, images: [DEFAULT_SHARE_IMAGE] },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [DEFAULT_SHARE_IMAGE] },
  };
}

type HotelSeoData = { slug?: string; name_vi: string | null; name_en: string | null; address_vi: string | null; address_en: string | null };
export function seoHotelName(slug: string, fallback: string): string {
  const names: Record<string, string> = {
    "anh-kim-hotel": "Anh Kim Hotel",
    "ae-guesthouse": "A&E Guesthouse",
    "huyen-house": "Huyen House",
    "huyenhomestay": "Huyen Homestay",
  };
  return names[slug] || cleanSeoText(fallback);
}

export function hotelSeo(hotel: HotelSeoData) {
  const name = cleanSeoText(hotel.name_vi || hotel.name_en) || "Cơ sở lưu trú";
  const address = cleanSeoText(hotel.address_vi || hotel.address_en);
  const positioning: Record<string, { title: string; description: string }> = {
    "anh-kim-hotel": { title: "Anh Kim Hotel – Cô Bắc, gần Bùi Viện", description: "Anh Kim Hotel tại 310 Cô Bắc, trung tâm TP.HCM, gần Bùi Viện. Xem phòng đôi, phòng gia đình, tiện nghi, giá theo đêm và gửi yêu cầu đặt phòng trực tiếp." },
    "ae-guesthouse": { title: "A&E Guesthouse – Gần Bùi Viện", description: "A&E Guesthouse tại 26/3 Đỗ Quang Đẩu, gần Bùi Viện và Phạm Ngũ Lão, TP.HCM. Khám phá phòng đôi, phòng gia đình, giá lưu trú và đặt phòng trực tiếp." },
    "huyen-house": { title: "Huyen House – Gần Lãnh sự quán Mỹ", description: "Huyen House tại 18A/139 Nguyễn Thị Minh Khai, TP.HCM, thuận tiện cho lịch hẹn lãnh sự, đi học và công tác. Xem loại phòng, giá và thông tin đặt phòng." },
    "huyenhomestay": { title: "Huyen Homestay – Thuê tháng TP.HCM", description: "Huyen Homestay tại 18A/43 Nguyễn Thị Minh Khai, trung tâm TP.HCM. Khám phá lựa chọn ở dài ngày, phòng cho cá nhân hoặc gia đình và thông tin thuê tháng." },
  };
  const copy = hotel.slug ? positioning[hotel.slug] : undefined;
  if (copy) return { title: copy.title + " | Huyen's", description: seoDescription(copy.description) };
  return { title: `${name} tại TP.HCM | Huyen's Hotels & Stays`, description: seoDescription(`${name}${address ? " tại " + address : ""}. Xem loại phòng, tiện nghi, giá thuê và gửi yêu cầu đặt phòng trực tiếp với Huyen's.`) };
}


export const DISTRICT_ONE_GUIDE_SLUG = "kinh-nghiem-chon-khach-san-o-quan-1";
export const DISTRICT_ONE_GUIDE_EN = {
  title: "Where to Stay in District 1, Ho Chi Minh City",
  description: "Compare areas around Bui Vien, Ben Thanh and Nguyen Thi Minh Khai by transport, noise and room options before choosing where to stay in District 1.",
};

export const BLOG_SEO: Record<string, { title: string; description: string }> = {
  "huyen-homestay-luu-tru-dai-ngay-nguyen-thi-minh-khai": { title: "Chọn phòng nghỉ tại Huyen Homestay, Sài Gòn", description: "Xem các loại phòng tại Huyen Homestay trên đường Nguyễn Thị Minh Khai và chọn chỗ ở theo số khách, vị trí và nhu cầu lưu trú tại Sài Gòn." },
  "anh-kim-hotel-co-bac-chon-phong-cap-doi-gia-dinh": { title: "Anh Kim Hotel: Chọn phòng đôi hay phòng gia đình", description: "So sánh phòng Standard Double, phòng có cửa sổ, ban công và Family tại Anh Kim Hotel, 310 Cô Bắc. Gợi ý chọn phòng theo số khách và nhu cầu lưu trú." },
  "huyen-house-di-hoc-hen-lanh-su-nguyen-thi-minh-khai": { title: "Huyen House: Lưu trú khi đi học và hẹn lãnh sự", description: "Tìm nơi lưu trú ở Nguyễn Thị Minh Khai khi có lịch hẹn Tổng Lãnh sự quán Mỹ hoặc đi học tại TP.HCM? Tham khảo phòng và kinh nghiệm tại Huyen House." },
  "huyen-house-nguyen-thi-minh-khai-phong-mot-hai-nguoi": { title: "Huyen House: Phòng cho 1–2 người", description: "Tìm hiểu Huyen House tại 18A/139 Nguyễn Thị Minh Khai: phòng Cozy cho một người và Deluxe Double cho hai người. Xem thông tin trước khi đặt phòng." },
  "kinh-nghiem-chon-khach-san-o-quan-1": { title: "Cách chọn khách sạn Quận 1 TP.HCM", description: "Kinh nghiệm chọn khách sạn ở khu vực Quận 1 TP.HCM cho người lần đầu đến Sài Gòn: cân nhắc vị trí, loại phòng và điều kiện đặt phòng trước chuyến đi." },
  "khach-san-gan-cho-ben-thanh": { title: "Cách chọn khách sạn gần chợ Bến Thành", description: "Tìm hiểu cách chọn khách sạn gần chợ Bến Thành khi du lịch TP.HCM. Cân nhắc vị trí, nhu cầu lưu trú và thông tin phòng để chọn nơi nghỉ phù hợp." },
  "kinh-nghiem-khi-luu-tru-tai-sai-gon": { title: "Kinh nghiệm lưu trú tại Sài Gòn", description: "Tham khảo kinh nghiệm lưu trú tại Sài Gòn để chuẩn bị chuyến đi TP.HCM. Tìm hiểu việc chọn nơi nghỉ và những thông tin cần kiểm tra trước khi đặt phòng." },
  "nhung-dieu-nen-biet-khi-du-lich-ho-chi-minh-city": { title: "Du lịch TP.HCM lần đầu: đi lại và chọn chỗ ở", description: "Đi từ Tân Sơn Nhất về trung tâm, dự trù cước taxi và chọn nơi ở khu Bùi Viện, Bến Thành hay Nguyễn Thị Minh Khai. Hướng dẫn du lịch TP.HCM lần đầu." },
  "an-gi-o-trung-tam-tp-ho-chi-minh": { title: "Ăn gì ở trung tâm TP.HCM?", description: "Khám phá gợi ý món ăn nên thử ở trung tâm TP.HCM cùng Huyen's Hotels & Stays. Tham khảo ý tưởng ẩm thực để kết hợp với lịch trình khám phá thành phố." },
  "mot-ngay-song-cham-o-ho-chi-minh-city": { title: "Một ngày sống chậm ở TP.HCM", description: "Gợi ý một ngày sống chậm tại TP.HCM với cà phê, những con phố, ẩm thực và nhịp sống địa phương. Tham khảo lịch trình nhẹ nhàng cho chuyến lưu trú." },
};
