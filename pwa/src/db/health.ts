import { db } from "./schema.js";
import type {
  EpisodeStatusTransition,
  HealthEpisode,
  HealthObservation,
  HealthTrend,
} from "./schema.js";
import { mergeHealthUrls, validateHealthUrls } from "../utils/healthLinks.js";

export interface CreateHealthEpisodeInput {
  id: string;
  observationId: string;
  name: string;
  occurredAt: number;
  createdAt?: number;
  score?: number;
  note?: string;
  projectIds?: string[];
  urls?: string[];
  observationUrls?: string[];
}

export interface AddHealthObservationInput {
  id: string;
  episodeId: string;
  occurredAt: number;
  createdAt?: number;
  score?: number;
  trend?: HealthTrend;
  statusTransition?: EpisodeStatusTransition;
  note?: string;
  projectIds?: string[];
  urls?: string[];
  additionalEpisodeUrls?: string[];
}

export interface UpdateHealthObservationInput {
  occurredAt: number;
  score?: number;
  note?: string;
  trend?: HealthTrend;
  projectIds?: string[];
  urls?: string[];
}

export interface HealthEpisodeSummary {
  episode: HealthEpisode;
  latestObservation?: HealthObservation;
  observationCount: number;
}

export function compareHealthObservations(
  left: HealthObservation,
  right: HealthObservation,
): number {
  return (
    left.occurredAt - right.occurredAt ||
    left.createdAt - right.createdAt ||
    left.id.localeCompare(right.id)
  );
}

function assertTimestamp(value: number, field: string): void {
  if (!Number.isFinite(value)) {
    throw new Error(`${field} must be a finite timestamp`);
  }
}

function assertScore(score: number | undefined): void {
  if (
    score !== undefined &&
    (!Number.isInteger(score) || score < 0 || score > 10)
  ) {
    throw new Error("score must be an integer from 0 to 10");
  }
}

export async function createHealthEpisode(
  input: CreateHealthEpisodeInput,
): Promise<{ episode: HealthEpisode; observation: HealthObservation }> {
  const createdAt = input.createdAt ?? Date.now();
  assertTimestamp(input.occurredAt, "occurredAt");
  assertTimestamp(createdAt, "createdAt");
  assertScore(input.score);

  const name = input.name.trim();
  if (!name) throw new Error("name is required");

  const episode: HealthEpisode = {
    id: input.id,
    name,
    kind: "health",
    status: "active",
    startedAt: input.occurredAt,
    createdAt,
    updatedAt: createdAt,
    projectIds: input.projectIds,
    urls: validateHealthUrls(input.urls),
  };
  const observation: HealthObservation = {
    id: input.observationId,
    targetType: "episode",
    targetId: episode.id,
    kind: "health",
    occurredAt: input.occurredAt,
    createdAt,
    updatedAt: createdAt,
    score: input.score,
    note: input.note,
    projectIds: input.projectIds,
    urls: validateHealthUrls(input.observationUrls),
  };

  await db.transaction(
    "rw",
    [db.episodes, db.observations],
    async () => {
      await db.episodes.add(episode);
      await db.observations.add(observation);
    },
  );

  return { episode, observation };
}

export async function addHealthObservation(
  input: AddHealthObservationInput,
): Promise<HealthObservation> {
  const createdAt = input.createdAt ?? Date.now();
  assertTimestamp(input.occurredAt, "occurredAt");
  assertTimestamp(createdAt, "createdAt");
  assertScore(input.score);

  if (
    input.statusTransition === "resolved" &&
    input.trend !== undefined &&
    input.trend !== "resolved"
  ) {
    throw new Error("resolved transitions require the resolved trend");
  }

  const observation: HealthObservation = {
    id: input.id,
    targetType: "episode",
    targetId: input.episodeId,
    kind: "health",
    occurredAt: input.occurredAt,
    createdAt,
    updatedAt: createdAt,
    score: input.score,
    trend: input.trend,
    statusTransition: input.statusTransition,
    note: input.note,
    projectIds: input.projectIds,
    urls: validateHealthUrls(input.urls),
  };

  await db.transaction(
    "rw",
    [db.episodes, db.observations],
    async () => {
      const episode = await db.episodes.get(input.episodeId);
      if (!episode) throw new Error("episode not found");
      const mergedEpisodeUrls = mergeHealthUrls(episode.urls, input.additionalEpisodeUrls);

      if (input.occurredAt < episode.startedAt) {
        throw new Error("observation cannot occur before the episode started");
      }

      if (
        episode.status === "resolved" &&
        episode.endedAt !== undefined &&
        input.occurredAt > episode.endedAt &&
        input.statusTransition !== "reopened"
      ) {
        throw new Error(
          "observation occurred after episode ended; correct the time or reopen the episode",
        );
      }

      if (input.statusTransition === "resolved") {
        if (episode.status !== "active") {
          throw new Error("only an active episode can be resolved");
        }
        const observations = await db.observations
          .where("targetId")
          .equals(episode.id)
          .toArray();
        if (
          observations.some(
            (existing) => existing.occurredAt > input.occurredAt,
          )
        ) {
          throw new Error(
            "episode cannot end before an existing observation occurred",
          );
        }
        await db.episodes.update(episode.id, {
          status: "resolved",
          endedAt: input.occurredAt,
          updatedAt: createdAt,
        });
      } else if (input.statusTransition === "reopened") {
        if (episode.status !== "resolved") {
          throw new Error("only a resolved episode can be reopened");
        }
        if (
          episode.endedAt !== undefined &&
          input.occurredAt < episode.endedAt
        ) {
          throw new Error("reopen time cannot precede the episode end time");
        }
        await db.episodes.update(episode.id, {
          status: "active",
          endedAt: undefined,
          updatedAt: createdAt,
        });
      }

      if (input.additionalEpisodeUrls?.some((url) => url.trim())) {
        await db.episodes.update(episode.id, { urls: mergedEpisodeUrls, updatedAt: createdAt });
      }
      await db.observations.add(observation);
    },
  );

  return observation;
}

export async function getEpisodeObservations(
  episodeId: string,
): Promise<HealthObservation[]> {
  const observations = await db.observations
    .where("[targetType+targetId]")
    .equals(["episode", episodeId])
    .toArray();
  return observations.sort(compareHealthObservations);
}

export async function findActiveEpisodesByName(
  name: string,
): Promise<HealthEpisode[]> {
  const normalizedName = name.trim().toLocaleLowerCase();
  return db.episodes
    .where("status")
    .equals("active")
    .filter(
      (episode) =>
        episode.kind === "health" &&
        episode.name.trim().toLocaleLowerCase() === normalizedName,
    )
    .sortBy("startedAt");
}

export async function getHealthEpisodeSummaries(): Promise<
  HealthEpisodeSummary[]
> {
  const [episodes, observations] = await Promise.all([
    db.episodes.toArray(),
    db.observations.where("kind").equals("health").toArray(),
  ]);
  const observationsByEpisode = observations.reduce(
    (groups, observation) => {
      const group = groups.get(observation.targetId) ?? [];
      group.push(observation);
      groups.set(observation.targetId, group);
      return groups;
    },
    new Map<string, HealthObservation[]>(),
  );

  return episodes
    .filter((episode) => episode.kind === "health")
    .map((episode) => {
      const episodeObservations = (
        observationsByEpisode.get(episode.id) ?? []
      ).sort(compareHealthObservations);
      return {
        episode,
        latestObservation: episodeObservations.at(-1),
        observationCount: episodeObservations.length,
      };
    })
    .sort((left, right) => right.episode.startedAt - left.episode.startedAt);
}

export async function deleteHealthEpisode(episodeId: string): Promise<void> {
  await db.transaction(
    "rw",
    [db.episodes, db.observations],
    async () => {
      const episode = await db.episodes.get(episodeId);
      if (!episode || episode.kind !== "health") {
        throw new Error("episode not found");
      }

      await db.observations
        .where("[targetType+targetId]")
        .equals(["episode", episodeId])
        .delete();
      await db.episodes.delete(episodeId);
    },
  );
}

export async function deleteHealthObservation(
  observationId: string,
): Promise<void> {
  await db.transaction(
    "rw",
    [db.episodes, db.observations],
    async () => {
      const observation = await db.observations.get(observationId);
      if (
        !observation ||
        observation.kind !== "health" ||
        observation.targetType !== "episode"
      ) {
        throw new Error("observation not found");
      }
      if (observation.statusTransition) {
        throw new Error("status transition observations are read-only");
      }

      const episode = await db.episodes.get(observation.targetId);
      if (!episode || episode.kind !== "health") {
        throw new Error("episode not found");
      }

      await db.observations.delete(observationId);
      await db.episodes.update(episode.id, { updatedAt: Date.now() });
    },
  );
}

export async function updateHealthEpisodeName(
  episodeId: string,
  name: string,
): Promise<void> {
  const normalizedName = name.trim();
  if (!normalizedName) throw new Error("name is required");

  const updated = await db.episodes.update(episodeId, {
    name: normalizedName,
    updatedAt: Date.now(),
  });
  if (updated === 0) throw new Error("episode not found");
}

export async function updateHealthEpisodeProjects(
  episodeId: string,
  projectIds: string[],
): Promise<void> {
  const updated = await db.episodes.update(episodeId, {
    projectIds: projectIds.length > 0 ? projectIds : undefined,
    updatedAt: Date.now(),
  });
  if (updated === 0) throw new Error("episode not found");
}

export async function updateHealthEpisodeUrls(
  episodeId: string,
  urls: string[],
): Promise<void> {
  const updated = await db.episodes.update(episodeId, {
    urls: validateHealthUrls(urls),
    updatedAt: Date.now(),
  });
  if (updated === 0) throw new Error("episode not found");
}

export async function updateHealthObservationUrls(
  observationId: string,
  urls: string[],
): Promise<void> {
  const updated = await db.observations.update(observationId, {
    urls: validateHealthUrls(urls),
    updatedAt: Date.now(),
  });
  if (updated === 0) throw new Error("observation not found");
}

export async function updateHealthObservation(
  observationId: string,
  input: UpdateHealthObservationInput,
): Promise<void> {
  assertTimestamp(input.occurredAt, "occurredAt");
  assertScore(input.score);

  await db.transaction(
    "rw",
    [db.episodes, db.observations],
    async () => {
      const observation = await db.observations.get(observationId);
      if (!observation) throw new Error("observation not found");
      if (observation.statusTransition) {
        throw new Error("status transition observations are read-only");
      }

      const episode = await db.episodes.get(observation.targetId);
      if (!episode) throw new Error("episode not found");
      if (input.occurredAt < episode.startedAt) {
        throw new Error("observation cannot occur before the episode started");
      }
      if (
        episode.endedAt !== undefined &&
        input.occurredAt > episode.endedAt
      ) {
        throw new Error(
          "observation occurred after episode ended; correct the time or reopen the episode",
        );
      }

      await db.observations.update(observationId, {
        occurredAt: input.occurredAt,
        score: input.score,
        trend: input.trend,
        note: input.note,
        projectIds: input.projectIds,
        urls: input.urls === undefined ? observation.urls : validateHealthUrls(input.urls),
        updatedAt: Date.now(),
      });
    },
  );
}
