import { fireEvent, render, screen } from '@testing-library/react';
import { TeacherGuide } from './TeacherGuide';
import { TEACHER_GUIDE_EI01 } from './teacherGuide.mock';
import { BnccSkillRole, ExperienceFieldCode, TeacherGuideTab } from './types';
import {
  formatSeconds,
  getLearningRightLabel,
  parseTimeToSeconds,
} from './utils';

const getTab = (name: string) => screen.getByRole('tab', { name });

describe('TeacherGuide', () => {
  it('abre em "O que a turma aprende" com as abas ligadas ao painel', () => {
    render(<TeacherGuide guide={TEACHER_GUIDE_EI01} />);
    const tab = getTab('O que a turma aprende');
    expect(tab).toHaveAttribute('aria-selected', 'true');
    expect(tab).toHaveAttribute('tabindex', '0');
    expect(getTab('Cena por cena')).toHaveAttribute('tabindex', '-1');

    const panel = screen.getByRole('tabpanel');
    expect(tab).toHaveAttribute('aria-controls', panel.id);
    // Só a aba ativa aponta para um painel, o único que existe no DOM.
    for (const other of screen.getAllByRole('tab')) {
      if (other !== tab) expect(other).not.toHaveAttribute('aria-controls');
    }
    expect(panel).toHaveAttribute('aria-labelledby', tab.id);
    expect(
      screen.getByText('Objetivos de aprendizagem e desenvolvimento da BNCC')
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Campo de experiência principal: Computação\./)
    ).toBeInTheDocument();
    expect(screen.getByText('Competência 2:')).toBeInTheDocument();
    expect(screen.getByText('Brincar:')).toBeInTheDocument();
    expect(
      screen.getByText('O que esperamos ver nas crianças')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Computação na Educação Infantil')
    ).toBeInTheDocument();
  });

  it('respeita defaultTab', () => {
    render(
      <TeacherGuide
        guide={TEACHER_GUIDE_EI01}
        defaultTab={TeacherGuideTab.MEDIATION}
      />
    );
    expect(getTab('Mediação')).toHaveAttribute('aria-selected', 'true');
  });

  it('mostra o rótulo certo para cada papel da BNCC', () => {
    render(<TeacherGuide guide={TEACHER_GUIDE_EI01} />);
    expect(screen.getByText('Objetivo principal')).toBeInTheDocument();
    expect(screen.getAllByText('Objetivo complementar')).toHaveLength(2);
    expect(screen.getByText('Objetivo transversal')).toBeInTheDocument();
    expect(screen.getByText('(EI03CO01)')).toBeInTheDocument();
  });

  it('renderiza o conteúdo de cada aba ao clicar', () => {
    render(<TeacherGuide guide={TEACHER_GUIDE_EI01} />);

    fireEvent.click(getTab('Cena por cena'));
    expect(screen.getByText('Trecho')).toBeInTheDocument();
    expect(getTab('Cena por cena')).toHaveAttribute(
      'aria-controls',
      screen.getByRole('tabpanel').id
    );
    expect(screen.getByText('Padrão no ritmo')).toBeInTheDocument();

    fireEvent.click(getTab('Como usar em sala'));
    expect(screen.getByText('Antes do vídeo')).toBeInTheDocument();
    expect(screen.getByText('Depois')).toBeInTheDocument();
    expect(screen.getByText('Materiais')).toBeInTheDocument();

    fireEvent.click(getTab('Mediação'));
    expect(screen.getByText('Perguntas que ajudam')).toBeInTheDocument();
    const situation = screen.getByText('A turma acelera e perde a ordem.');
    expect(situation.tagName).toBe('STRONG');
    expect(situation.closest('li')).toHaveTextContent(
      'A turma acelera e perde a ordem. Diminua o ritmo e fale junto: palma, pé, palma, pé.'
    );

    fireEvent.click(getTab('Inclusão'));
    expect(screen.getByText('Acessibilidade e inclusão')).toBeInTheDocument();
    expect(screen.queryByText('Cuidados')).not.toBeInTheDocument();
  });

  it('troca de aba pelo teclado, com volta no fim e no começo', () => {
    render(<TeacherGuide guide={TEACHER_GUIDE_EI01} />);
    const first = getTab('O que a turma aprende');
    first.focus();

    fireEvent.keyDown(first, { key: 'ArrowLeft' });
    expect(getTab('Inclusão')).toHaveFocus();
    expect(getTab('Inclusão')).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(getTab('Inclusão'), { key: 'ArrowRight' });
    expect(first).toHaveFocus();

    fireEvent.keyDown(first, { key: 'ArrowRight' });
    expect(getTab('Cena por cena')).toHaveFocus();

    fireEvent.keyDown(getTab('Cena por cena'), { key: 'End' });
    expect(getTab('Inclusão')).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(getTab('Inclusão'), { key: 'Home' });
    expect(first).toHaveFocus();
    expect(first).toHaveAttribute('aria-selected', 'true');
  });

  it('chama onSeek com o início da cena', () => {
    const onSeek = jest.fn();
    render(
      <TeacherGuide
        guide={TEACHER_GUIDE_EI01}
        onSeek={onSeek}
        defaultTab={TeacherGuideTab.SCENES}
      />
    );
    const chip = screen.getByRole('button', { name: 'Ir para 0:36 no vídeo' });
    expect(chip).toHaveTextContent('0:36 a 1:13');
    fireEvent.click(chip);
    expect(onSeek).toHaveBeenCalledWith(36);
  });

  it('sem onSeek, o tempo é texto e não botão', () => {
    render(
      <TeacherGuide
        guide={TEACHER_GUIDE_EI01}
        defaultTab={TeacherGuideTab.SCENES}
      />
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText('0:36 a 1:13')).toBeInTheDocument();
  });

  it('não quebra nem deixa título vazio com opcionais ausentes', () => {
    // Como a maioria dos guias aprovados: sem competência geral nem TCT.
    const guide = {
      ...TEACHER_GUIDE_EI01,
      general_competency: undefined,
      tct: undefined,
      learning_rights: [],
      before: [],
      after: ['Só um item.'],
      materials: [],
      situations: [],
      care: undefined,
      computing: undefined,
    };
    render(<TeacherGuide guide={guide} />);
    expect(
      screen.queryByText('Direitos de aprendizagem e desenvolvimento')
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText('Temas Contemporâneos Transversais')
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText('Computação na Educação Infantil')
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText('Competência geral da BNCC')
    ).not.toBeInTheDocument();

    fireEvent.click(getTab('Como usar em sala'));
    expect(screen.queryByText('Antes do vídeo')).not.toBeInTheDocument();
    expect(screen.queryByText('Materiais')).not.toBeInTheDocument();
    expect(screen.getByText('Só um item.').tagName).toBe('P');

    fireEvent.click(getTab('Mediação'));
    expect(
      screen.queryByText('Situações comuns e como intervir')
    ).not.toBeInTheDocument();
  });

  it('mostra os temas transversais e o cuidado quando existem', () => {
    render(
      <TeacherGuide
        guide={{
          ...TEACHER_GUIDE_EI01,
          tct: ['Ciência e Tecnologia'],
          care: 'Forre a mesa e fique por perto.',
          bncc_skills: [
            {
              code: 'EI03ET02',
              role: BnccSkillRole.PRIMARY,
              field: ExperienceFieldCode.ET,
              where: 'As três misturas.',
            },
          ],
        }}
      />
    );
    expect(screen.getByText('Ciência e Tecnologia')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Espaços, tempos, quantidades, relações e transformações'
      )
    ).toBeInTheDocument();

    fireEvent.click(getTab('Inclusão'));
    expect(screen.getByText('Cuidados')).toBeInTheDocument();
    expect(
      screen.getByText('Forre a mesa e fique por perto.')
    ).toBeInTheDocument();
  });
});

describe('formatSeconds', () => {
  it('formata segundos como m:ss', () => {
    expect(formatSeconds(84)).toBe('1:24');
    expect(formatSeconds(0)).toBe('0:00');
    expect(formatSeconds(605)).toBe('10:05');
    expect(formatSeconds(-3)).toBe('0:00');
  });
});

describe('parseTimeToSeconds', () => {
  it('converte "m:ss" e mantém segundos', () => {
    expect(parseTimeToSeconds('1:24')).toBe(84);
    expect(parseTimeToSeconds('0:00')).toBe(0);
    expect(parseTimeToSeconds('10:05')).toBe(605);
    expect(parseTimeToSeconds(84)).toBe(84);
  });

  it('volta ao mesmo texto ao formatar', () => {
    expect(formatSeconds(parseTimeToSeconds('1:24'))).toBe('1:24');
  });
});

describe('getLearningRightLabel', () => {
  it('traduz os valores conhecidos e mantém texto livre', () => {
    expect(getLearningRightLabel('play')).toBe('Brincar');
    expect(getLearningRightLabel('know_oneself')).toBe('Conhecer-se');
    expect(getLearningRightLabel('Conviver')).toBe('Conviver');
  });
});
