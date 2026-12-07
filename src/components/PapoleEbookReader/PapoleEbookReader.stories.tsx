import { useEffect, useState } from 'react';
import type { Story } from '@ladle/react';
import { SuccessModalReadingFluency } from '../Modal/Modal';
import type { EbookContent } from '../EbookReader/types';
import PapoleEbookReader from './PapoleEbookReader';

export default {
  title: 'Reading Fluency/PapoleEbookReader',
};

/**
 * EB40 ("O Caso da Couve Mordida"), the same fixture as the `EbookReader`
 * stories, served by Ladle (`public/fixtures/ebook/eb40`).
 */
const FIXTURE = 'fixtures/ebook/eb40/student/';

interface LoadedBook {
  content: EbookContent;
  title: string;
}

const loadBook = async (): Promise<LoadedBook> => {
  const base = new URL(FIXTURE, document.baseURI).href;
  const get = (path: string) => fetch(new URL(path, base));
  const [html, css, narration, metadata] = await Promise.all([
    get('content.html').then((response) => response.text()),
    get('styles.css').then((response) => response.text()),
    get('narration.json').then((response) => response.json()),
    get('metadata.json').then(
      (response) => response.json() as Promise<{ title: string }>
    ),
  ]);
  return {
    content: { html, css, narration, assetBaseUrl: base },
    title: metadata.title,
  };
};

/** Loads the fixture and shows the reader on the whole screen, in the Papolê theme. */
const FixtureReader = ({
  initialSection,
}: Readonly<{ initialSection?: string }>) => {
  const [book, setBook] = useState<LoadedBook | null>(null);
  const [finished, setFinished] = useState(false);
  const [lastAction, setLastAction] = useState('nenhuma');

  useEffect(() => {
    let active = true;
    loadBook().then((result) => {
      if (active) setBook(result);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div data-theme="papole-aluno-light" className="flex h-screen flex-col">
      {book ? (
        <PapoleEbookReader
          content={book.content}
          title={book.title}
          initialSection={initialSection}
          onBack={() => setLastAction('voltar para a biblioteca')}
          onPageChange={(page) => setLastAction(`página: ${page.section}`)}
          onReachEnd={() => setFinished(true)}
          className="min-h-0 flex-1"
        />
      ) : (
        <p className="p-4">Carregando o livro…</p>
      )}
      <output className="block bg-background px-4 py-1 text-xs text-text-900">
        Última ação: {lastAction}
      </output>
      <SuccessModalReadingFluency
        isOpen={finished}
        onClose={() => setFinished(false)}
      />
    </div>
  );
};

/** The book from its cover: only "next", and the end shows "Incrível!". */
export const FromTheCover: Story = () => <FixtureReader />;

/** Resuming at the page of a section, as the student left off. */
export const ResumeAtSection: Story = () => (
  <FixtureReader initialSection="suspeitos" />
);
