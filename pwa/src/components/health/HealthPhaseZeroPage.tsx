import type { HealthUrlContext } from "../../hooks/useUrlAction";

export function HealthPhaseZeroPage({
  context,
}: {
  context: HealthUrlContext;
}) {
  return (
    <section className="mx-auto w-full max-w-xl space-y-4 px-4 py-6">
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
        <h2 className="text-lg font-semibold text-amber-950">
          不舒服 · {context.view === "detail" ? "Detail" : "Overview"}
        </h2>
        <p className="mt-1 text-sm text-amber-900">
          Health UI 正在 Phase 0 驗證，資料只儲存在這台裝置。
        </p>
      </div>
      <dl className="rounded-lg border border-gray-200 bg-white p-4 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-gray-500">目前路由</dt>
          <dd className="font-medium">{context.view}</dd>
        </div>
        {context.episodeId && (
          <div className="mt-2 flex justify-between gap-4">
            <dt className="text-gray-500">Episode</dt>
            <dd className="break-all font-mono text-xs">{context.episodeId}</dd>
          </div>
        )}
        {context.projectId && (
          <div className="mt-2 flex justify-between gap-4">
            <dt className="text-gray-500">Project</dt>
            <dd className="break-all font-mono text-xs">{context.projectId}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}
