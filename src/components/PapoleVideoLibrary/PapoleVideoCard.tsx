import { useState } from 'react';
import { FilmSlateIcon } from '@phosphor-icons/react/dist/csr/FilmSlate';
import Text from '../Text/Text';
import type { PapoleVideoCard as PapoleVideoCardData } from '../../types/papoleVideos';
import { formatVideoDuration, videoKicker } from './papoleVideoLibrary.utils';

export interface PapoleVideoCardProps {
  video: PapoleVideoCardData;
  /** Opens the video's page */
  onOpen: () => void;
}

/**
 * A video of the library: the cover, "EI03 • COLEÇÃO GOTINHAS • EP 01", the
 * title and "Duração 1min 49s". The whole card opens the video.
 */
export const PapoleVideoCard = ({
  video,
  onOpen,
}: Readonly<PapoleVideoCardProps>) => {
  const [coverFailed, setCoverFailed] = useState(false);

  return (
    <li
      className="flex flex-col overflow-hidden rounded-xl border border-border-100 bg-background"
      data-testid="papole-video-card"
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Abrir o vídeo ${video.title}`}
        className="flex h-full flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indicator-info"
      >
        <span className="flex aspect-video w-full items-center justify-center bg-background-100 text-text-400">
          {coverFailed ? (
            <FilmSlateIcon size={32} aria-hidden="true" />
          ) : (
            <img
              src={video.coverUrl}
              alt=""
              loading="lazy"
              onError={() => setCoverFailed(true)}
              className="h-full w-full object-cover"
            />
          )}
        </span>
        <span className="flex flex-1 flex-col gap-1 p-3">
          <Text
            as="span"
            size="2xs"
            weight="semibold"
            className="line-clamp-2 uppercase text-text-600"
          >
            {videoKicker(video)}
          </Text>
          <Text
            as="span"
            size="sm"
            weight="bold"
            className="line-clamp-2 text-text-950"
          >
            {video.title}
          </Text>
          <Text as="span" size="xs" className="mt-auto pt-2 text-text-600">
            Duração {formatVideoDuration(video.durationSeconds)}
          </Text>
        </span>
      </button>
    </li>
  );
};
