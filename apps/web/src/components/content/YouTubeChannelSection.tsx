import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, Play, Youtube } from 'lucide-react';
import { ARTOPUS_YOUTUBE_CHANNEL, type YouTubeChannelFeed } from '@artopus/shared';
import { apiRequest } from '../../services/api-client';
import { formatDate } from './PublicPrimitives';

export function YouTubeChannelSection() {
  const query = useQuery({
    queryKey: ['youtube', 'latest-videos'],
    queryFn: ({ signal }) => apiRequest<YouTubeChannelFeed>('/youtube/videos', { signal }),
    enabled: !import.meta.env.SSR,
    staleTime: 15 * 60_000,
    refetchInterval: 15 * 60_000,
    retry: false,
  });
  const channel = query.data?.channel ?? ARTOPUS_YOUTUBE_CHANNEL;
  const videos = query.data?.videos ?? [];
  return <section id="youtube-channel" className="section-space border-t border-line" aria-labelledby="youtube-channel-heading">
    <div className="relative overflow-hidden rounded-3xl border border-line bg-surface p-5 sm:p-8 lg:p-10">
      <div className="pointer-events-none absolute -right-20 -top-28 h-64 w-64 rounded-full bg-tint blur-3xl" aria-hidden="true" />
      <div className="relative flex flex-wrap items-start justify-between gap-7">
        <div className="max-w-2xl"><p className="eyebrow">A little inspiration, on play</p><h2 id="youtube-channel-heading" className="section-title">Keep creating with us.</h2><p className="mt-4 max-w-xl leading-7 text-muted">Drawing ideas, colourful class moments and little sparks of creativity. Join the Artopus community on YouTube and make room for your next idea.</p>
          <a href={channel.url} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex min-h-11 items-center gap-3 rounded-full border border-line bg-paper py-2 pl-2 pr-4 hover:border-accent"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-tint"><Youtube size={23} className="text-accent" aria-hidden="true" /></span><span><span className="block text-sm font-bold">{channel.name}</span><span className="block text-xs text-muted">{channel.handle}</span></span><ArrowUpRight size={16} className="ml-2 text-muted" aria-hidden="true" /></a>
        </div>
        <div className="relative pt-1"><a href={channel.subscribeUrl} target="_blank" rel="noopener noreferrer" className="action-link bg-[#c51628] text-white hover:bg-[#a51121] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"><Youtube size={20} aria-hidden="true" />Subscribe on YouTube<ArrowUpRight size={16} aria-hidden="true" /></a><p className="mt-3 text-xs text-muted">A little curiosity goes a long way.</p></div>
      </div>
      <div className="relative mt-9 border-t border-line pt-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h3 className="text-lg font-bold">Latest videos</h3><a href={channel.url + '/videos'} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent">All videos<ArrowUpRight size={16} aria-hidden="true" /></a></div>
        {query.isPending && <><p role="status" className="sr-only">Loading the latest Artopus videos…</p><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">{[0, 1, 2].map(index => <div key={index} className="overflow-hidden rounded-2xl border border-line"><div className="aspect-video animate-pulse bg-tint motion-reduce:animate-none" /><div className="space-y-3 p-4"><div className="h-4 w-4/5 rounded bg-tint" /><div className="h-3 w-2/5 rounded bg-tint" /></div></div>)}</div></>}
        {!query.isPending && videos.length > 0 && <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{videos.map(video => <a key={video.id} href={video.watchUrl} target="_blank" rel="noopener noreferrer" className="group overflow-hidden rounded-2xl border border-line bg-paper transition-colors hover:border-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
          <div className="relative aspect-video overflow-hidden bg-tint"><img src={video.thumbnailUrl} alt="" width="480" height="360" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover transition-transform group-hover:scale-105 motion-reduce:transform-none" /><span className="absolute inset-0 bg-black/10" /><span className="absolute inset-0 flex items-center justify-center"><span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/95 text-[#c51628] shadow-lg"><Play size={20} className="ml-0.5" fill="currentColor" aria-hidden="true" /></span></span><span className="absolute bottom-3 left-3 rounded-full bg-black/80 px-3 py-1 text-xs font-medium text-white">Watch on YouTube</span></div>
          <div className="p-4 sm:p-5"><h4 className="line-clamp-2 min-h-12 text-base font-semibold leading-6">{video.title}</h4><p className="mt-3 text-xs text-muted"><time dateTime={video.publishedAt}>{formatDate(video.publishedAt)}</time></p></div>
        </a>)}</div>}
        {!query.isPending && videos.length === 0 && <div className="rounded-2xl border border-line bg-tint p-6"><p className="font-semibold">There’s always something to create.</p><p className="mt-2 text-sm leading-7 text-muted">Visit our YouTube channel to watch the latest videos and find your next spark of inspiration.</p></div>}
        {query.data?.stale && videos.length > 0 && <p className="mt-4 text-xs text-muted">Visit our channel for the newest uploads.</p>}
      </div>
    </div>
  </section>;
}
