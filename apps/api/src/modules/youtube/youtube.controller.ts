import type { RequestHandler } from 'express';
import { youtubeService } from './youtube.service.js';
export const youtubeController = {
  videos: (async (_request, response) => {
    response.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    response.json({ data: await youtubeService.getLatest() });
  }) satisfies RequestHandler,
};
