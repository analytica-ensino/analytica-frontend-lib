import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { SimpleBarChart, type SimpleBarChartDataItem } from './SimpleBarChart';

// ─── Mock data ────────────────────────────────────────────────

const mockData: SimpleBarChartDataItem[] = [
  { label: 'SEG', value: 150 },
  { label: 'TER', value: 200 },
  { label: 'QUA', value: 100 },
  { label: 'QUI', value: 175 },
  { label: 'SEX', value: 125 },
];

const mockDataWithZeros: SimpleBarChartDataItem[] = [
  { label: 'SEG', value: 0 },
  { label: 'TER', value: 0 },
  { label: 'QUA', value: 0 },
];

const mockDataSingleItem: SimpleBarChartDataItem[] = [
  { label: 'Total', value: 500 },
];

describe('SimpleBarChart', () => {
  describe('Rendering', () => {
    it('puts a header action at the right of the title', () => {
      render(
        <SimpleBarChart
          data={mockData}
          title="Escolas sem nenhum acesso por período"
          headerAction={<button type="button">Criar plano</button>}
        />
      );

      const button = screen.getByRole('button', { name: 'Criar plano' });
      expect(button.parentElement).toHaveClass('justify-between');
    });

    it('keeps the header as it always was without an action', () => {
      render(<SimpleBarChart data={mockData} title="Escolas" />);

      const heading = screen.getByRole('heading', { name: 'Escolas' });
      // The title column sits straight in the card, as before
      expect(heading.parentElement?.parentElement).toHaveClass('rounded-xl');
    });

    it('should render chart title', () => {
      render(
        <SimpleBarChart
          data={mockData}
          title="Quantidade de acessos por período"
        />
      );

      expect(
        screen.getByText('Quantidade de acessos por período')
      ).toBeInTheDocument();
    });

    it('should render all data labels', () => {
      render(<SimpleBarChart data={mockData} title="Test Chart" />);

      expect(screen.getByTestId('label-SEG')).toBeInTheDocument();
      expect(screen.getByTestId('label-TER')).toBeInTheDocument();
      expect(screen.getByTestId('label-QUA')).toBeInTheDocument();
      expect(screen.getByTestId('label-QUI')).toBeInTheDocument();
      expect(screen.getByTestId('label-SEX')).toBeInTheDocument();
    });

    it('should render bars for items with positive values', () => {
      render(<SimpleBarChart data={mockData} title="Test Chart" />);

      expect(screen.getByTestId('bar-SEG')).toBeInTheDocument();
      expect(screen.getByTestId('bar-TER')).toBeInTheDocument();
      expect(screen.getByTestId('bar-QUA')).toBeInTheDocument();
    });

    it('should not render bars for items with zero values', () => {
      render(<SimpleBarChart data={mockDataWithZeros} title="Test Chart" />);

      expect(screen.queryByTestId('bar-SEG')).not.toBeInTheDocument();
      expect(screen.queryByTestId('bar-TER')).not.toBeInTheDocument();
      expect(screen.queryByTestId('bar-QUA')).not.toBeInTheDocument();
    });

    it('should render Y-axis ticks', () => {
      render(<SimpleBarChart data={mockData} title="Test Chart" />);

      // Y-axis should show tick values including 0
      expect(screen.getByText('0')).toBeInTheDocument();
    });

    it('should render with single data item', () => {
      render(
        <SimpleBarChart data={mockDataSingleItem} title="Single Item Chart" />
      );

      expect(screen.getByTestId('label-Total')).toBeInTheDocument();
      expect(screen.getByTestId('bar-Total')).toBeInTheDocument();
    });
  });

  describe('Styling', () => {
    it('should apply default bar color', () => {
      render(<SimpleBarChart data={mockData} title="Test Chart" />);

      const bar = screen.getByTestId('bar-SEG');
      expect(bar).toHaveClass('bg-info-500');
    });

    it('should apply custom bar color', () => {
      render(
        <SimpleBarChart
          data={mockData}
          title="Test Chart"
          barColor="bg-success-500"
        />
      );

      const bar = screen.getByTestId('bar-SEG');
      expect(bar).toHaveClass('bg-success-500');
    });

    it('should apply custom className', () => {
      const { container } = render(
        <SimpleBarChart
          data={mockData}
          title="Test Chart"
          className="custom-class"
        />
      );

      const chartContainer = container.firstChild;
      expect(chartContainer).toHaveClass('custom-class');
    });

    it('should apply default container styles', () => {
      const { container } = render(
        <SimpleBarChart data={mockData} title="Test Chart" />
      );

      const chartContainer = container.firstChild;
      expect(chartContainer).toHaveClass('flex');
      expect(chartContainer).toHaveClass('flex-col');
      expect(chartContainer).toHaveClass('rounded-xl');
    });
  });

  describe('Chart height', () => {
    it('should use default chart height', () => {
      render(<SimpleBarChart data={mockData} title="Test Chart" />);

      // Check that chart area exists with default height
      const bar = screen.getByTestId('bar-SEG');
      expect(bar.parentElement).toHaveStyle({ height: '180px' });
    });

    it('should apply custom chart height', () => {
      render(
        <SimpleBarChart data={mockData} title="Test Chart" chartHeight={250} />
      );

      const bar = screen.getByTestId('bar-SEG');
      expect(bar.parentElement).toHaveStyle({ height: '250px' });
    });
  });

  describe('Accessibility', () => {
    it('exposes the plot as an image named by the title and described by the data table', () => {
      render(<SimpleBarChart data={mockData} title="Acessos por dia" />);

      const chart = screen.getByRole('img', { name: 'Acessos por dia' });
      const table = screen.getByRole('table', {
        name: 'Dados do gráfico: Acessos por dia',
      });
      expect(chart).toHaveAttribute('aria-describedby', table.id);
      expect(
        within(table).getByRole('rowheader', { name: 'SEG' })
      ).toBeTruthy();
      expect(within(table).getByRole('cell', { name: '150' })).toBeTruthy();
    });

    it('uses formatTooltip text as the table value', () => {
      render(
        <SimpleBarChart
          data={[{ label: '2 a 4', value: 24845 }]}
          title="Faixas"
          formatTooltip={(item) => `Média de ${item.label}: ${item.value}`}
        />
      );
      const table = screen.getByRole('table');
      expect(
        within(table).getByRole('cell', { name: 'Média de 2 a 4: 24845' })
      ).toBeTruthy();
    });

    it('should not set aria-label on role-less bars', () => {
      render(<SimpleBarChart data={mockData} title="Test Chart" />);

      expect(screen.getByTestId('bar-SEG')).not.toHaveAttribute('aria-label');
    });

    it('should have aria-hidden on Y-axis', () => {
      const { container } = render(
        <SimpleBarChart data={mockData} title="Test Chart" />
      );

      const yAxis = container.querySelector('[aria-hidden="true"]');
      expect(yAxis).toBeInTheDocument();
    });
  });

  describe('Edge cases', () => {
    it('should handle empty data array', () => {
      render(<SimpleBarChart data={[]} title="Empty Chart" />);

      expect(screen.getByText('Empty Chart')).toBeInTheDocument();
      expect(screen.getByText('0')).toBeInTheDocument();
    });

    it('should handle all zero values', () => {
      render(
        <SimpleBarChart data={mockDataWithZeros} title="Zero Values Chart" />
      );

      expect(screen.getByText('Zero Values Chart')).toBeInTheDocument();
      // Should still render labels
      expect(screen.getByTestId('label-SEG')).toBeInTheDocument();
    });

    it('should handle very large values', () => {
      const largeData: SimpleBarChartDataItem[] = [
        { label: 'A', value: 1000000 },
        { label: 'B', value: 500000 },
      ];

      render(<SimpleBarChart data={largeData} title="Large Values Chart" />);

      expect(screen.getByTestId('bar-A')).toBeInTheDocument();
      expect(screen.getByTestId('bar-B')).toBeInTheDocument();
    });
  });

  describe('Props spreading', () => {
    it('should spread additional HTML attributes', () => {
      render(
        <SimpleBarChart
          data={mockData}
          title="Test Chart"
          data-testid="custom-chart"
          id="chart-1"
        />
      );

      const chart = screen.getByTestId('custom-chart');
      expect(chart).toHaveAttribute('id', 'chart-1');
    });
  });

  describe('Tooltip', () => {
    it('opens the balloon in a portal, on one line', async () => {
      const user = userEvent.setup();
      render(
        <SimpleBarChart
          data={[{ label: '4 a 6', value: 670 }]}
          title="Estudantes por faixa de nota"
        />
      );

      await user.hover(screen.getByTestId('bar-4 a 6'));

      const balloon = screen.getByRole('tooltip');
      expect(balloon).toHaveTextContent('4 a 6: 670');
      // A column of this chart is a fifth of a card wide; in place, the
      // balloon was bounded by it and broke over three lines.
      expect(balloon.parentElement).toBe(document.body);
      // `w-max` sizes it to its one line; only a text past the cap wraps
      expect(balloon).toHaveClass('w-max');
    });

    it('lets the caller write the balloon, when "rótulo: valor" is not enough', async () => {
      const user = userEvent.setup();
      render(
        <SimpleBarChart
          data={[{ label: '2 a 4', value: 24845 }]}
          title="Estudantes por faixa de nota"
          formatTooltip={(item) =>
            `Média de ${item.label}: ${item.value.toLocaleString('pt-BR')} estudantes`
          }
        />
      );

      await user.hover(screen.getByTestId('bar-2 a 4'));

      // O eixo só comporta "2 a 4"; o balão é onde a barra se explica — e
      // onde o número ganha separador de milhar.
      expect(screen.getByRole('tooltip')).toHaveTextContent(
        'Média de 2 a 4: 24.845 estudantes'
      );
    });

    it('has no balloon for a bar with nothing in it', async () => {
      const user = userEvent.setup();
      render(
        <SimpleBarChart
          data={[{ label: '0 a 2', value: 0 }]}
          title="Estudantes por faixa de nota"
        />
      );

      await user.hover(screen.getByTestId('label-0 a 2'));

      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });
  });

  describe('Subtitle', () => {
    it('writes a gray line under the title', () => {
      render(
        <SimpleBarChart
          data={[{ label: '0 a 2', value: 3 }]}
          title="Estudantes por faixa de nota"
          subtitle="200 estudantes"
        />
      );

      expect(screen.getByText('200 estudantes')).toHaveClass('text-text-600');
    });

    it('has no line without one', () => {
      render(
        <SimpleBarChart
          data={[{ label: '0 a 2', value: 3 }]}
          title="Estudantes por faixa de nota"
        />
      );

      const heading = screen.getByRole('heading', {
        name: 'Estudantes por faixa de nota',
      });
      expect(heading.nextElementSibling).toBeNull();
    });
  });
});
