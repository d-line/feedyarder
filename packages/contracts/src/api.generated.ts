/* eslint-disable */
// AUTO-GENERATED FILE. DO NOT EDIT.
// Source: openapi/feedyarder.openapi.yaml via `npm run generate:api -w @feedyarder/contracts`

import { z } from "zod";

type FeedDiscoveryResponse = {
  siteUrl: string;
  feeds: Array<DiscoveredFeed>;
};
type DiscoveredFeed = {
  feedUrl: string;
  title: string | null;
  type: string;
};
type ItemResponse = {
  id: string;
  feedId: string;
  feedTitle: string | null;
  title: string | null;
  url: string | null;
  author: string | null;
  summaryText: string | null;
  contentType?: ("text" | "html") | undefined;
  attachments?: Array<ItemAttachment> | undefined;
  contentHtml: string | null;
  publishedAt: string | null;
  media: ItemMediaResponse;
  isRead: boolean;
  isStarred: boolean;
  createdAt: string;
};
type ItemAttachment = {
  url: string;
  mimeType: string | null;
  length: number | null;
  title: string | null;
  kind: "image" | "video" | "audio" | "document" | "unknown";
};
type ItemMediaResponse = {
  kind: string | null;
  playerUrl: string | null;
  enclosureUrl: string | null;
  mimeType: string | null;
  durationSeconds: number | null;
  imageUrl: string | null;
};
type ItemListResponse = {
  items: Array<ItemResponse>;
  nextCursor: string | null;
};
type SimilarItemsResponse = {
  status: "ready" | "pending" | "unavailable";
  count: number;
  hasMore: boolean;
  items: Array<ItemResponse>;
};

const HealthResponse = z
  .object({ ok: z.boolean(), service: z.literal("api") })
  .strict();
const SetupStatusResponse = z.object({ setupCompleted: z.boolean() }).strict();
const SetupRequest = z
  .object({
    username: z.string().min(3).max(64),
    password: z.string().min(12).max(256),
  })
  .strict();
const UserResponse = z
  .object({
    id: z.string().uuid(),
    username: z.string(),
    createdAt: z.string().datetime({ offset: true }),
  })
  .strict();
const ErrorResponse = z
  .object({
    error: z
      .object({ code: z.string(), message: z.string() })
      .strict()
      .passthrough(),
  })
  .strict();
const SessionRequest = z
  .object({ username: z.string(), password: z.string() })
  .strict();
const FolderResponse = z
  .object({
    id: z.string().uuid(),
    title: z.string(),
    position: z.number().int(),
    createdAt: z.string().datetime({ offset: true }),
  })
  .strict();
const UpdateFolderRequest = z
  .object({
    title: z.string().min(1).max(128),
    position: z.number().int().gte(0),
  })
  .partial()
  .strict();
const CreateFolderRequest = z
  .object({
    title: z.string().min(1).max(128),
    position: z.number().int().gte(0).optional(),
  })
  .strict();
const FeedResponse = z
  .object({
    id: z.string().uuid(),
    folderId: z.union([z.string(), z.null()]),
    title: z.union([z.string(), z.null()]),
    siteUrl: z.union([z.string(), z.null()]),
    feedUrl: z.string().url(),
    faviconUrl: z.union([z.string(), z.null()]),
    hasAuth: z.boolean(),
    status: z.string(),
    isPaused: z.boolean(),
    fetchIntervalMinutes: z.number().int(),
    consecutiveErrorCount: z.number().int(),
    lastSuccessAt: z.union([z.string(), z.null()]),
    lastErrorAt: z.union([z.string(), z.null()]),
    lastErrorCategory: z.union([z.string(), z.null()]),
    lastErrorMessage: z.union([z.string(), z.null()]),
    itemCount: z.number().int().gte(0).optional(),
    readItemCount: z.number().int().gte(0).optional(),
    createdAt: z.string().datetime({ offset: true }),
  })
  .strict();
const CreateFeedRequest = z
  .object({
    feedUrl: z.string().url(),
    authUsername: z.string().min(1).max(256).optional(),
    authPassword: z.string().min(1).max(1024).optional(),
    title: z.union([z.string(), z.null()]).optional(),
    siteUrl: z.union([z.string(), z.null()]).optional(),
    folderId: z.union([z.string(), z.null()]).optional(),
  })
  .strict();
const DiscoverFeedsRequest = z.object({ url: z.string().url() }).strict();
const DiscoveredFeed: z.ZodType<DiscoveredFeed> = z
  .object({
    feedUrl: z.string().url(),
    title: z.union([z.string(), z.null()]),
    type: z.string(),
  })
  .strict();
const FeedDiscoveryResponse: z.ZodType<FeedDiscoveryResponse> = z
  .object({ siteUrl: z.string().url(), feeds: z.array(DiscoveredFeed) })
  .strict();
const UpdateFeedRequest = z
  .object({
    feedUrl: z.string().url(),
    authUsername: z.string().min(1).max(256),
    authPassword: z.string().min(1).max(1024),
    clearAuth: z.boolean(),
    title: z.union([z.string(), z.null()]),
    siteUrl: z.union([z.string(), z.null()]),
    folderId: z.union([z.string(), z.null()]),
    isPaused: z.boolean(),
  })
  .partial()
  .strict();
const FetchEventResponse = z
  .object({
    id: z.string().uuid(),
    feedId: z.string().uuid(),
    feedTitle: z.union([z.string(), z.null()]),
    feedUrl: z.string().url(),
    status: z.string(),
    errorCategory: z.union([z.string(), z.null()]),
    errorMessage: z.union([z.string(), z.null()]),
    httpStatus: z.union([z.number(), z.null()]),
    missingPublishedAtCount: z.number().int(),
    fetchedAt: z.string().datetime({ offset: true }),
    durationMs: z.union([z.number(), z.null()]),
  })
  .strict();
const ImportOpmlRequest = z.object({ opml: z.string() }).strict();
const ImportOpmlResponse = z
  .object({
    createdFeedCount: z.number().int(),
    createdFolderCount: z.number().int(),
    skippedFeedCount: z.number().int(),
  })
  .strict();
const ItemAttachment: z.ZodType<ItemAttachment> = z
  .object({
    url: z.string().url(),
    mimeType: z.union([z.string(), z.null()]),
    length: z.union([z.number(), z.null()]),
    title: z.union([z.string(), z.null()]),
    kind: z.enum(["image", "video", "audio", "document", "unknown"]),
  })
  .strict();
const ItemMediaResponse: z.ZodType<ItemMediaResponse> = z
  .object({
    kind: z.union([z.string(), z.null()]),
    playerUrl: z.union([z.string(), z.null()]),
    enclosureUrl: z.union([z.string(), z.null()]),
    mimeType: z.union([z.string(), z.null()]),
    durationSeconds: z.union([z.number(), z.null()]),
    imageUrl: z.union([z.string(), z.null()]),
  })
  .strict();
const ItemResponse: z.ZodType<ItemResponse> = z
  .object({
    id: z.string().uuid(),
    feedId: z.string().uuid(),
    feedTitle: z.union([z.string(), z.null()]),
    title: z.union([z.string(), z.null()]),
    url: z.union([z.string(), z.null()]),
    author: z.union([z.string(), z.null()]),
    summaryText: z.union([z.string(), z.null()]),
    contentType: z.enum(["text", "html"]).optional(),
    attachments: z.array(ItemAttachment).optional(),
    contentHtml: z.union([z.string(), z.null()]),
    publishedAt: z.union([z.string(), z.null()]),
    media: ItemMediaResponse,
    isRead: z.boolean(),
    isStarred: z.boolean(),
    createdAt: z.string().datetime({ offset: true }),
  })
  .strict();
const ItemListResponse: z.ZodType<ItemListResponse> = z
  .object({
    items: z.array(ItemResponse),
    nextCursor: z.union([z.string(), z.null()]),
  })
  .strict();
const SimilarItemsResponse: z.ZodType<SimilarItemsResponse> = z
  .object({
    status: z.enum(["ready", "pending", "unavailable"]),
    count: z.number().int().gte(0),
    hasMore: z.boolean(),
    items: z.array(ItemResponse),
  })
  .strict();
const UpdateItemStateRequest = z
  .object({ isRead: z.boolean(), isStarred: z.boolean() })
  .partial()
  .strict();

export const schemas = {
  HealthResponse,
  SetupStatusResponse,
  SetupRequest,
  UserResponse,
  ErrorResponse,
  SessionRequest,
  FolderResponse,
  UpdateFolderRequest,
  CreateFolderRequest,
  FeedResponse,
  CreateFeedRequest,
  DiscoverFeedsRequest,
  DiscoveredFeed,
  FeedDiscoveryResponse,
  UpdateFeedRequest,
  FetchEventResponse,
  ImportOpmlRequest,
  ImportOpmlResponse,
  ItemAttachment,
  ItemMediaResponse,
  ItemResponse,
  ItemListResponse,
  SimilarItemsResponse,
  UpdateItemStateRequest,
};
