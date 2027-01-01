"use client";

/**
 * The screen for an unexpected or temporary failure while a page is built (an outage, a timeout). It says nothing about
 * the cause and offers the one thing that helps. Kept free of data: the error is never shown. A full
 * reload, because the failure happened on the server.
 */
export default function ErrorPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-4 p-6">
      <h1 className="text-xl font-semibold">잠시 연결이 원활하지 않아요</h1>
      <p role="alert">조금 뒤에 다시 시도해 주세요. 저장된 내용은 그대로 있어요.</p>
      <button type="button" onClick={() => window.location.reload()} className="inline-flex min-h-12 items-center rounded border-2 border-slate-900 px-5 font-semibold">
        다시 시도
      </button>
    </main>
  );
}
