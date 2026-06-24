import { NextRequest, NextResponse } from "next/server";

const APIFY_TOKEN = process.env.APIFY_TOKEN;
const ACTOR_ID = "zen-studio~douyin-transcripts-scraper";

export async function POST(req: NextRequest) {
  if (!APIFY_TOKEN) {
    return NextResponse.json({ error: "서버 설정 오류: API 토큰 없음" }, { status: 500 });
  }

  const { url, target_lang } = await req.json();

  if (!url) {
    return NextResponse.json({ error: "URL이 필요합니다" }, { status: 400 });
  }

  const runInput = {
    videoUrls: [url],
    targetLanguage: target_lang || "ko",
    outputSrt: true,
    shouldDownloadVideos: true,
    shouldDownloadCovers: true,
  };

  const apifyRes = await fetch(
    `https://api.apify.com/v2/acts/${ACTOR_ID}/runs?token=${APIFY_TOKEN}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(runInput),
    }
  );

  if (!apifyRes.ok) {
    const text = await apifyRes.text();
    console.error("Apify run 시작 실패:", text);
    return NextResponse.json({ error: "Apify 요청 실패" }, { status: 502 });
  }

  const apifyData = await apifyRes.json();
  const runId = apifyData.data?.id;

  if (!runId) {
    return NextResponse.json({ error: "run ID를 받지 못했습니다" }, { status: 502 });
  }

  return NextResponse.json({ runId });
}
