"use client";

import { useState, useCallback } from "react";

const LANGUAGES = [
  { code: "ko", label: "🇰🇷 한국어" },
  { code: "en", label: "🇺🇸 English" },
  { code: "ja", label: "🇯🇵 日本語" },
  { code: "vi", label: "🇻🇳 Tiếng Việt" },
  { code: "zh", label: "🇨🇳 中文 (원문)" },
  { code: "es", label: "🇪🇸 Español" },
  { code: "fr", label: "🇫🇷 Français" },
  { code: "th", label: "🇹🇭 ภาษาไทย" },
  { code: "id", label: "🇮🇩 Bahasa Indonesia" },
  { code: "de", label: "🇩🇪 Deutsch" },
];

type Status = "idle" | "queued" | "processing" | "completed" | "failed";

interface Result {
  videoUrl?: string;
  srtUrl?: string;
  coverImageUrl?: string;
  transcript?: string;
  duration?: number;
  errMsg?: string;
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [lang, setLang] = useState("ko");
  const [status, setStatus] = useState<Status>("idle");
  const [runId, setRunId] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pollStatus = useCallback(async (id: string) => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/status/${id}`);
        const data = await res.json();

        if (data.status === "SUCCEEDED") {
          clearInterval(interval);
          setStatus("completed");
          setResult(data.result);
        } else if (data.status === "FAILED" || data.status === "ABORTED") {
          clearInterval(interval);
          setStatus("failed");
          setError(data.result?.errMsg || "처리 중 오류가 발생했습니다.");
        } else {
          setStatus("processing");
        }
      } catch {
        clearInterval(interval);
        setStatus("failed");
        setError("상태 확인 중 오류가 발생했습니다.");
      }
    }, 4000);

    // 10분 후 자동 종료
    setTimeout(() => {
      clearInterval(interval);
      if (status !== "completed") {
        setStatus("failed");
        setError("처리 시간이 초과되었습니다. 다시 시도해 주세요.");
      }
    }, 600_000);
  }, [status]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    setStatus("queued");
    setResult(null);
    setError(null);
    setRunId(null);

    try {
      const res = await fetch("/api/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim(), target_lang: lang }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "요청 실패");

      setRunId(data.runId);
      setStatus("processing");
      pollStatus(data.runId);
    } catch (err: unknown) {
      setStatus("failed");
      setError(err instanceof Error ? err.message : "알 수 없는 오류");
    }
  };

  const handleReset = () => {
    setStatus("idle");
    setResult(null);
    setError(null);
    setRunId(null);
    setUrl("");
  };

  const isLoading = status === "queued" || status === "processing";
  const selectedLang = LANGUAGES.find((l) => l.code === lang);

  return (
    <main className="min-h-screen flex flex-col items-center justify-start px-4 py-16">
      {/* 헤더 */}
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-3 bg-gradient-to-r from-pink-400 to-rose-500 bg-clip-text text-transparent">
          抖音 자막 다운로더
        </h1>
        <p className="text-gray-400 text-lg">
          도우인 영상 URL을 붙여넣고, 원하는 언어 자막과 함께 다운로드하세요
        </p>
      </div>

      {/* 메인 카드 */}
      <div className="w-full max-w-2xl bg-gray-900 rounded-2xl p-8 shadow-2xl border border-gray-800">
        {status === "idle" || isLoading ? (
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* URL 입력 */}
            <div>
              <label className="block text-sm text-gray-400 mb-2">
                도우인 영상 URL
              </label>
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://www.douyin.com/video/... 또는 공유 링크 전체 붙여넣기"
                disabled={isLoading}
                className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-pink-500 focus:ring-1 focus:ring-pink-500 transition disabled:opacity-50"
              />
            </div>

            {/* 언어 선택 */}
            <div>
              <label className="block text-sm text-gray-400 mb-2">
                자막 언어 선택
              </label>
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                disabled={isLoading}
                className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-pink-500 focus:ring-1 focus:ring-pink-500 transition disabled:opacity-50 appearance-none cursor-pointer"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            {/* 버튼 */}
            <button
              type="submit"
              disabled={isLoading || !url.trim()}
              className="w-full bg-gradient-to-r from-pink-500 to-rose-600 hover:from-pink-600 hover:to-rose-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition-all duration-200 text-lg"
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-3">
                  <LoadingSpinner />
                  {status === "queued" ? "요청 전송 중..." : "처리 중..."}
                </span>
              ) : (
                "자막 생성 및 다운로드"
              )}
            </button>
          </form>
        ) : null}

        {/* 처리 중 상태 표시 */}
        {isLoading && (
          <div className="mt-6 p-4 bg-gray-800 rounded-xl border border-gray-700">
            <div className="flex items-center gap-3 text-sm text-gray-400">
              <LoadingSpinner size="sm" />
              <span>
                {status === "queued"
                  ? "작업 큐에 추가하는 중..."
                  : `영상 추출 + 음성인식 + ${selectedLang?.label} 자막 번역 중...`}
              </span>
            </div>
            <p className="text-xs text-gray-600 mt-2 ml-7">
              영상 길이에 따라 30초~2분 정도 소요됩니다
            </p>
          </div>
        )}

        {/* 결과 */}
        {status === "completed" && result && (
          <ResultCard result={result} lang={selectedLang?.label ?? lang} onReset={handleReset} />
        )}

        {/* 에러 */}
        {status === "failed" && (
          <div className="space-y-4">
            <div className="p-4 bg-red-950 border border-red-800 rounded-xl text-red-300 text-sm">
              <p className="font-semibold mb-1">처리 실패</p>
              <p>{error}</p>
            </div>
            <button
              onClick={handleReset}
              className="w-full bg-gray-800 hover:bg-gray-700 text-white py-3 rounded-xl transition"
            >
              다시 시도
            </button>
          </div>
        )}
      </div>

      {/* 안내 */}
      <div className="mt-8 text-center text-xs text-gray-600 max-w-lg space-y-1">
        <p>• 도우인 공개 영상만 처리 가능합니다 (비공개·로그인 필요 영상 불가)</p>
        <p>• 개인 비상업적 이용 목적으로만 사용해 주세요</p>
        <p>• 생성된 파일은 24시간 후 자동 삭제됩니다</p>
      </div>
    </main>
  );
}

function ResultCard({
  result,
  lang,
  onReset,
}: {
  result: Result;
  lang: string;
  onReset: () => void;
}) {
  return (
    <div className="space-y-5">
      {/* 성공 배너 */}
      <div className="flex items-center gap-2 text-green-400">
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
        <span className="font-semibold">처리 완료 — {lang} 자막</span>
      </div>

      {/* 커버 이미지 */}
      {result.coverImageUrl && (
        <img
          src={result.coverImageUrl}
          alt="영상 썸네일"
          className="w-full rounded-xl object-cover max-h-48"
        />
      )}

      {/* 다운로드 버튼들 */}
      <div className="space-y-3">
        {result.videoUrl && (
          <a
            href={result.videoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between w-full bg-pink-600 hover:bg-pink-700 text-white px-5 py-4 rounded-xl transition font-semibold"
          >
            <span className="flex items-center gap-2">
              <VideoIcon />
              영상 다운로드 (워터마크 없음)
            </span>
            <DownloadIcon />
          </a>
        )}

        {result.srtUrl && (
          <a
            href={result.srtUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between w-full bg-gray-700 hover:bg-gray-600 text-white px-5 py-4 rounded-xl transition font-semibold"
          >
            <span className="flex items-center gap-2">
              <SubtitleIcon />
              자막 파일 다운로드 (.srt)
            </span>
            <DownloadIcon />
          </a>
        )}
      </div>

      {/* 트랜스크립트 미리보기 */}
      {result.transcript && (
        <div>
          <p className="text-xs text-gray-500 mb-2">트랜스크립트 미리보기</p>
          <div className="bg-gray-800 rounded-xl p-4 text-sm text-gray-300 max-h-36 overflow-y-auto leading-relaxed">
            {result.transcript}
          </div>
        </div>
      )}

      <button
        onClick={onReset}
        className="w-full bg-gray-800 hover:bg-gray-700 text-gray-300 py-3 rounded-xl transition text-sm"
      >
        다른 영상 처리하기
      </button>
    </div>
  );
}

function LoadingSpinner({ size = "md" }: { size?: "sm" | "md" }) {
  const cls = size === "sm" ? "w-4 h-4" : "w-5 h-5";
  return (
    <svg className={`${cls} animate-spin`} fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
    </svg>
  );
}

function VideoIcon() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.069A1 1 0 0121 8.82v6.36a1 1 0 01-1.447.894L15 14M3 8a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z" />
    </svg>
  );
}

function SubtitleIcon() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h6m-6 4h10M5 4h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
    </svg>
  );
}
