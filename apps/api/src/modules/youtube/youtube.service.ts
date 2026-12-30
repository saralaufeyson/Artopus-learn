import { XMLParser, XMLValidator } from 'fast-xml-parser';
import { ARTOPUS_YOUTUBE_CHANNEL, type YouTubeChannelFeed, type YouTubeVideo } from '@artopus/shared';
const REFRESH_MS = 15 * 60_000;
const RETRY_MS = 60_000;
const MAX_STALE_MS = 24 * 60 * 60_000;
const MAX_FEED_SIZE = 1_000_000;
const FEED_URL = 'https://www.youtube.com/feeds/videos.xml?channel_id=' + ARTOPUS_YOUTUBE_CHANNEL.id;
const parser = new XMLParser({ ignoreAttributes: false, parseTagValue: false, trimValues: true });
const record = (value: unknown): Record<string, unknown> => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
export function parseYouTubeFeed(xml: string): YouTubeVideo[] {
  if (xml.length > MAX_FEED_SIZE || /<!DOCTYPE|<!ENTITY/i.test(xml) || XMLValidator.validate(xml) !== true) throw new Error('Invalid video feed');
  const parsed: unknown = parser.parse(xml);
  const feed = record(record(parsed).feed);
  const channelId = feed['yt:channelId'];
  // YouTube's root Atom channel ID sometimes omits UC; entries retain the full ID.
  if (channelId !== ARTOPUS_YOUTUBE_CHANNEL.id && channelId !== ARTOPUS_YOUTUBE_CHANNEL.id.slice(2)) throw new Error('Unexpected channel');
  const entries: unknown[] = Array.isArray(feed.entry) ? feed.entry : feed.entry ? [feed.entry] : [];
  const videos = new Map<string, YouTubeVideo>();
  for (const value of entries) {
    const entry = record(value);
    const id = entry['yt:videoId'];
    const title = entry.title;
    const publishedAt = entry.published;
    if (entry['yt:channelId'] !== ARTOPUS_YOUTUBE_CHANNEL.id || typeof id !== 'string' || !/^[a-zA-Z0-9_-]{11}$/.test(id) ||
      typeof title !== 'string' || !title.trim() || title.length > 1000 || typeof publishedAt !== 'string' || !Number.isFinite(Date.parse(publishedAt))) continue;
    if (!videos.has(id)) videos.set(id, {
      id, title: title.trim(), publishedAt: new Date(publishedAt).toISOString(),
      thumbnailUrl: 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg',
      watchUrl: 'https://www.youtube.com/watch?v=' + id,
    });
  }
  return [...videos.values()].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)).slice(0, 3);
}
export function createYouTubeService(options: { fetcher?: typeof fetch; now?: () => number } = {}) {
  const fetcher = options.fetcher ?? fetch;
  const now = options.now ?? Date.now;
  let latest: YouTubeChannelFeed = { channel: ARTOPUS_YOUTUBE_CHANNEL, videos: [], stale: true };
  let successful: YouTubeChannelFeed | undefined;
  let refreshAfter = 0;
  let pending: Promise<YouTubeChannelFeed> | undefined;
  async function refresh(): Promise<YouTubeChannelFeed> {
    try {
      const response = await fetcher(FEED_URL, { signal: AbortSignal.timeout(10_000), redirect: 'error', headers: { Accept: 'application/atom+xml, application/xml' } });
      if (!response.ok || Number(response.headers.get('content-length')) > MAX_FEED_SIZE) {
        await response.body?.cancel();
        throw new Error('Video feed unavailable');
      }
      const videos = parseYouTubeFeed(await response.text());
      latest = { channel: ARTOPUS_YOUTUBE_CHANNEL, videos, updatedAt: new Date(now()).toISOString(), stale: false };
      successful = latest;
      refreshAfter = now() + REFRESH_MS;
    } catch {
      latest = successful?.updatedAt && now() - Date.parse(successful.updatedAt) < MAX_STALE_MS
        ? { ...successful, stale: true }
        : { channel: ARTOPUS_YOUTUBE_CHANNEL, videos: [], stale: true };
      refreshAfter = now() + RETRY_MS;
    }
    return latest;
  }
  return {
    async getLatest(): Promise<YouTubeChannelFeed> {
      if (now() < refreshAfter) return latest;
      if (!pending) pending = refresh().finally(() => { pending = undefined; });
      return pending;
    },
  };
}
export const youtubeService = createYouTubeService();
