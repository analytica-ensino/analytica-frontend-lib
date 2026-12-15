import { fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { StudentRanking, RankingCard } from './StudentRanking';

describe('StudentRanking', () => {
  const mockHighlightStudents = [
    { position: 1, name: 'Valentina Ribeiro', percentage: 100 },
    { position: 2, name: 'Lucas Almeida', percentage: 100 },
    { position: 3, name: 'Fernanda Costa', percentage: 100 },
  ];

  const mockAttentionStudents = [
    { position: 1, name: 'Ricardo Silva', percentage: 80 },
    { position: 2, name: 'Juliana Santos', percentage: 50 },
    { position: 3, name: 'Gabriel Oliveira', percentage: 40 },
  ];

  describe('StudentRanking Component', () => {
    describe('Rendering', () => {
      it('should render both cards with default titles', () => {
        render(
          <StudentRanking
            highlightStudents={mockHighlightStudents}
            attentionStudents={mockAttentionStudents}
          />
        );

        expect(screen.getByText('Estudantes em destaque')).toBeInTheDocument();
        expect(
          screen.getByText('Estudantes precisando de atenção')
        ).toBeInTheDocument();
      });

      it('should stack the cards by the room of the block', () => {
        const { container } = render(
          <StudentRanking
            highlightStudents={mockHighlightStudents}
            attentionStudents={mockAttentionStudents}
          />
        );

        expect(container.firstChild).toHaveClass('@container');
        expect(container.firstChild?.firstChild).toHaveClass(
          'grid-cols-1',
          '@5xl:grid-cols-2'
        );
      });

      it('should render with custom titles', () => {
        render(
          <StudentRanking
            highlightTitle="Top Performers"
            attentionTitle="Needs Improvement"
            highlightStudents={mockHighlightStudents}
            attentionStudents={mockAttentionStudents}
          />
        );

        expect(screen.getByText('Top Performers')).toBeInTheDocument();
        expect(screen.getByText('Needs Improvement')).toBeInTheDocument();
      });

      it('should render all highlight students', () => {
        render(
          <StudentRanking
            highlightStudents={mockHighlightStudents}
            attentionStudents={mockAttentionStudents}
          />
        );

        expect(screen.getByText('Valentina Ribeiro')).toBeInTheDocument();
        expect(screen.getByText('Lucas Almeida')).toBeInTheDocument();
        expect(screen.getByText('Fernanda Costa')).toBeInTheDocument();
      });

      it('should render all attention students', () => {
        render(
          <StudentRanking
            highlightStudents={mockHighlightStudents}
            attentionStudents={mockAttentionStudents}
          />
        );

        expect(screen.getByText('Ricardo Silva')).toBeInTheDocument();
        expect(screen.getByText('Juliana Santos')).toBeInTheDocument();
        expect(screen.getByText('Gabriel Oliveira')).toBeInTheDocument();
      });

      it('should render percentage values with % symbol', () => {
        render(
          <StudentRanking
            highlightStudents={mockHighlightStudents}
            attentionStudents={mockAttentionStudents}
          />
        );

        expect(screen.getAllByText('100%')).toHaveLength(3);
        expect(screen.getByText('80%')).toBeInTheDocument();
        expect(screen.getByText('50%')).toBeInTheDocument();
        expect(screen.getByText('40%')).toBeInTheDocument();
      });

      it('hides the percentage badge when showPercentage is false', () => {
        render(
          <StudentRanking
            highlightStudents={mockHighlightStudents}
            attentionStudents={mockAttentionStudents}
            showPercentage={false}
          />
        );

        // Names and positions stay; only the badge on the right goes.
        expect(screen.getByText('Valentina Ribeiro')).toBeInTheDocument();
        expect(screen.getByText('Ricardo Silva')).toBeInTheDocument();
        expect(screen.queryByText('100%')).not.toBeInTheDocument();
        expect(screen.queryByText('80%')).not.toBeInTheDocument();
        expect(screen.queryByLabelText(/Desempenho/)).not.toBeInTheDocument();
      });

      it('hides the percentage badge of a single RankingCard too', () => {
        render(
          <RankingCard
            title="Estudantes em destaque"
            variant="highlight"
            students={mockHighlightStudents}
            showPercentage={false}
          />
        );

        expect(screen.getByText('Lucas Almeida')).toBeInTheDocument();
        expect(screen.queryByText('100%')).not.toBeInTheDocument();
      });

      it('should render position badges', () => {
        const { container } = render(
          <StudentRanking
            highlightStudents={mockHighlightStudents}
            attentionStudents={mockAttentionStudents}
          />
        );

        const positionBadges = container.querySelectorAll('.rounded-full.w-5');
        expect(positionBadges.length).toBeGreaterThanOrEqual(6);
      });

      it('should apply additional className', () => {
        const { container } = render(
          <StudentRanking
            highlightStudents={mockHighlightStudents}
            attentionStudents={mockAttentionStudents}
            className="custom-class"
          />
        );

        const wrapper = container.firstChild as HTMLElement;
        expect(wrapper).toHaveClass('custom-class');
      });
    });

    // A row is a button only when the consumer listens to it; the item and
    // the card it sits in travel back, so the consumer can open that student.
    describe('Click handling', () => {
      it('renders static rows without a click handler', () => {
        render(
          <StudentRanking
            highlightStudents={mockHighlightStudents}
            attentionStudents={mockAttentionStudents}
          />
        );

        expect(screen.queryAllByRole('button')).toHaveLength(0);
      });

      it('makes every row a button and reports the student and its card', () => {
        const onStudentClick = jest.fn();
        const highlightWithIds = mockHighlightStudents.map((student) => ({
          ...student,
          id: `ui-${student.position}`,
        }));
        render(
          <StudentRanking
            highlightStudents={highlightWithIds}
            attentionStudents={mockAttentionStudents}
            onStudentClick={onStudentClick}
          />
        );

        expect(screen.getAllByRole('button')).toHaveLength(6);

        fireEvent.click(screen.getByRole('button', { name: /Lucas Almeida/ }));
        expect(onStudentClick).toHaveBeenCalledWith(
          { position: 2, name: 'Lucas Almeida', percentage: 100, id: 'ui-2' },
          'highlight'
        );

        fireEvent.click(screen.getByRole('button', { name: /Juliana Santos/ }));
        expect(onStudentClick).toHaveBeenLastCalledWith(
          { position: 2, name: 'Juliana Santos', percentage: 50 },
          'attention'
        );
      });
    });

    describe('Styles', () => {
      it('should have correct layout classes', () => {
        const { container } = render(
          <StudentRanking
            highlightStudents={mockHighlightStudents}
            attentionStudents={mockAttentionStudents}
          />
        );

        const wrapper = container.firstChild?.firstChild as HTMLElement;
        expect(wrapper).toHaveClass('grid');
        expect(wrapper).toHaveClass('gap-4');
      });

      it('should render highlight cards with gradient green backgrounds by position', () => {
        const { container } = render(
          <StudentRanking
            highlightStudents={mockHighlightStudents}
            attentionStudents={mockAttentionStudents}
          />
        );

        expect(container.querySelector('.bg-success-200')).toBeInTheDocument();
        expect(container.querySelector('.bg-success-100')).toBeInTheDocument();
        expect(
          container.querySelector('.bg-success-background')
        ).toBeInTheDocument();
      });

      it('should render attention cards with gradient red backgrounds by position', () => {
        const { container } = render(
          <StudentRanking
            highlightStudents={mockHighlightStudents}
            attentionStudents={mockAttentionStudents}
          />
        );

        expect(container.querySelector('.bg-error-200')).toBeInTheDocument();
        expect(container.querySelector('.bg-error-100')).toBeInTheDocument();
        expect(
          container.querySelector('.bg-error-background')
        ).toBeInTheDocument();
      });
    });
  });

  describe('RankingCard Component', () => {
    describe('Highlight Variant', () => {
      it('should render with highlight styling', () => {
        const { container } = render(
          <RankingCard
            title="Estudantes em destaque"
            variant="highlight"
            students={mockHighlightStudents}
          />
        );

        const card = container.firstChild as HTMLElement;
        expect(card).toHaveClass('bg-background');
        expect(card).toHaveClass('border-border-50');
        expect(card).toHaveClass('rounded-xl');
      });

      it('should render trophy icon in header', () => {
        const { container } = render(
          <RankingCard
            title="Estudantes em destaque"
            variant="highlight"
            students={mockHighlightStudents}
          />
        );

        const headerBadge = container.querySelector('.bg-indicator-positive');
        expect(headerBadge).toBeInTheDocument();
      });

      it('should render green student cards with gradient by position', () => {
        const { container } = render(
          <RankingCard
            title="Estudantes em destaque"
            variant="highlight"
            students={mockHighlightStudents}
          />
        );

        expect(container.querySelector('.bg-success-200')).toBeInTheDocument();
        expect(container.querySelector('.bg-success-100')).toBeInTheDocument();
        expect(
          container.querySelector('.bg-success-background')
        ).toBeInTheDocument();
      });

      it('should render green percentage badges', () => {
        const { container } = render(
          <RankingCard
            title="Estudantes em destaque"
            variant="highlight"
            students={mockHighlightStudents}
          />
        );

        const greenBadges = container.querySelectorAll('.bg-success-700');
        expect(greenBadges).toHaveLength(3);
      });
    });

    describe('Attention Variant', () => {
      it('should render with attention styling', () => {
        const { container } = render(
          <RankingCard
            title="Estudantes precisando de atenção"
            variant="attention"
            students={mockAttentionStudents}
          />
        );

        const card = container.firstChild as HTMLElement;
        expect(card).toHaveClass('bg-background');
        expect(card).toHaveClass('border-border-50');
        expect(card).toHaveClass('rounded-xl');
      });

      it('should render warning icon in header', () => {
        const { container } = render(
          <RankingCard
            title="Estudantes precisando de atenção"
            variant="attention"
            students={mockAttentionStudents}
          />
        );

        const headerBadge = container.querySelector('.bg-indicator-negative');
        expect(headerBadge).toBeInTheDocument();
      });

      it('should render red student cards with gradient by position', () => {
        const { container } = render(
          <RankingCard
            title="Estudantes precisando de atenção"
            variant="attention"
            students={mockAttentionStudents}
          />
        );

        expect(container.querySelector('.bg-error-200')).toBeInTheDocument();
        expect(container.querySelector('.bg-error-100')).toBeInTheDocument();
        expect(
          container.querySelector('.bg-error-background')
        ).toBeInTheDocument();
      });

      it('should render red percentage badges', () => {
        const { container } = render(
          <RankingCard
            title="Estudantes precisando de atenção"
            variant="attention"
            students={mockAttentionStudents}
          />
        );

        const redBadges = container.querySelectorAll('.bg-indicator-negative');
        expect(redBadges.length).toBeGreaterThanOrEqual(3);
      });
    });

    describe('Student Cards', () => {
      it('should render position number in badge', () => {
        render(
          <RankingCard
            title="Test"
            variant="highlight"
            students={[{ position: 1, name: 'Test Student', percentage: 100 }]}
          />
        );

        const positionBadge = screen.getByText('1');
        expect(positionBadge).toBeInTheDocument();
      });

      it('should render student name', () => {
        render(
          <RankingCard
            title="Test"
            variant="highlight"
            students={[
              { position: 1, name: 'Test Student Name', percentage: 100 },
            ]}
          />
        );

        expect(screen.getByText('Test Student Name')).toBeInTheDocument();
      });

      it('should render percentage with % symbol', () => {
        render(
          <RankingCard
            title="Test"
            variant="highlight"
            students={[{ position: 1, name: 'Test', percentage: 85 }]}
          />
        );

        expect(screen.getByText('85%')).toBeInTheDocument();
      });

      it('should truncate long names', () => {
        const { container } = render(
          <RankingCard
            title="Test"
            variant="highlight"
            students={[
              {
                position: 1,
                name: 'Very Long Student Name That Should Be Truncated',
                percentage: 100,
              },
            ]}
          />
        );

        const nameElement = container.querySelector('.truncate');
        expect(nameElement).toBeInTheDocument();
      });
    });

    describe('Icons', () => {
      it('should render TrendUp icon for highlight variant', () => {
        const { container } = render(
          <RankingCard
            title="Test"
            variant="highlight"
            students={[{ position: 1, name: 'Test', percentage: 100 }]}
          />
        );

        const svgElements = container.querySelectorAll('svg');
        expect(svgElements.length).toBeGreaterThanOrEqual(2);
      });

      it('should render TrendDown icon for attention variant', () => {
        const { container } = render(
          <RankingCard
            title="Test"
            variant="attention"
            students={[{ position: 1, name: 'Test', percentage: 40 }]}
          />
        );

        const svgElements = container.querySelectorAll('svg');
        expect(svgElements.length).toBeGreaterThanOrEqual(2);
      });
    });

    describe('Edge Cases', () => {
      it('should handle empty students array', () => {
        const { container } = render(
          <RankingCard title="Test" variant="highlight" students={[]} />
        );

        expect(screen.getByText('Test')).toBeInTheDocument();
        const studentCards = container.querySelectorAll('.bg-success-200');
        expect(studentCards).toHaveLength(0);
      });

      it('should handle single student', () => {
        render(
          <RankingCard
            title="Test"
            variant="highlight"
            students={[{ position: 1, name: 'Only Student', percentage: 100 }]}
          />
        );

        expect(screen.getByText('Only Student')).toBeInTheDocument();
        expect(screen.getByText('100%')).toBeInTheDocument();
      });

      it('should handle five students', () => {
        const fiveStudents = [
          { position: 1, name: 'Student 1', percentage: 100 },
          { position: 2, name: 'Student 2', percentage: 95 },
          { position: 3, name: 'Student 3', percentage: 90 },
          { position: 4, name: 'Student 4', percentage: 85 },
          { position: 5, name: 'Student 5', percentage: 80 },
        ];

        render(
          <RankingCard
            title="Test"
            variant="highlight"
            students={fiveStudents}
          />
        );

        fiveStudents.forEach((student) => {
          expect(screen.getByText(student.name)).toBeInTheDocument();
        });
      });

      it('should handle 0% percentage', () => {
        render(
          <RankingCard
            title="Test"
            variant="attention"
            students={[{ position: 1, name: 'Zero Student', percentage: 0 }]}
          />
        );

        expect(screen.getByText('0%')).toBeInTheDocument();
      });

      it('should apply custom className', () => {
        const { container } = render(
          <RankingCard
            title="Test"
            variant="highlight"
            students={mockHighlightStudents}
            className="my-custom-class"
          />
        );

        const card = container.firstChild as HTMLElement;
        expect(card).toHaveClass('my-custom-class');
      });
    });
  });

  describe('Accessibility', () => {
    it('should use semantic heading for title', () => {
      render(
        <StudentRanking
          highlightStudents={mockHighlightStudents}
          attentionStudents={mockAttentionStudents}
        />
      );

      const headings = screen.getAllByRole('heading', { level: 3 });
      expect(headings).toHaveLength(2);
    });

    it('renders each card as an ordered list with the position spelled out', () => {
      render(
        <StudentRanking
          highlightStudents={mockHighlightStudents}
          attentionStudents={mockAttentionStudents}
        />
      );

      const lists = screen.getAllByRole('list');
      expect(lists).toHaveLength(2);
      expect(lists[0].tagName).toBe('OL');
      const items = within(lists[0]).getAllByRole('listitem');
      expect(items).toHaveLength(3);
      expect(within(items[0]).getByText('Posição 1:')).toHaveClass('sr-only');
      // The visual number is hidden so it is not read twice
      expect(within(items[0]).getByText('1')).toHaveAttribute(
        'aria-hidden',
        'true'
      );
      expect(within(items[0]).getByText('Desempenho')).toHaveClass('sr-only');
      expect(within(items[0]).getByText('Valentina Ribeiro').tagName).toBe(
        'SPAN'
      );
    });

    it('renders no list when the card is empty', () => {
      render(<RankingCard title="Vazio" variant="highlight" students={[]} />);

      expect(screen.queryByRole('list')).not.toBeInTheDocument();
    });

    it('names clickable rows with the student data and the action', () => {
      render(
        <StudentRanking
          highlightStudents={mockHighlightStudents}
          attentionStudents={mockAttentionStudents}
          onStudentClick={jest.fn()}
        />
      );

      expect(
        screen.getByRole('button', {
          name: 'Posição 1: Valentina Ribeiro Desempenho 100% Ver detalhes',
        })
      ).toBeInTheDocument();
      // No paragraph inside a button
      for (const button of screen.getAllByRole('button')) {
        expect(button.querySelector('p')).toBeNull();
      }
    });

    it('should have readable text content', () => {
      render(
        <StudentRanking
          highlightStudents={mockHighlightStudents}
          attentionStudents={mockAttentionStudents}
        />
      );

      mockHighlightStudents.forEach((student) => {
        expect(screen.getByText(student.name)).toBeVisible();
      });

      mockAttentionStudents.forEach((student) => {
        expect(screen.getByText(student.name)).toBeVisible();
      });
    });
  });
});

describe('RankingCard slots', () => {
  const students = [
    { position: 1, name: 'Ana', percentage: 95 },
    { position: 2, name: 'Bia', percentage: 90 },
  ];

  it('draws a row’s own badge in place of the percentage', () => {
    render(
      <RankingCard
        title="Estudantes em destaque"
        variant="highlight"
        students={[{ ...students[0], badge: <span>Nota 9,5</span> }]}
      />
    );

    expect(screen.getByText('Nota 9,5')).toBeInTheDocument();
    expect(screen.queryByText('95%')).not.toBeInTheDocument();
  });

  it('keeps the percentage on the rows without a badge', () => {
    render(
      <RankingCard
        title="Estudantes em destaque"
        variant="highlight"
        students={students}
      />
    );

    expect(screen.getByText('95%')).toBeInTheDocument();
  });

  it('takes a header icon, and a footer under the list', () => {
    render(
      <RankingCard
        title="Estudantes em destaque"
        variant="highlight"
        students={students}
        headerIcon={<span data-testid="medal" />}
        footer={<button type="button">Baixar lista completa</button>}
      />
    );

    expect(screen.getByTestId('medal')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Baixar lista completa' })
    ).toBeInTheDocument();
  });

  it('puts a header action beside the icon badge', () => {
    render(
      <RankingCard
        title="Estudantes em destaque"
        variant="highlight"
        students={students}
        headerAction={<button type="button">Criar plano</button>}
      />
    );

    expect(
      screen.getByRole('button', { name: 'Criar plano' })
    ).toBeInTheDocument();
  });

  it('keeps the header as it always was without an action, the badge beside the title', () => {
    const { rerender } = render(
      <RankingCard
        title="Estudantes precisando de atenção"
        variant="attention"
        students={students}
      />
    );
    const header = () =>
      screen.getByRole('heading', { name: 'Estudantes precisando de atenção' })
        .parentElement as HTMLElement;
    expect(header()).toHaveClass('h-6');
    expect(header().children).toHaveLength(2);

    // An action that answers nothing changes nothing either
    rerender(
      <RankingCard
        title="Estudantes precisando de atenção"
        variant="attention"
        students={students}
        headerAction={null}
      />
    );
    expect(header()).toHaveClass('h-6');

    // With one, the header grows with a wrapped title, the badge still beside it
    rerender(
      <RankingCard
        title="Estudantes precisando de atenção"
        variant="attention"
        students={students}
        headerAction={<button type="button">Criar plano</button>}
      />
    );
    expect(header()).toHaveClass('min-h-6');
    expect(header()).not.toHaveClass('flex-wrap');
    expect(
      screen.getByRole('button', { name: 'Criar plano' }).nextElementSibling
    ).not.toBeNull();
  });

  it('asks the ranking for each card its own header action', () => {
    render(
      <StudentRanking
        highlightStudents={students}
        attentionStudents={students}
        renderHeaderAction={(variant) => (
          <button type="button">Criar plano ({variant})</button>
        )}
      />
    );

    expect(
      screen.getByRole('button', { name: 'Criar plano (highlight)' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Criar plano (attention)' })
    ).toBeInTheDocument();
  });

  it('says so when there is nobody to rank', () => {
    render(
      <RankingCard
        title="Estudantes em destaque"
        variant="highlight"
        students={[]}
        emptyText="Nenhum estudante finalizou o simulado."
      />
    );

    expect(
      screen.getByText('Nenhum estudante finalizou o simulado.')
    ).toBeInTheDocument();
  });
});
