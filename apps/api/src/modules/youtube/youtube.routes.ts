import { Router } from 'express';
import { youtubeController } from './youtube.controller.js';
export const youtubePublicRouter = Router();
youtubePublicRouter.get('/videos', youtubeController.videos);
