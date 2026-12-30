export const ARTOPUS_YOUTUBE_CHANNEL = {
  id: 'UCxpqGV75bWcUUFSJ3wm9lEg',
  name: 'Artopus India',
  handle: '@ArtopusIndia',
  url: 'https://www.youtube.com/@ArtopusIndia',
  subscribeUrl: 'https://www.youtube.com/channel/UCxpqGV75bWcUUFSJ3wm9lEg?sub_confirmation=1',
} as const;
export interface YouTubeVideo {
  id: string;
  title: string;
  publishedAt: string;
  thumbnailUrl: string;
  watchUrl: string;
}
export interface YouTubeChannelFeed {
  channel: typeof ARTOPUS_YOUTUBE_CHANNEL;
  videos: YouTubeVideo[];
  updatedAt?: string;
  stale: boolean;
}
