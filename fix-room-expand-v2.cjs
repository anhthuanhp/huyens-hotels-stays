const fs = require("fs");
const cp = require("child_process");
const path = require("path");

const root = "D:\\huyengroup";
const file = path.join(root, "app", "khach-san", "[slug]", "HotelDetailClient.tsx");
const original = fs.readFileSync(file, "utf8");
const backup = path.join(
  root, ".bolt-hotel-backup",
  "room-expand-" + new Date().toISOString().replace(/[:.]/g, "-")
);

try {
  if (!original.includes("ROOM_CARD_UNIFORM_V1")) {
    throw Error("Khong tim thay phien ban card da sua truoc do.");
  }
  if (original.includes("ROOM_EXPAND_INLINE_V2")) {
    throw Error("Ban sua V2 da duoc cai dat.");
  }

  let s = original;

  // Trang thai mo rong rieng cho tung phong.
  s = s.replace(
    "  const language = useLanguage();",
    `  const language = useLanguage();
  // ROOM_EXPAND_INLINE_V2
  const [expandedRoomIds, setExpandedRoomIds] = useState<number[]>([]);

  const toggleRoom = (id: number) => {
    setExpandedRoomIds((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id]
    );
  };`
  );

  // Chi mo rong phan mo ta tai vi tri cu.
  const descriptionFrom =
    'className="line-clamp-2 text-sm leading-6 text-mist"';
  const descriptionTo =
    'className={`text-sm leading-6 text-mist ${expandedRoomIds.includes(room.id) ? "" : "line-clamp-2"}`}';

  if (!s.includes(descriptionFrom)) {
    throw Error("Khong tim thay mo ta phong.");
  }
  s = s.replace(descriptionFrom, descriptionTo);

  // Tien nghi hien them ngay trong danh sach cu.
  const amenityFrom = "amenities.slice(0, 4).map((amenity, index)";
  const amenityTo =
    "(expandedRoomIds.includes(room.id) ? amenities : amenities.slice(0, 4)).map((amenity, index)";

  if (!s.includes(amenityFrom)) {
    throw Error("Khong tim thay danh sach tien nghi.");
  }
  s = s.replace(amenityFrom, amenityTo);

  // Xoa khoi giai thich trung lap, thay bang nut mo rong.
  const from = s.indexOf('<div className="min-h-[44px]">');
  const to = s.indexOf(
    '<div className="mt-auto flex flex-col gap-4 border-t',
    from
  );

  if (from < 0 || to < 0 || to - from > 6000) {
    throw Error("Khong tim thay khoi xem them cu.");
  }

  const replacement = `
                          <div className="flex min-h-[48px] items-center">
                            {(roomDescription || amenities.length > 4) && (
                              <button
                                type="button"
                                onClick={() => toggleRoom(room.id)}
                                aria-expanded={expandedRoomIds.includes(room.id)}
                                className="flex w-full items-center justify-between rounded-lg border border-brand/25 bg-sage/60 px-4 py-3 text-sm font-bold uppercase tracking-wide text-brand transition-colors hover:border-brand hover:bg-sage"
                              >
                                <span>
                                  {expandedRoomIds.includes(room.id)
                                    ? (language === "vi" ? "THU GỌN" : "SHOW LESS")
                                    : (language === "vi" ? "XEM ĐẦY ĐỦ THÔNG TIN" : "VIEW ALL DETAILS")}
                                </span>
                                <svg
                                  aria-hidden="true"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  className={\`h-5 w-5 transition-transform \${
                                    expandedRoomIds.includes(room.id) ? "rotate-180" : ""
                                  }\`}
                                >
                                  <path d="m6 9 6 6 6-6" />
                                </svg>
                              </button>
                            )}
                          </div>

                          `;

  s = s.slice(0, from) + replacement + s.slice(to);

  fs.mkdirSync(backup, { recursive: true });
  fs.writeFileSync(path.join(backup, "HotelDetailClient.tsx"), original);
  fs.writeFileSync(file, s, "utf8");

  const result = cp.spawnSync(
    "cmd.exe",
    ["/d", "/s", "/c", "npm.cmd run build"],
    { cwd: root, stdio: "inherit" }
  );

  if (result.status !== 0) {
    throw Error("Build failed");
  }

  console.log("==================================");
  console.log("ROOM EXPAND INLINE V2 OK");
  console.log("BACKUP:", backup);
  console.log("==================================");

} catch (e) {
  if (fs.existsSync(backup)) {
    fs.writeFileSync(file, original, "utf8");
    console.log("Original restored.");
  }
  console.error("ERROR:", e.message);
  process.exitCode = 1;
}
