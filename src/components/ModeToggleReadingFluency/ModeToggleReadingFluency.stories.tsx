import { useState } from 'react';
import type { Story } from '@ladle/react';
import { ModeToggleReadingFluency } from './ModeToggleReadingFluency';
import {
  LettersIconReadingFluency,
  LibraryIconReadingFluency,
  NumbersIconReadingFluency,
  VideosIconReadingFluency,
} from '../ReadingFluencyIcons';

type Mode = 'ler' | 'contar' | 'livros' | 'videos';

// The four modes of the AE-3391 art
const OPTIONS = [
  { value: 'ler', label: 'Ler', icon: <LettersIconReadingFluency /> },
  { value: 'contar', label: 'Contar', icon: <NumbersIconReadingFluency /> },
  { value: 'livros', label: 'Livros', icon: <LibraryIconReadingFluency /> },
  { value: 'videos', label: 'Vídeos', icon: <VideosIconReadingFluency /> },
] as const;

/**
 * "MenuWeb2" da arte: fica no centro do header da home no desktop. Clique ou use
 * as setas do teclado para trocar o modo.
 */
export const Inline: Story = () => {
  const [mode, setMode] = useState<Mode>('ler');
  return (
    <div
      data-theme="papole-aluno-light"
      className="flex min-h-[200px] items-center justify-center bg-secondary-700 p-8"
    >
      <ModeToggleReadingFluency
        aria-label="Modo do Papolê"
        options={OPTIONS}
        value={mode}
        onChange={setMode}
      />
    </div>
  );
};

/**
 * "AppMenu2" da arte: flutua no rodapé da home no tablet e no celular.
 */
export const Stacked: Story = () => {
  const [mode, setMode] = useState<Mode>('videos');
  return (
    <div
      data-theme="papole-aluno-light"
      className="flex min-h-[200px] items-center justify-center bg-secondary-700 p-8"
    >
      <ModeToggleReadingFluency
        aria-label="Modo do Papolê"
        layout="stacked"
        options={OPTIONS}
        value={mode}
        onChange={setMode}
      />
    </div>
  );
};
