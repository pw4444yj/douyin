import { NextRequest, NextResponse } from "next/server";

const APIFY_TOKEN = process.env.APIFY_TOKEN;

export async function GET(
  _req: NextRequest,
  { params }: { params: { runId: string } }
) {
  if (!APIFY_TOKEN) {
    return NextResponse.json({ error: "서버 설정 오류" }, { status: 500 });
  }

  const { runId } = params;

  // run 상태 확인
  const runRes = await fetch(
    `https://api.apify.com/v2/actor-runs/${runId}?token=${APIFY_TOKEN}`
  );

  if (!runRes.ok) {
    return NextResponse.json({ error: "run 조회 실패" }, { status: 502 });
  }

  const runData = await runRes.json();
  const runStatus: string = runData.data?.status ?? "UNKNOWN";

  if (runStatus !== "SUCCEEDED") {
    return NextResponse.json({ status: runStatus });
  }

  // 완료된 경우 데이터셋에서 결과 추출
  const datasetId: string = runData.data?.defaultDatasetId;
  const itemsRes = await fetch(
    `https://api.apify.com/v2/datasets/${datasetId}/items?token=${APIFY_TOKEN}`
  );

  if (!itemsRes.ok) {
    return NextResponse.json({ status: "SUCCEEDED", result: {} });
  }

  const items: Record<string, unknown>[] = await itemsRes.json();
  const row = items[0] ?? {};

  const result = {
    videoUrl: row.mp4Url as string | undefined,
    srtUrl: row.srtUrl as string | undefined,
    coverImageUrl: row.coverImageUrl as string | undefined,
    transcript: row.transcript as string | undefined,
    duration: row.duration as number | undefined,
    errMsg: row.errMsg as string | undefined,
  };

  return NextResponse.json({ status: "SUCCEEDED", result });
}
