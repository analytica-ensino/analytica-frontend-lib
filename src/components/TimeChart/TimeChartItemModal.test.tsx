import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { TimeChartItemModal } from './TimeChartItemModal';

const baseProps = {
  isOpen: true,
  onClose: jest.fn(),
  title: 'Simulados',
  infoText:
    'Os dados de simulados representam todos os tipos de simulados realizados.',
  totalLabel: 'Total de simulados realizados',
  totalValue: '16.778',
  reachText: '32 NREs • 124 escolas • 134 turmas • 134 estudantes',
  summary:
    'Os simulados ocuparam 15% das horas na plataforma pelos estudantes. O que dá 1.726 horas.',
  percentage: 15,
  colorClass: 'bg-warning-300',
};

describe('TimeChartItemModal', () => {
  it('shows the title, the info, the total with its reach and the sentence', () => {
    render(<TimeChartItemModal {...baseProps} />);

    expect(screen.getByText('Simulados')).toBeInTheDocument();
    expect(screen.getByText(baseProps.infoText)).toBeInTheDocument();
    expect(
      screen.getByText('Total de simulados realizados')
    ).toBeInTheDocument();
    expect(screen.getByTestId('time-chart-item-total')).toHaveTextContent(
      '16.778'
    );
    expect(screen.getByTestId('time-chart-item-reach')).toHaveTextContent(
      '32 NREs • 124 escolas • 134 turmas • 134 estudantes'
    );
    expect(
      screen.getByRole('heading', { level: 3, name: baseProps.summary })
    ).toBeInTheDocument();
  });

  it('draws the slice alone, labelled with its rounded share', () => {
    render(<TimeChartItemModal {...baseProps} percentage={14.6} />);

    const pie = screen.getByTestId('time-chart-item-pie');
    expect(pie.querySelector('path')).not.toBeNull();
    expect(pie).toHaveTextContent('15%');
  });

  it('fills the whole pie at 100% and leaves it gray at 0%', () => {
    const { rerender } = render(
      <TimeChartItemModal {...baseProps} percentage={100} />
    );
    let pie = screen.getByTestId('time-chart-item-pie');
    expect(pie.querySelectorAll('circle')).toHaveLength(2);
    expect(pie).toHaveTextContent('100%');

    rerender(<TimeChartItemModal {...baseProps} percentage={0} />);
    pie = screen.getByTestId('time-chart-item-pie');
    expect(pie.querySelector('path')).toBeNull();
    expect(pie.querySelector('text')).toBeNull();
  });

  it('lists the breakdown under its title only when there are rows', () => {
    const { rerender } = render(
      <TimeChartItemModal
        {...baseProps}
        breakdownTitle="Porcentagem de ocupação de horas por tipo de simulados"
        breakdown={[
          {
            key: 'ENEM',
            label: 'Simulados tipo enem (6% - 1.616 horas)',
            colorClass: 'bg-warning-300',
          },
          {
            key: 'PROVA',
            label: 'Simulados tipo prova (3% - 1.145 horas)',
            colorClass: 'bg-warning-300',
          },
        ]}
      />
    );

    expect(
      screen.getByRole('heading', {
        level: 4,
        name: 'Porcentagem de ocupação de horas por tipo de simulados',
      })
    ).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(
      screen.getByText('Simulados tipo enem (6% - 1.616 horas)')
    ).toBeInTheDocument();

    rerender(
      <TimeChartItemModal
        {...baseProps}
        breakdownTitle="Porcentagem de ocupação de horas por tipo de simulados"
        breakdown={[]}
      />
    );
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.queryByRole('heading', { level: 4 })).toBeNull();
  });

  it('holds the total behind a skeleton while loading', () => {
    render(<TimeChartItemModal {...baseProps} loading />);

    expect(screen.getByTestId('time-chart-item-loading')).toBeInTheDocument();
    expect(screen.queryByTestId('time-chart-item-total')).toBeNull();
    expect(screen.getByText(baseProps.summary)).toBeInTheDocument();
  });

  it('says why the total is missing when it could not be fetched', () => {
    render(
      <TimeChartItemModal
        {...baseProps}
        errorMessage="Não foi possível carregar os dados."
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não foi possível carregar os dados.'
    );
    expect(screen.queryByTestId('time-chart-item-total')).toBeNull();
  });
});
