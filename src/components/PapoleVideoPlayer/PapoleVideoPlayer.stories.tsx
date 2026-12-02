import type { ReactNode } from 'react';
import type { Story } from '@ladle/react';
import { PapoleVideoPlayer } from './PapoleVideoPlayer';

/** Stream HLS público de exemplo (Mux) e MP4 de fallback. */
const HLS_SRC = 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8';
const MP4_SRC =
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';
const POSTER =
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/BigBuckBunny.jpg';

const Frame = ({ children }: { children: ReactNode }) => (
  <div data-theme="papole-aluno-light" className="h-[600px] w-full">
    {children}
  </div>
);

/** Pausado no início: play grande no centro e controles sempre visíveis. */
export const Default: Story = () => (
  <Frame>
    <PapoleVideoPlayer
      src={HLS_SRC}
      fallbackSrc={MP4_SRC}
      poster={POSTER}
      title="Big Buck Bunny"
      onBack={() => console.log('voltar para a biblioteca')}
      onPause={(s, d) => console.log('pause', s, d)}
      onEnded={(d) => console.log('fim', d)}
    />
  </Frame>
);

/** Começa sozinho (mudo, para o navegador permitir). Controles somem após 3 s sem mexer o mouse. */
export const AutoPlay: Story = () => (
  <Frame>
    <PapoleVideoPlayer
      src={HLS_SRC}
      fallbackSrc={MP4_SRC}
      poster={POSTER}
      title="Big Buck Bunny"
      autoPlay
      muted
    />
  </Frame>
);

/** Retomando de onde parou (2 min). */
export const Retomando: Story = () => (
  <Frame>
    <PapoleVideoPlayer
      src={MP4_SRC}
      poster={POSTER}
      title="Big Buck Bunny"
      initialTime={120}
    />
  </Frame>
);

/** URL inválida: o player só avisa via `onError`; a tela de erro é da página. */
export const ComErro: Story = () => (
  <Frame>
    <PapoleVideoPlayer
      src="https://example.invalid/video.mp4"
      title="Vídeo quebrado"
      onError={(error) => console.log('erro', error?.code)}
    />
  </Frame>
);
