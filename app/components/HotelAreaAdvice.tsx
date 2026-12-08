import { localizedHref } from "../lib/localized-path";
const areas: Record<string, { vi: string; en: string }> = {
  "anh-kim-hotel": { vi: "Từ khu Cô Bắc, bạn có thể lên lịch di chuyển tới Bùi Viện, chợ Bến Thành và các điểm tham quan trung tâm. Nên kiểm tra lộ trình theo đúng địa chỉ nơi hẹn, đặc biệt nếu đi công tác hoặc có giờ vào làm cố định. Khi đến cơ sở, dùng đúng địa chỉ 310 Cô Bắc thay vì chỉ nhập tên khu vực.", en: "Use the Co Bac area as a base for planning visits to Bui Vien, Ben Thanh Market and central sights. Check the route to your exact appointment, especially for work trips with a fixed start time. Use the property address, 310 Co Bac, rather than just a neighbourhood label." },
  "huyen-house": { vi: "Huyen House ở 18A/139 Nguyễn Thị Minh Khai, phù hợp để lên lịch công tác, đi học hoặc hẹn lãnh sự quanh khu trung tâm. Kiểm tra đường vào địa chỉ trong hẻm và đúng địa điểm hẹn; không mặc định mọi văn phòng lãnh sự nằm cùng một nơi. Gửi giờ đến để cơ sở hướng dẫn nhận phòng.", en: "Huyen House is at 18A/139 Nguyen Thi Minh Khai, a base to consider for work, study or consular appointments. Check the lane access and the exact appointment address; do not assume all consular offices share one location. Send your arrival time for check-in guidance." },
};
export default function HotelAreaAdvice({ slug, language }: { slug: string; language: "vi" | "en" }) {
  const copy = areas[slug];
  return copy ? <><p className="leading-8 text-slate-600">{copy[language]}</p><a className="mt-3 inline-flex min-h-12 items-center font-semibold text-sky-800 underline" href={localizedHref("/khach-san/" + encodeURIComponent(slug), language)}>{language === "vi" ? "Xem địa chỉ và thông tin cơ sở" : "View property address and details"}</a></> : null;
}
