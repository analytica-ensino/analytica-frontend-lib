import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ModeToggleReadingFluency } from './ModeToggleReadingFluency';

const OPTIONS = [
  { value: 'ler', label: 'Ler', icon: <svg data-testid="icon-ler" /> },
  { value: 'contar', label: 'Contar', icon: <svg data-testid="icon-contar" /> },
] as const;

const renderToggle = (
  props: Partial<Parameters<typeof ModeToggleReadingFluency>[0]> = {}
) => {
  const onChange = jest.fn();
  render(
    <ModeToggleReadingFluency
      aria-label="Modo do Papolê"
      options={OPTIONS}
      value="ler"
      onChange={onChange}
      {...props}
    />
  );
  return { onChange };
};

describe('ModeToggleReadingFluency', () => {
  it('renders a named radiogroup with one radio per mode', () => {
    renderToggle();

    const group = screen.getByRole('radiogroup', { name: 'Modo do Papolê' });
    expect(group).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(2);
    expect(screen.getByRole('radio', { name: 'Ler' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Contar' })).toBeInTheDocument();
    expect(screen.getByTestId('icon-ler')).toBeInTheDocument();
    expect(screen.getByTestId('icon-contar')).toBeInTheDocument();
  });

  it('marks only the selected mode as checked and paints it', () => {
    renderToggle({ value: 'contar' });

    const ler = screen.getByRole('radio', { name: 'Ler' });
    const contar = screen.getByRole('radio', { name: 'Contar' });
    expect(contar).toHaveAttribute('aria-checked', 'true');
    expect(ler).toHaveAttribute('aria-checked', 'false');
    expect(contar).toHaveClass('bg-secondary-400');
    expect(ler).toHaveClass('bg-secondary-500');
  });

  it('keeps only the selected mode in the Tab order (roving tabindex)', () => {
    renderToggle({ value: 'ler' });

    expect(screen.getByRole('radio', { name: 'Ler' })).toHaveAttribute(
      'tabindex',
      '0'
    );
    expect(screen.getByRole('radio', { name: 'Contar' })).toHaveAttribute(
      'tabindex',
      '-1'
    );
  });

  it('calls onChange with the clicked mode', () => {
    const { onChange } = renderToggle();

    fireEvent.click(screen.getByRole('radio', { name: 'Contar' }));

    expect(onChange).toHaveBeenCalledWith('contar');
  });

  it('moves the selection and the focus with the arrow keys, wrapping around', () => {
    const { onChange } = renderToggle({ value: 'contar' });
    const contar = screen.getByRole('radio', { name: 'Contar' });
    const ler = screen.getByRole('radio', { name: 'Ler' });

    fireEvent.keyDown(contar, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('ler');
    expect(ler).toHaveFocus();

    fireEvent.keyDown(contar, { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith('ler');

    fireEvent.keyDown(contar, { key: 'ArrowUp' });
    fireEvent.keyDown(contar, { key: 'ArrowDown' });
    expect(onChange).toHaveBeenCalledTimes(4);
  });

  it('ignores keys that are not arrows', () => {
    const { onChange } = renderToggle();

    fireEvent.keyDown(screen.getByRole('radio', { name: 'Ler' }), {
      key: 'Enter',
    });

    expect(onChange).not.toHaveBeenCalled();
  });

  it('shows only the icons, the label naming each mode (AE-3391)', () => {
    renderToggle();

    const ler = screen.getByRole('radio', { name: 'Ler' });
    expect(ler).toHaveTextContent('');
    expect(ler).toHaveAttribute('title', 'Ler');
    expect(screen.queryByText('Ler')).not.toBeInTheDocument();
  });

  it('uses the inline layout, 48px circles, by default', () => {
    renderToggle();

    expect(screen.getByRole('radiogroup')).toHaveClass(
      'rounded-full',
      'bg-secondary-500',
      'gap-2.5'
    );
    expect(screen.getByRole('radio', { name: 'Ler' })).toHaveClass(
      'size-12',
      'rounded-full'
    );
  });

  it('uses 58px circles and the 3D edge in the stacked layout, as wide as its modes', () => {
    renderToggle({ layout: 'stacked' });

    const group = screen.getByRole('radiogroup');
    expect(group).not.toHaveClass('w-[214px]');
    expect(group.className).toContain('inset_0px_-4px_0px_0px_#38A65C');
    expect(screen.getByRole('radio', { name: 'Ler' })).toHaveClass(
      'size-[58px]',
      'rounded-full'
    );
  });

  it('forwards className to the group', () => {
    renderToggle({ className: 'custom-class' });

    expect(screen.getByRole('radiogroup')).toHaveClass('custom-class');
  });
});
