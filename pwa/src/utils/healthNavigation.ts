import { db } from "../db/schema";
import type { HealthUrlContext } from "../hooks/useUrlAction";

export async function resolveHealthUrlContext(
  params: URLSearchParams,
): Promise<HealthUrlContext> {
  const requestedEpisodeId = params.get("episodeId")?.trim();
  const requestedProjectId = params.get("projectId")?.trim();
  let episodeId: string | undefined;
  let projectId: string | undefined;

  if (requestedEpisodeId) {
    const episode = await db.episodes.get(requestedEpisodeId);
    if (episode?.kind === "health") episodeId = episode.id;
  }
  if (requestedProjectId) {
    const project = await db.projects.get(requestedProjectId);
    if (project) projectId = project.id;
  }
  const view = params.get("view") === "detail" && episodeId !== undefined
    ? "detail"
    : "overview";
  return {
    view,
    ...(view === "detail" && episodeId ? { episodeId } : {}),
    ...(projectId ? { projectId } : {}),
  };
}
