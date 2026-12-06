"use client";

import { useEffect, useState } from "react";
import type { TemplateTheme } from "@/lib/templates";
import { daysUntilInKorea } from "@/lib/types";

// 행사일 자정(한국시간)까지 남은 시간. 보는 사람이 어디에 있든 기준은 행사장 쪽이다.
function remain(iso: string) {
  const target = new Date(iso + "T00:00:00+09:00").getTime();
  if (isNaN(target)) return null;
  const diff = target - Date.now();
  if (diff <= 0) return null;
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff % 86400000) / 3600000),
    mins: Math.floor((diff % 3600000) / 60000),
    secs: Math.floor((diff % 60000) / 1000),
  };
}

/**
 * 시계와 "N일 남았습니다" 문구를 한 번에 만든다.
 *
 * 남은 날 수는 시계에서 가져오지 않고 뱃지와 같은 함수로 센다. 시계는 남은 시간을
 * 잘라 쓰고(32일 16시간 → 32일) 뱃지는 달력으로 세어(33일 뒤), 한 화면에 다른
 * 숫자가 나와 틀린 것처럼 보이기 때문이다.
 */
function snapshot(iso: string) {
  const left = remain(iso);
  if (!left) return null;
  return { ...left, dday: daysUntilInKorea(iso) ?? left.days };
}

/**
 * 실시간 D-day 카운트다운 — 일/시/분/초가 1초마다 갱신.
 * SSR 시점엔 시간 계산이 어긋날 수 있어 마운트 후에만 숫자를 렌더링.
 */
export default function Countdown({
  iso,
  t,
  groomName,
  brideName,
  showPerson2 = true,
  eventLabel = "결혼식",
}: {
  iso: string;
  t: TemplateTheme;
  groomName: string;
  brideName: string;
  showPerson2?: boolean;
  eventLabel?: string;
}) {
  const [time, setTime] = useState<ReturnType<typeof snapshot>>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // 서버가 그린 화면에는 남은 시간이 없다(그릴 때와 볼 때가 다르다).
    // 첫 값도 타이머와 같은 길로 넣어 화면이 뜬 뒤에 채운다.
    const first = setTimeout(() => {
      setMounted(true);
      setTime(snapshot(iso));
    }, 0);
    const id = setInterval(() => setTime(snapshot(iso)), 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [iso]);

  if (!mounted || !time) return null;

  const cells = [
    { label: "DAYS", value: time.days },
    { label: "HOURS", value: time.hours },
    { label: "MIN", value: time.mins },
    { label: "SEC", value: time.secs },
  ];

  return (
    <div className="inv-fade mt-8">
      <div className="mx-auto flex max-w-[calc(280px*var(--inv-fs))] items-start justify-center">
        {cells.map((c, i) => (
          <div key={c.label} className="flex items-start">
            {i > 0 && (
              <span
                className="font-cormorant px-1.5 pt-1 text-lg font-light"
                style={{ color: t.line }}
              >
                :
              </span>
            )}
            {/* 칸 너비도 글꼴 배율을 따라가야 DAYS·HOURS 라벨이 줄바꿈되지 않는다 */}
            <div className="w-[calc(2.75rem*var(--inv-fs))] text-center">
              <p
                key={`${c.label}-${c.value}`}
                className="inv-tick font-cormorant text-[calc(26px*var(--inv-fs))] font-light leading-none tabular-nums"
                style={{ color: t.ink }}
              >
                {String(c.value).padStart(2, "0")}
              </p>
              <p
                className="font-cormorant mt-1.5 text-[calc(8px*var(--inv-fs))] tracking-[0.25em]"
                style={{ color: t.sub }}
              >
                {c.label}
              </p>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-5 text-[calc(13px*var(--inv-fs))]" style={{ color: t.sub }}>
        {showPerson2 ? `${groomName} · ${brideName}` : groomName}님의 {eventLabel}까지{" "}
        <span className="font-medium" style={{ color: t.accent }}>
          {time.dday}일
        </span>{" "}
        남았습니다
      </p>
    </div>
  );
}
