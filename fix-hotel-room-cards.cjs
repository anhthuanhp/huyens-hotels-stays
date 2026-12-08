const fs = require("fs");
const cp = require("child_process");
const path = require("path");

const root = "D:\\huyengroup";
const file = path.join(root, "app", "khach-san", "[slug]", "HotelDetailClient.tsx");
const original = fs.readFileSync(file, "utf8");

if (original.includes("ROOM_CARD_UNIFORM_V1")) {
  console.log("Room cards already updated.");
  process.exit(0);
}

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const backup = path.join(root, ".bolt-hotel-backup", "room-cards-" + stamp);
fs.mkdirSync(backup, { recursive: true });
fs.writeFileSync(path.join(backup, "HotelDetailClient.tsx"), original);

try {
  let text = original;

  const start = text.indexOf("<article\n                        key={room.id}");
  if (start < 0) throw Error("Cannot find room card");

  const ending = "                      </article>";
  const endAt = text.indexOf(ending, start);
  if (endAt < 0) throw Error("Cannot find room card closing tag");

  const end = endAt + ending.length;
  let card = text.slice(start, end);

  const replace = (oldValue, newValue, name) => {
    if (!card.includes(oldValue)) throw Error("Cannot locate " + name);
    card = card.replace(oldValue, newValue);
  };

  replace(
    'className="overflow-hidden rounded-2xl',
    'className="flex h-full flex-col overflow-hidden rounded-2xl',
    "card layout"
  );

  replace(
    'className="p-5"',
    'className="flex flex-1 flex-col p-5"',
    "card body"
  );

  replace(
    'className="flex items-start justify-between gap-4"',
    'className="flex min-h-[56px] items-start justify-between gap-4"',
    "card title"
  );

  const descRegex = /\{roomDescription && \(\s*<p className="mt-3 line-clamp-3 text-sm leading-6 [^"]+">\s*\{roomDescription\}\s*<\/p>\s*\)\}/;
  if (!descRegex.test(card)) throw Error("Description markup changed");

  card = card.replace(descRegex, `
                          {/* ROOM_CARD_UNIFORM_V1 */}
                          <div className="mt-3 min-h-[48px]">
                            {roomDescription && (
                              <p className="line-clamp-2 text-sm leading-6 text-mist">
                                {roomDescription}
                              </p>
                            )}
                          </div>`);

  card = card.replace(
    'className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3',
    'className="mt-4 grid min-h-[76px] grid-cols-2 content-start gap-x-4 gap-y-3'
  );

  const amenityStart = card.indexOf("{amenities.length > 0 && (");
  const priceStart = card.indexOf('<div className="mt-5 flex flex-col gap-4 border-t', amenityStart);

  if (amenityStart < 0 || priceStart < 0) {
    throw Error("Cannot locate amenities and price sections");
  }

  const newAmenities = `
                          <div className="mt-4 min-h-[126px] border-t border-brand/10 pt-4">
                            {amenities.length > 0 && (
                              <>
                                <div className="mb-2 text-sm font-semibold text-ink">
                                  {language === "vi" ? "Tiện nghi" : "Amenities"}
                                </div>
                                <div className="grid gap-2 sm:grid-cols-2">
                                  {amenities.slice(0, 4).map((amenity, index) => (
                                    <div
                                      key={room.id + "-amenity-" + index}
                                      className="flex items-start gap-2 text-sm text-mist"
                                    >
                                      <Check className="mt-0.5 h-4 w-4 shrink-0" />
                                      <span>{amenity}</span>
                                    </div>
                                  ))}
                                </div>
                              </>
                            )}
                          </div>

                          <div className="min-h-[44px]">
                            {(roomDescription.length > 115 || amenities.length > 4) && (
                              <details className="group rounded-lg">
                                <summary className="flex cursor-pointer list-none items-center justify-between py-2 text-sm font-medium text-brand [&::-webkit-details-marker]:hidden">
                                  <span className="group-open:hidden">
                                    {language === "vi" ? "Xem thêm thông tin" : "Show more"}
                                  </span>
                                  <span className="hidden group-open:inline">
                                    {language === "vi" ? "Thu gọn" : "Show less"}
                                  </span>
                                  <svg
                                    aria-hidden="true"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    className="h-5 w-5 transition-transform group-open:rotate-180"
                                  >
                                    <path d="m6 9 6 6 6-6" />
                                  </svg>
                                </summary>
                                <div className="space-y-4 pb-4 pt-2">
                                  {roomDescription && (
                                    <p className="whitespace-pre-line text-sm leading-6 text-mist">
                                      {roomDescription}
                                    </p>
                                  )}
                                  {amenities.length > 4 && (
                                    <div className="grid gap-2 sm:grid-cols-2">
                                      {amenities.slice(4).map((amenity, index) => (
                                        <div
                                          key={room.id + "-extra-" + index}
                                          className="flex items-start gap-2 text-sm text-mist"
                                        >
                                          <Check className="mt-0.5 h-4 w-4 shrink-0" />
                                          <span>{amenity}</span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </details>
                            )}
                          </div>

                          `;

  card = card.slice(0, amenityStart) +
    newAmenities +
    card.slice(priceStart);

  card = card.replace(
    'className="mt-5 flex flex-col gap-4 border-t',
    'className="mt-auto flex flex-col gap-4 border-t'
  );

  text = text.slice(0, start) + card + text.slice(end);

  fs.writeFileSync(file, text, "utf8");

  const result = cp.spawnSync(
    "cmd.exe",
    ["/d", "/s", "/c", "npm.cmd run build"],
    { cwd: root, stdio: "inherit" }
  );

  if (result.status !== 0) throw Error("Build failed");

  console.log("==================================");
  console.log("ROOM CARDS UPDATED SUCCESSFULLY");
  console.log("BACKUP:", backup);
  console.log("==================================");

} catch (error) {
  fs.writeFileSync(file, original, "utf8");
  console.error("ERROR:", error.message);
  console.log("Original file restored.");
  process.exitCode = 1;
}
