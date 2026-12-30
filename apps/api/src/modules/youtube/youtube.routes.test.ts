import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ARTOPUS_YOUTUBE_CHANNEL } from '@artopus/shared';
import { createApp } from '../../app.js';
import { youtubeService } from './youtube.service.js';
afterEach(() => { vi.restoreAllMocks(); });
describe('public YouTube videos endpoint', () => {
  it('serves cached public metadata without an admin session or tracking cookie', async () => {
    const result = { channel: ARTOPUS_YOUTUBE_CHANNEL, videos: [], stale: true };
    const lookup = vi.spyOn(youtubeService, 'getLatest').mockResolvedValue(result);
    const response = await request(createApp({ webOrigin: 'http://localhost:5173' })).get('/api/v1/youtube/videos');
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual(result);
    expect(response.headers['cache-control']).toContain('max-age=60');
    expect(response.headers['set-cookie']).toBeUndefined();
    expect(lookup).toHaveBeenCalledTimes(1);
  });
});
