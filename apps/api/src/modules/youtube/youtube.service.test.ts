import { describe, expect, it, vi } from 'vitest';
import { ARTOPUS_YOUTUBE_CHANNEL } from '@artopus/shared';
import { createYouTubeService, parseYouTubeFeed } from './youtube.service.js';
const id = ARTOPUS_YOUTUBE_CHANNEL.id;
const entry = (videoId: string, title = 'A little art', published = '2026-12-20T10:00:00Z', channelId = id) => '<entry><yt:videoId>' + videoId + '</yt:videoId><yt:channelId>' + channelId + '</yt:channelId><title>' + title + '</title><published>' + published + '</published></entry>';
const feed = (entries = '', channelId = id.slice(2)) => '<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015"><yt:channelId>' + channelId + '</yt:channelId>' + entries + '</feed>';
describe('YouTube channel metadata', () => {
  it('sorts the newest three uploads, removes duplicates and decodes XML titles', () => {
    const parsed = parseYouTubeFeed(feed(
      entry('aaaaaaaaaaa', 'Older sketch', '2026-12-01T10:00:00Z') +
      entry('bbbbbbbbbbb', 'Paint &amp; play', '2026-12-22T10:00:00Z') +
      entry('ccccccccccc', 'Drawing day', '2026-12-21T10:00:00Z') +
      entry('ddddddddddd', 'Latest idea', '2026-12-23T10:00:00Z') +
      entry('ddddddddddd', 'Repeated latest idea', '2026-12-23T10:00:00Z')));
    expect(parsed.map(video => video.id)).toEqual(['ddddddddddd', 'bbbbbbbbbbb', 'ccccccccccc']);
    expect(parsed[1]?.title).toBe('Paint & play');
    expect(parsed[0]?.watchUrl).toBe('https://www.youtube.com/watch?v=ddddddddddd');
    expect(parsed[0]?.thumbnailUrl).toBe('https://i.ytimg.com/vi/ddddddddddd/hqdefault.jpg');
  });
  it('supports a single entry and the full channel ID in the feed root', () => {
    expect(parseYouTubeFeed(feed(entry('aaaaaaaaaaa'), id))).toHaveLength(1);
    expect(parseYouTubeFeed(feed())).toEqual([]);
  });
  it('ignores invalid dates, video IDs and unrelated channel entries', () => {
    expect(parseYouTubeFeed(feed(entry('javascript:bad') + entry('aaaaaaaaaaa', 'Bad date', 'not-a-date') + entry('bbbbbbbbbbb', 'Wrong channel', undefined, 'UCunrelated-channel')))).toEqual([]);
  });
  it('rejects incorrect channels, broken XML, document types and oversized feeds', () => {
    for (const xml of [feed('', 'UCwrong-channel'), '<feed>', '<!DOCTYPE feed [<!ENTITY expanded "bad">]>' + feed(), 'x'.repeat(1_000_001)]) {
      expect(() => parseYouTubeFeed(xml)).toThrow();
    }
  });
});
describe('YouTube feed refresh and fallback', () => {
  it('shares concurrent refreshes and caches the result for fifteen minutes', async () => {
    let time = Date.parse('2026-12-30T12:00:00Z');
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async () => new Response(feed(entry('aaaaaaaaaaa'))));
    const service = createYouTubeService({ fetcher, now: () => time });
    const results = await Promise.all([service.getLatest(), service.getLatest(), service.getLatest()]);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(results[0]?.videos).toHaveLength(1);
    expect(fetcher.mock.calls[0]?.[0]).toBe('https://www.youtube.com/feeds/videos.xml?channel_id=' + id);
    expect(fetcher.mock.calls[0]?.[1]).toMatchObject({ redirect: 'error', signal: expect.any(AbortSignal) });
    time += 14 * 60_000; await service.getLatest(); expect(fetcher).toHaveBeenCalledTimes(1);
    time += 60_001; await service.getLatest(); expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it('returns a working channel/subscription fallback and backs off after failure', async () => {
    let time = 1000;
    const fetcher = vi.fn<typeof fetch>().mockRejectedValue(new Error('Temporary outage'));
    const service = createYouTubeService({ fetcher, now: () => time });
    const result = await service.getLatest();
    expect(result).toEqual({ channel: ARTOPUS_YOUTUBE_CHANNEL, videos: [], stale: true });
    expect(result.channel.subscribeUrl).toContain('sub_confirmation=1');
    await service.getLatest(); expect(fetcher).toHaveBeenCalledTimes(1);
    time += 60_001; await service.getLatest(); expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it('retains a recent success during failure and drops stale entries after a day', async () => {
    let time = Date.parse('2026-12-30T12:00:00Z');
    const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(new Response(feed(entry('aaaaaaaaaaa')))).mockRejectedValue(new Error('Temporary outage'));
    const service = createYouTubeService({ fetcher, now: () => time });
    expect((await service.getLatest()).stale).toBe(false);
    time += 16 * 60_000;
    expect(await service.getLatest()).toMatchObject({ stale: true, videos: [{ id: 'aaaaaaaaaaa' }] });
    time += 24 * 60 * 60_000;
    expect((await service.getLatest()).videos).toEqual([]);
  });
  it.each([new Response('Not available', { status: 429 }), new Response('<not-a-feed/>'), new Response('too large', { headers: { 'content-length': '1000001' } })])('handles a rejected or invalid response without blocking the page', async response => {
    const service = createYouTubeService({ fetcher: vi.fn<typeof fetch>().mockResolvedValue(response) });
    expect(await service.getLatest()).toEqual({ channel: ARTOPUS_YOUTUBE_CHANNEL, videos: [], stale: true });
  });
});
