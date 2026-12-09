import { cache } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import InvitationView from "@/components/InvitationView";
import { getInvitation, isExpired } from "@/lib/store";
import { labelsOf } from "@/lib/categories";

/**
 * 초대장 한 장 읽기 — 같은 요청 안에서는 한 번만 다녀온다.
 *
 * 카톡 미리보기(generateMetadata)와 화면 그리기가 각각 같은 초대장을 찾아,
 * 한 번 열 때 DB 를 두 번 다녀오고 있었다. cache 로 묶으면 요청 하나당 한
 * 번만 가고, 요청이 끝나면 비워지므로 다음 사람에게 남은 값이 보이지 않는다.
 */
const loadInvitation = cache(getInvitation);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const inv = await loadInvitation(slug);
  if (!inv) return { title: "초대장을 찾을 수 없습니다" };
  if (isExpired(inv)) return { title: "게시 기간이 종료된 초대장입니다" };
  const { groomName, brideName, weddingDate, venueName } = inv.data;
  const labels = labelsOf(inv.data);
  const title = labels.showPerson2
    ? `${groomName} ♥ ${brideName} 결혼합니다`
    : `${groomName}님의 ${labels.countdownLabel}에 초대합니다`;
  // 카톡 미리보기 카드에 예식일·장소까지 보이도록
  const when = [weddingDate, venueName].filter(Boolean).join(" · ");
  const description =
    when ||
    (labels.showPerson2
      ? `${groomName}님과 ${brideName}님의 결혼식에 초대합니다.`
      : `${groomName}님의 ${labels.countdownLabel}에 초대합니다.`);
  return {
    title,
    description,
    // 남의 초대장이 검색에 뜨면 안 된다. 링크를 받은 사람만 보는 것이 맞다.
    // (막는 것은 검색 등재뿐이라, 카톡 미리보기 수집기는 그대로 읽어 간다)
    robots: { index: false, follow: false },
    openGraph: {
      title,
      description,
      // 대표 사진이 없으면 서비스 공유 카드로 대신한다 (빈 미리보기 방지)
      images: [inv.data.mainPhotoUrl || "/og-v2.png"],
    },
  };
}

export default async function InvitationPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const inv = await loadInvitation(slug);
  if (!inv) notFound();

  // 행사가 끝난 초대장은 배포 중단
  if (isExpired(inv)) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-cream p-6">
        <div className="w-full max-w-sm rounded-3xl border border-gold-100 bg-white p-10 text-center shadow-sm">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-gold-50 text-2xl">
            💐
          </div>
          <h1 className="text-lg font-semibold text-gray-800">
            게시 기간이 종료됐어요
          </h1>
          <p className="mt-3 text-sm leading-6 text-gray-500">
            이 초대장은 행사가 끝나
            <br />더 이상 공개되지 않습니다.
            <br />
            찾아주셔서 감사합니다.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-100">
      <InvitationView template={inv.template} data={inv.data} />
    </main>
  );
}
