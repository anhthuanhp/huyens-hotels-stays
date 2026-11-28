"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/app/lib/supabase";

type Visit = {
  id: number;
  session_id: string;
  page_path: string;
  hotel_slug: string | null;
  device_type: string;
  created_at: string;
};

type DeviceType = "mobile" | "desktop";

type VisitBreakdown = {
  key: string;
  views: number;
  visitors: number;
};

type DeviceStatistics = {
  todayViews: number;
  todayVisitors: number;
  sevenDayViews: number;
  sevenDayVisitors: number;
  thirtyDayViews: number;
  thirtyDayVisitors: number;
  daily: {
    date: Date;
    views: number;
    visitors: number;
  }[];
};

const DEVICE_CONFIG: Record<
  DeviceType,
  { title: string; subtitle: string; color: string; barColor: string; icon: string }
> = {
  mobile: {
    title: "Mobile",
    subtitle: "Điện thoại",
    color: "text-sky-700",
    barColor: "bg-sky-500",
    icon: "📱",
  },
  desktop: {
    title: "Website",
    subtitle: "Máy tính / Desktop",
    color: "text-indigo-700",
    barColor: "bg-indigo-500",
    icon: "💻",
  },
};

export default function VisitorStatisticsPage() {
  const [visits, setVisits] = useState<Visit[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const loadVisits = async () => {
      setLoading(true);

      const { data, error } = await supabase
        .from("website_visits")
        .select(
          "id, session_id, page_path, hotel_slug, device_type, created_at"
        )
        .order("created_at", { ascending: false })
        .limit(10000);

      if (!mounted) return;

      if (error) {
        console.error("Lỗi tải thống kê truy cập:", error);
        setVisits([]);
        setLoading(false);
        return;
      }

      setVisits((data ?? []) as Visit[]);
      setLoading(false);
    };

    loadVisits();

    return () => {
      mounted = false;
    };
  }, []);

  const statistics = useMemo(() => {
    const now = new Date();

    const startToday = new Date(now);
    startToday.setHours(0, 0, 0, 0);

    const start7Days = new Date(now);
    start7Days.setDate(start7Days.getDate() - 6);
    start7Days.setHours(0, 0, 0, 0);

    const start30Days = new Date(now);
    start30Days.setDate(start30Days.getDate() - 29);
    start30Days.setHours(0, 0, 0, 0);

    const todayVisits = visits.filter(
      (visit) => new Date(visit.created_at) >= startToday
    );

    const getTodayBreakdown = (
      source: Visit[],
      getKey: (visit: Visit) => string | null
    ): VisitBreakdown[] => {
      const grouped = new Map<string, { views: number; sessions: Set<string> }>();

      for (const visit of source) {
        const key = getKey(visit);
        if (!key) continue;

        const current = grouped.get(key) ?? {
          views: 0,
          sessions: new Set<string>(),
        };

        current.views += 1;
        if (visit.session_id) current.sessions.add(visit.session_id);
        grouped.set(key, current);
      }

      return Array.from(grouped.entries())
        .map(([key, value]) => ({
          key,
          views: value.views,
          visitors: value.sessions.size,
        }))
        .sort((a, b) => b.views - a.views)
        .slice(0, 10);
    };

    const sevenDayVisits = visits.filter(
      (visit) => new Date(visit.created_at) >= start7Days
    );

    const thirtyDayVisits = visits.filter(
      (visit) => new Date(visit.created_at) >= start30Days
    );

    const getDeviceStatistics = (device: DeviceType): DeviceStatistics => {
      const deviceToday = todayVisits.filter(
        (visit) => visit.device_type?.toLowerCase() === device
      );
      const deviceSevenDays = sevenDayVisits.filter(
        (visit) => visit.device_type?.toLowerCase() === device
      );
      const deviceThirtyDays = thirtyDayVisits.filter(
        (visit) => visit.device_type?.toLowerCase() === device
      );

      const daily = Array.from({ length: 7 }, (_, index) => {
        const date = new Date(start7Days);
        date.setDate(start7Days.getDate() + index);

        const nextDate = new Date(date);
        nextDate.setDate(date.getDate() + 1);

        const dayVisits = deviceSevenDays.filter((visit) => {
          const visitDate = new Date(visit.created_at);
          return visitDate >= date && visitDate < nextDate;
        });

        return {
          date,
          views: dayVisits.length,
          visitors: new Set(dayVisits.map((visit) => visit.session_id)).size,
        };
      });

      return {
        todayViews: deviceToday.length,
        todayVisitors: new Set(
          deviceToday.map((visit) => visit.session_id)
        ).size,
        sevenDayViews: deviceSevenDays.length,
        sevenDayVisitors: new Set(
          deviceSevenDays.map((visit) => visit.session_id)
        ).size,
        thirtyDayViews: deviceThirtyDays.length,
        thirtyDayVisitors: new Set(
          deviceThirtyDays.map((visit) => visit.session_id)
        ).size,
        daily,
      };
    };

    const pageCounts = new Map<string, number>();

    for (const visit of thirtyDayVisits) {
      pageCounts.set(
        visit.page_path,
        (pageCounts.get(visit.page_path) ?? 0) + 1
      );
    }

    const popularPages = Array.from(pageCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    const hotelCounts = new Map<string, number>();

    for (const visit of thirtyDayVisits) {
      if (!visit.hotel_slug) continue;

      hotelCounts.set(
        visit.hotel_slug,
        (hotelCounts.get(visit.hotel_slug) ?? 0) + 1
      );
    }

    const popularHotels = Array.from(hotelCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    return {
      mobile: getDeviceStatistics("mobile"),
      desktop: getDeviceStatistics("desktop"),
      todayPages: getTodayBreakdown(todayVisits, (visit) => visit.page_path),
      todayHotels: getTodayBreakdown(todayVisits, (visit) => visit.hotel_slug),
      popularPages,
      popularHotels,
    };
  }, [visits]);

  const formatDate = (date: Date) =>
    new Intl.DateTimeFormat("vi-VN", {
      day: "2-digit",
      month: "2-digit",
    }).format(date);

  const formatPage = (path: string) => {
    if (path === "/") return "Trang chủ";
    return path;
  };

  const formatHotel = (slug: string) => {
    const hotelNames: Record<string, string> = {
      "anh-kim-hotel": "Anh Kim Hotel",
      "ae-guesthouse": "A&E Guesthouse",
      "huyen-house": "Huyen House",
      huyenhomestay: "Huyen Homestay",
    };

    return hotelNames[slug] ?? slug;
  };

  return (
    <div className="mx-auto w-full max-w-7xl">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Thống kê truy cập
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Theo dõi lượt xem và khách truy cập theo từng thiết bị.
        </p>
      </div>

      {/* Hôm nay là khu vực thống kê chính */}
      <section className="grid gap-4 lg:grid-cols-2">
        {(["mobile", "desktop"] as DeviceType[]).map((device) => {
          const config = DEVICE_CONFIG[device];
          const stats = statistics[device];

          return (
            <div
              key={device}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <div>
                  <h2 className={`text-lg font-bold ${config.color}`}>
                    {config.icon} {config.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {config.subtitle}
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                  Hôm nay
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 p-5">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm font-medium text-slate-500">
                    Lượt xem hôm nay
                  </p>
                  <p className={`mt-2 text-4xl font-bold tracking-tight ${config.color}`}>
                    {loading ? "—" : stats.todayViews.toLocaleString("vi-VN")}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm font-medium text-slate-500">
                    Khách hôm nay
                  </p>
                  <p className="mt-2 text-4xl font-bold tracking-tight text-slate-900">
                    {loading ? "—" : stats.todayVisitors.toLocaleString("vi-VN")}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 px-5 pb-5">
                <div className="border-t border-slate-100 pt-3">
                  <p className="text-xs text-slate-500">7 ngày gần nhất</p>
                  <p className="mt-1 text-base font-semibold text-slate-800">
                    {loading ? "—" : stats.sevenDayViews.toLocaleString("vi-VN")}
                    <span className="ml-1 text-xs font-normal text-slate-500">
                      lượt xem
                    </span>
                  </p>
                  <p className="text-xs text-slate-500">
                    {loading ? "—" : stats.sevenDayVisitors.toLocaleString("vi-VN")} khách
                  </p>
                </div>
                <div className="border-t border-slate-100 pt-3">
                  <p className="text-xs text-slate-500">30 ngày gần nhất</p>
                  <p className="mt-1 text-base font-semibold text-slate-800">
                    {loading ? "—" : stats.thirtyDayViews.toLocaleString("vi-VN")}
                    <span className="ml-1 text-xs font-normal text-slate-500">
                      lượt xem
                    </span>
                  </p>
                  <p className="text-xs text-slate-500">
                    {loading ? "—" : stats.thirtyDayVisitors.toLocaleString("vi-VN")} khách
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Biểu đồ riêng cho từng thiết bị */}
      <section className="mt-6 grid gap-4 lg:grid-cols-2">
        {(["mobile", "desktop"] as DeviceType[]).map((device) => {
          const config = DEVICE_CONFIG[device];
          const stats = statistics[device];
          const maxDailyViews = Math.max(
            ...stats.daily.map((item) => item.views),
            1
          );

          return (
            <div
              key={`${device}-chart`}
              className="rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="mb-1 flex items-center justify-between gap-2">
                <h2 className="font-semibold text-slate-900">
                  {config.title} · 7 ngày
                </h2>
                <span className="text-xs text-slate-500">Lượt xem / khách</span>
              </div>
              <p className="text-xs text-slate-500">
                Số lượt xem và khách truy cập theo từng ngày.
              </p>

              <div className="mt-7 flex h-52 items-end gap-2 sm:gap-3">
                {stats.daily.map((item) => {
                  const height =
                    item.views === 0
                      ? 4
                      : Math.max(
                          12,
                          Math.round((item.views / maxDailyViews) * 150)
                        );

                  return (
                    <div
                      key={item.date.toISOString()}
                      className="flex min-w-0 flex-1 flex-col items-center justify-end"
                    >
                      <div className="mb-2 text-xs font-medium text-slate-600">
                        {loading ? "—" : item.views}
                      </div>
                      <div
                        className={`w-full max-w-12 rounded-t-lg ${config.barColor}`}
                        style={{ height: `${height}px` }}
                      />
                      <div className="mt-2 text-[10px] text-slate-400 sm:text-xs">
                        {formatDate(item.date)}
                      </div>
                      <div className="mt-1 text-[10px] text-slate-400">
                        {loading ? "—" : item.visitors} khách
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>

      {/* Chi tiết trang và khách sạn được truy cập trong hôm nay */}
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-6 py-5">
            <h2 className="font-semibold text-slate-900">
              Trang được truy cập hôm nay
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Tối đa 10 trang, sắp xếp theo lượt xem.
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            {statistics.todayPages.length === 0 ? (
              <div className="px-6 py-8 text-center text-sm text-slate-400">
                {loading ? "Đang tải dữ liệu..." : "Hôm nay chưa có lượt truy cập."}
              </div>
            ) : (
              statistics.todayPages.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-4 px-6 py-4"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-slate-700">
                      {formatPage(item.key)}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      {item.visitors.toLocaleString("vi-VN")} khách
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-sm font-semibold text-slate-900">
                      {item.views.toLocaleString("vi-VN")}
                    </div>
                    <div className="text-xs text-slate-500">lượt xem</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-6 py-5">
            <h2 className="font-semibold text-slate-900">
              Khách sạn được truy cập hôm nay
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Tối đa 10 khách sạn, sắp xếp theo lượt xem.
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            {statistics.todayHotels.length === 0 ? (
              <div className="px-6 py-8 text-center text-sm text-slate-400">
                {loading ? "Đang tải dữ liệu..." : "Hôm nay chưa có lượt truy cập khách sạn."}
              </div>
            ) : (
              statistics.todayHotels.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-4 px-6 py-4"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-slate-700">
                      {formatHotel(item.key)}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      {item.visitors.toLocaleString("vi-VN")} khách
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-sm font-semibold text-slate-900">
                      {item.views.toLocaleString("vi-VN")}
                    </div>
                    <div className="text-xs text-slate-500">lượt xem</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Các thống kê 30 ngày hiện có được giữ nguyên */}
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-6 py-5">
            <h2 className="font-semibold text-slate-900">
              Trang được xem nhiều
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Trong 30 ngày gần nhất.
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            {statistics.popularPages.length === 0 ? (
              <div className="px-6 py-8 text-center text-sm text-slate-400">
                {loading ? "Đang tải dữ liệu..." : "Chưa có dữ liệu."}
              </div>
            ) : (
              statistics.popularPages.map(([path, count]) => (
                <div
                  key={path}
                  className="flex items-center justify-between gap-4 px-6 py-4"
                >
                  <div className="min-w-0 truncate text-sm text-slate-700">
                    {formatPage(path)}
                  </div>
                  <div className="shrink-0 text-sm font-semibold text-slate-900">
                    {count.toLocaleString("vi-VN")}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-6 py-5">
            <h2 className="font-semibold text-slate-900">
              Khách sạn được xem nhiều
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Trong 30 ngày gần nhất.
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            {statistics.popularHotels.length === 0 ? (
              <div className="px-6 py-8 text-center text-sm text-slate-400">
                {loading ? "Đang tải dữ liệu..." : "Chưa có dữ liệu."}
              </div>
            ) : (
              statistics.popularHotels.map(([slug, count]) => (
                <div
                  key={slug}
                  className="flex items-center justify-between gap-4 px-6 py-4"
                >
                  <div className="min-w-0 truncate text-sm text-slate-700">
                    {formatHotel(slug)}
                  </div>
                  <div className="shrink-0 text-sm font-semibold text-slate-900">
                    {count.toLocaleString("vi-VN")}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
