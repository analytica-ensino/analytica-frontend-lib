import { Component, useState, type ReactNode } from 'react';
import { CaretLeftIcon } from '@phosphor-icons/react/dist/csr/CaretLeft';
import { ChartDonutIcon } from '@phosphor-icons/react/dist/csr/ChartDonut';
import { ClockIcon } from '@phosphor-icons/react/dist/csr/Clock';
import { FilmStripIcon } from '@phosphor-icons/react/dist/csr/FilmStrip';
import { InfoIcon } from '@phosphor-icons/react/dist/csr/Info';
import { ProjectorScreenIcon } from '@phosphor-icons/react/dist/csr/ProjectorScreen';
import { UserCircleIcon } from '@phosphor-icons/react/dist/csr/UserCircle';
import Button from '../Button/Button';
import IconButton from '../IconButton/IconButton';
import { SkeletonRounded } from '../Skeleton/Skeleton';
import Text from '../Text/Text';
import { TeacherGuide } from '../TeacherGuide/TeacherGuide';
import VideoPlayer, { type VideoSeekRequest } from '../VideoPlayer/VideoPlayer';
import { cn } from '../../utils/utils';
import type { BaseApiClient } from '../../types/api';
import type { PapoleVideoDetail } from '../../types/papoleVideos';
import { usePapoleVideoDetail } from './usePapoleVideoDetail';
import { PapoleVideoProgressModal } from './PapoleVideoProgressModal';
import {
  formatVideoDuration,
  videoAgeGroupLabel,
  videoSubtitle,
} from './papoleVideoLibrary.utils';

export interface PapoleVideoDetailsProps {
  /** The host's API client */
  apiClient: BaseApiClient;
  videoId: string;
  /** Back to the library */
  onBack: () => void;
  className?: string;
}

/**
 * Keeps the page up when a guide cannot be shown (a guide that does not
 * follow the format): the video and its sheet stay usable.
 */
class GuideBoundary extends Component<
  { readonly children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <Text size="sm" className="text-text-700" role="alert">
          Não foi possível exibir o Guia do Professor deste vídeo.
        </Text>
      );
    }
    return this.props.children;
  }
}

/** One line of the video's sheet: an icon and a text. */
const SheetLine = ({
  icon,
  children,
}: {
  readonly icon: ReactNode;
  readonly children: ReactNode;
}) => (
  <li className="flex items-center gap-2 text-text-700">
    <span aria-hidden="true" className="shrink-0 text-text-600">
      {icon}
    </span>
    <Text as="span" size="sm">
      {children}
    </Text>
  </li>
);

/** The side sheet: summary, duration, style, age group and approach. */
const VideoSheet = ({ video }: { readonly video: PapoleVideoDetail }) => (
  <aside className="flex flex-col gap-4 self-start rounded-xl border border-border-100 bg-background p-4">
    <section className="flex flex-col gap-2">
      <Text as="h2" size="md" weight="bold" className="text-text-950">
        Resumo
      </Text>
      <Text size="sm" className="text-text-700">
        {video.summary}
      </Text>
    </section>
    <ul className="flex flex-col gap-2 border-y border-border-100 py-4">
      <SheetLine icon={<ClockIcon size={18} />}>
        {formatVideoDuration(video.durationSeconds)}
      </SheetLine>
      <SheetLine icon={<FilmStripIcon size={18} />}>{video.style}</SheetLine>
      <SheetLine icon={<UserCircleIcon size={18} />}>
        {videoAgeGroupLabel(video)}
      </SheetLine>
    </ul>
    {video.teacherGuide.approach && (
      <section className="flex flex-col gap-2">
        <Text as="h2" size="md" weight="bold" className="text-text-950">
          Abordagem
        </Text>
        <Text size="sm" className="text-text-700">
          {video.teacherGuide.approach}
        </Text>
      </section>
    )}
  </aside>
);

/**
 * A video of the library, for the teacher or the manager (AE-3382): the
 * player, which records nothing, the video's sheet and its Guia do
 * Professor. Picking a scene's time in the guide plays the video from there,
 * "Modo sala" puts the video in fullscreen to project it to the class, and
 * "Progresso do vídeo" shows how the students watched it (AE-3384).
 */
export const PapoleVideoDetails = ({
  apiClient,
  videoId,
  onBack,
  className,
}: Readonly<PapoleVideoDetailsProps>) => {
  const { video, loading, error, retry } = usePapoleVideoDetail(
    apiClient,
    videoId
  );
  const [seekRequest, setSeekRequest] = useState<VideoSeekRequest>();
  const [fullscreenRequest, setFullscreenRequest] = useState(0);
  const [progressOpen, setProgressOpen] = useState(false);

  const header = (
    <header className="flex flex-wrap items-start gap-3">
      <IconButton
        icon={<CaretLeftIcon size={20} />}
        onClick={onBack}
        aria-label="Voltar para a biblioteca de vídeos"
        className="shrink-0"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <Text as="h1" size="xl" weight="bold" className="text-text-950">
          {video?.title ?? 'Vídeo'}
        </Text>
        {video && (
          <Text size="sm" className="text-text-600">
            {videoSubtitle(video)}
          </Text>
        )}
      </div>
      {video && (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="small"
            variant="outline"
            onClick={() => setFullscreenRequest((value) => value + 1)}
            iconLeft={<ProjectorScreenIcon size={18} />}
          >
            Modo sala
          </Button>
          <Button
            size="small"
            onClick={() => setProgressOpen(true)}
            iconLeft={<ChartDonutIcon size={18} />}
          >
            Progresso do vídeo
          </Button>
        </div>
      )}
    </header>
  );

  const content = (() => {
    if (error) {
      return (
        <div className="flex flex-col items-start gap-3" role="alert">
          <Text size="sm" className="text-error-600">
            Não foi possível carregar o vídeo.
          </Text>
          <Button variant="outline" size="small" onClick={retry}>
            Tentar novamente
          </Button>
        </div>
      );
    }
    if (loading || !video) {
      return (
        <div
          className="flex flex-col gap-4"
          data-testid="papole-video-details-loading"
        >
          <SkeletonRounded className="aspect-video w-full" />
          <SkeletonRounded className="h-40 w-full" />
        </div>
      );
    }
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-4">
          <VideoPlayer
            src={video.videoUrl}
            hlsSrc={video.videoHlsUrl ?? undefined}
            poster={video.coverUrl}
            title={video.title}
            hideHeader
            autoSave={false}
            seekRequest={seekRequest}
            fullscreenRequest={fullscreenRequest}
          />
          <Text
            as="p"
            size="xs"
            className="flex items-center gap-2 rounded-md bg-info-background px-3 py-2 text-info-800"
          >
            <InfoIcon size={16} aria-hidden="true" className="shrink-0" />
            Esta prévia do vídeo não altera o progresso dos estudantes.
          </Text>
          <GuideBoundary>
            <TeacherGuide
              guide={video.teacherGuide}
              onSeek={(seconds) =>
                setSeekRequest((previous) => ({
                  seconds,
                  id: (previous?.id ?? 0) + 1,
                }))
              }
            />
          </GuideBoundary>
        </div>
        <VideoSheet video={video} />
      </div>
    );
  })();

  return (
    <div
      className={cn('flex w-full flex-col gap-6', className)}
      data-testid="papole-video-details"
    >
      {header}
      {content}
      {video && progressOpen && (
        <PapoleVideoProgressModal
          apiClient={apiClient}
          video={video}
          isOpen
          onClose={() => setProgressOpen(false)}
        />
      )}
    </div>
  );
};

export default PapoleVideoDetails;
