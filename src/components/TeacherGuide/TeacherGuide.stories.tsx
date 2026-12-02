import type { Story } from '@ladle/react';
import { useState } from 'react';
import Text from '../Text/Text';
import { TeacherGuide } from './TeacherGuide';
import { TEACHER_GUIDE_EI01 } from './teacherGuide.mock';
import { formatSeconds } from './utils';

export default {
  title: 'TeacherGuide',
};

/** Guia completo do EI01, com o tempo das cenas clicável. */
export const Default: Story = () => {
  const [lastSeek, setLastSeek] = useState<number | null>(null);
  return (
    <div
      data-theme="papole-light"
      className="bg-background w-full p-6 flex flex-col gap-4"
      style={{ width: 800 }}
    >
      <TeacherGuide guide={TEACHER_GUIDE_EI01} onSeek={setLastSeek} />
      <Text size="sm" className="text-text-600">
        Último onSeek:{' '}
        {lastSeek === null ? '—' : `${lastSeek}s (${formatSeconds(lastSeek)})`}
      </Text>
    </div>
  );
};

/** Sem `onSeek`: o tempo das cenas aparece como texto. */
export const WithoutSeek: Story = () => (
  <div
    data-theme="papole-light"
    className="bg-background w-full p-6"
    style={{ width: 800 }}
  >
    <TeacherGuide guide={TEACHER_GUIDE_EI01} />
  </div>
);

/** Tema escuro (Papolê). */
export const DarkTheme: Story = () => (
  <div
    data-theme="papole-dark"
    className="bg-background w-full p-6"
    style={{ width: 800 }}
  >
    <TeacherGuide guide={TEACHER_GUIDE_EI01} onSeek={() => undefined} />
  </div>
);
