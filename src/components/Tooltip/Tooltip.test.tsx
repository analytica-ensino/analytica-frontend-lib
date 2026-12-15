import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import Tooltip from './Tooltip';

describe('Tooltip', () => {
  describe('Basic rendering', () => {
    it('renders children correctly', () => {
      render(
        <Tooltip content="Tooltip text">
          <button>Hover me</button>
        </Tooltip>
      );
      expect(screen.getByText('Hover me')).toBeInTheDocument();
    });

    it('renders tooltip content in DOM (hidden by CSS)', () => {
      render(
        <Tooltip content="Tooltip text">
          <button>Hover me</button>
        </Tooltip>
      );
      // Tooltip is always in DOM but hidden via CSS classes
      const tooltip = screen.getByRole('tooltip');
      expect(tooltip).toBeInTheDocument();
      expect(tooltip).toHaveClass('opacity-0', 'invisible');
    });

    it('renders with custom className on wrapper', () => {
      render(
        <Tooltip content="Tooltip text" className="custom-wrapper-class">
          <button>Hover me</button>
        </Tooltip>
      );
      const wrapper = screen.getByText('Hover me').parentElement;
      expect(wrapper).toHaveClass('custom-wrapper-class');
    });

    it('renders tooltip text content', () => {
      render(
        <Tooltip content="Tooltip text">
          <button>Hover me</button>
        </Tooltip>
      );
      expect(screen.getByText('Tooltip text')).toBeInTheDocument();
    });
  });

  describe('Disabled prop', () => {
    it('does not render tooltip wrapper when disabled is true', () => {
      render(
        <Tooltip content="Tooltip text" disabled>
          <button>Hover me</button>
        </Tooltip>
      );

      // When disabled, only children are rendered (no wrapper)
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      expect(screen.getByText('Hover me')).toBeInTheDocument();
    });

    it('renders children directly without wrapper when disabled', () => {
      render(
        <Tooltip content="Tooltip text" disabled>
          <button>Hover me</button>
        </Tooltip>
      );

      const button = screen.getByText('Hover me');
      // Parent should not be the tooltip wrapper div
      expect(button.parentElement?.classList.contains('group/tooltip')).toBe(
        false
      );
    });

    it('renders tooltip when disabled is false', () => {
      render(
        <Tooltip content="Tooltip text" disabled={false}>
          <button>Hover me</button>
        </Tooltip>
      );

      expect(screen.getByRole('tooltip')).toBeInTheDocument();
    });

    it('opens on hover once enabled after starting disabled (portal)', () => {
      const { rerender } = render(
        <Tooltip content="Tooltip text" disabled usePortal>
          <span>Hover me</span>
        </Tooltip>
      );
      rerender(
        <Tooltip content="Tooltip text" usePortal>
          <span>Hover me</span>
        </Tooltip>
      );

      fireEvent.mouseEnter(
        screen.getByText('Hover me').parentElement as HTMLElement
      );
      expect(screen.getByRole('tooltip')).toHaveTextContent('Tooltip text');
    });

    it('closes with Escape once enabled after starting disabled (CSS)', () => {
      const { rerender, container } = render(
        <Tooltip content="Tooltip text" disabled>
          <span>Hover me</span>
        </Tooltip>
      );
      rerender(
        <Tooltip content="Tooltip text">
          <span>Hover me</span>
        </Tooltip>
      );

      fireEvent.mouseEnter(container.firstChild as HTMLElement);
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(screen.getByRole('tooltip')).toHaveClass('!invisible');
    });

    it('does not reopen by itself when enabled again after the pointer left', () => {
      const { rerender } = render(
        <Tooltip content="Tooltip text" usePortal>
          <span>Hover me</span>
        </Tooltip>
      );
      const trigger = screen.getByText('Hover me').parentElement as HTMLElement;
      fireEvent.mouseEnter(trigger);
      expect(screen.getByRole('tooltip')).toBeInTheDocument();
      fireEvent.mouseLeave(trigger);
      fireEvent.mouseOut(trigger);

      rerender(
        <Tooltip content="Tooltip text" disabled usePortal>
          <span>Hover me</span>
        </Tooltip>
      );
      rerender(
        <Tooltip content="Tooltip text" usePortal>
          <span>Hover me</span>
        </Tooltip>
      );
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });
  });

  describe('Position variants', () => {
    it('applies top position classes by default', () => {
      render(
        <Tooltip content="Tooltip text">
          <button>Hover me</button>
        </Tooltip>
      );

      const tooltip = screen.getByRole('tooltip');
      expect(tooltip).toHaveClass('bottom-full');
      expect(tooltip).toHaveClass('mb-2');
    });

    it('applies top position classes when position=top', () => {
      render(
        <Tooltip content="Tooltip text" position="top">
          <button>Hover me</button>
        </Tooltip>
      );

      const tooltip = screen.getByRole('tooltip');
      expect(tooltip).toHaveClass('bottom-full');
      expect(tooltip).toHaveClass('mb-2');
    });

    it('applies bottom position classes when position=bottom', () => {
      render(
        <Tooltip content="Tooltip text" position="bottom">
          <button>Hover me</button>
        </Tooltip>
      );

      const tooltip = screen.getByRole('tooltip');
      expect(tooltip).toHaveClass('top-full');
      expect(tooltip).toHaveClass('mt-2');
    });

    it('applies left position classes when position=left', () => {
      render(
        <Tooltip content="Tooltip text" position="left">
          <button>Hover me</button>
        </Tooltip>
      );

      const tooltip = screen.getByRole('tooltip');
      expect(tooltip).toHaveClass('right-full');
      expect(tooltip).toHaveClass('mr-2');
    });

    it('applies right position classes when position=right', () => {
      render(
        <Tooltip content="Tooltip text" position="right">
          <button>Hover me</button>
        </Tooltip>
      );

      const tooltip = screen.getByRole('tooltip');
      expect(tooltip).toHaveClass('left-full');
      expect(tooltip).toHaveClass('ml-2');
    });
  });

  describe('Accessibility', () => {
    it('has correct role="tooltip" for accessibility', () => {
      render(
        <Tooltip content="Tooltip text">
          <button>Hover me</button>
        </Tooltip>
      );

      expect(screen.getByRole('tooltip')).toBeInTheDocument();
    });

    it('tooltip content is accessible to assistive technologies', () => {
      render(
        <Tooltip content="Help information">
          <button>Help</button>
        </Tooltip>
      );

      const tooltip = screen.getByRole('tooltip');
      expect(tooltip).toHaveTextContent('Help information');
    });
  });

  describe('Custom content', () => {
    it('renders ReactNode content', () => {
      render(
        <Tooltip
          content={
            <div data-testid="custom-content">
              <strong>Bold text</strong>
              <span>Regular text</span>
            </div>
          }
        >
          <button>Hover me</button>
        </Tooltip>
      );

      expect(screen.getByTestId('custom-content')).toBeInTheDocument();
      expect(screen.getByText('Bold text')).toBeInTheDocument();
      expect(screen.getByText('Regular text')).toBeInTheDocument();
    });

    it('applies custom contentClassName to tooltip', () => {
      render(
        <Tooltip content="Tooltip text" contentClassName="custom-tooltip-class">
          <button>Hover me</button>
        </Tooltip>
      );

      const tooltip = screen.getByRole('tooltip');
      expect(tooltip).toHaveClass('custom-tooltip-class');
    });
  });

  describe('Styling', () => {
    it('applies base tooltip styling classes', () => {
      render(
        <Tooltip content="Tooltip text">
          <button>Hover me</button>
        </Tooltip>
      );

      const tooltip = screen.getByRole('tooltip');
      expect(tooltip).toHaveClass('absolute');
      expect(tooltip).toHaveClass('z-50');
      expect(tooltip).toHaveClass('w-max');
      expect(tooltip).toHaveClass('whitespace-normal');
      expect(tooltip).toHaveClass('max-w-[min(20rem,calc(100vw-1rem))]');
      expect(tooltip).toHaveClass('px-4');
      expect(tooltip).toHaveClass('py-2');
      expect(tooltip).toHaveClass('rounded-lg');
      expect(tooltip).toHaveClass('bg-background-dark');
      expect(tooltip).toHaveClass('text-white');
      expect(tooltip).toHaveClass('text-sm');
      expect(tooltip).toHaveClass('font-medium');
      expect(tooltip).toHaveClass(
        'shadow-[0px_3px_10px_0px_rgba(38,38,38,0.2)]'
      );
    });

    it('applies CSS hover classes for visibility', () => {
      render(
        <Tooltip content="Tooltip text">
          <button>Hover me</button>
        </Tooltip>
      );

      const tooltip = screen.getByRole('tooltip');
      // Hidden by default
      expect(tooltip).toHaveClass('opacity-0');
      expect(tooltip).toHaveClass('invisible');
      // Has hover classes for visibility
      expect(tooltip).toHaveClass('group-hover/tooltip:opacity-100');
      expect(tooltip).toHaveClass('group-hover/tooltip:visible');
    });

    it('applies CSS focus-within classes for accessibility', () => {
      render(
        <Tooltip content="Tooltip text">
          <button>Hover me</button>
        </Tooltip>
      );

      const tooltip = screen.getByRole('tooltip');
      expect(tooltip).toHaveClass('group-focus-within/tooltip:opacity-100');
      expect(tooltip).toHaveClass('group-focus-within/tooltip:visible');
    });

    it('applies transition classes', () => {
      render(
        <Tooltip content="Tooltip text">
          <button>Hover me</button>
        </Tooltip>
      );

      const tooltip = screen.getByRole('tooltip');
      expect(tooltip).toHaveClass('transition-opacity');
      expect(tooltip).toHaveClass('duration-150');
    });
  });

  describe('Wrapper element', () => {
    it('applies relative, inline-flex and group classes to wrapper', () => {
      render(
        <Tooltip content="Tooltip text">
          <button>Hover me</button>
        </Tooltip>
      );

      const wrapper = screen.getByText('Hover me').parentElement!;
      expect(wrapper).toHaveClass('relative');
      expect(wrapper).toHaveClass('inline-flex');
      expect(wrapper).toHaveClass('group/tooltip');
    });

    it('uses div element for wrapper', () => {
      render(
        <Tooltip content="Tooltip text">
          <span>Info icon</span>
        </Tooltip>
      );

      const wrapper = screen.getByText('Info icon').parentElement!;
      expect(wrapper.tagName.toLowerCase()).toBe('div');
    });
  });

  describe('Edge cases', () => {
    it('handles empty string content', () => {
      render(
        <Tooltip content="">
          <button>Hover me</button>
        </Tooltip>
      );

      expect(screen.getByRole('tooltip')).toBeInTheDocument();
    });

    it('renders correctly with complex children', () => {
      render(
        <Tooltip content="Tooltip text">
          <div>
            <span>Nested</span>
            <strong>Content</strong>
          </div>
        </Tooltip>
      );

      expect(screen.getByText('Nested')).toBeInTheDocument();
      expect(screen.getByText('Content')).toBeInTheDocument();
      expect(screen.getByRole('tooltip')).toBeInTheDocument();
    });
  });

  describe('Acessibilidade — descrição e Escape', () => {
    it('liga o gatilho único ao tooltip por aria-describedby (modo CSS)', () => {
      render(
        <Tooltip content="Ajuda">
          <button>Info</button>
        </Tooltip>
      );

      expect(
        screen.getByRole('button', { name: 'Info' })
      ).toHaveAccessibleDescription('Ajuda');
    });

    it('soma a descrição do consumidor à do tooltip', () => {
      render(
        <>
          <span id="extra">Extra</span>
          <Tooltip content="Ajuda">
            <button aria-describedby="extra">Info</button>
          </Tooltip>
        </>
      );

      const button = screen.getByRole('button', { name: 'Info' });
      const ids = button.getAttribute('aria-describedby')!.split(' ');
      expect(ids[0]).toBe('extra');
      expect(ids[1]).toBe(screen.getByRole('tooltip').id);
    });

    it('descreve o wrapper quando há vários filhos', () => {
      const { container } = render(
        <Tooltip content="Ajuda">
          texto <strong>solto</strong>
        </Tooltip>
      );

      expect(container.firstChild).toHaveAttribute(
        'aria-describedby',
        screen.getByRole('tooltip').id
      );
    });

    it('usa ids únicos por instância', () => {
      render(
        <>
          <Tooltip content="A">
            <button>A</button>
          </Tooltip>
          <Tooltip content="B">
            <button>B</button>
          </Tooltip>
        </>
      );

      const [first, second] = screen.getAllByRole('tooltip');
      expect(first.id).not.toBe(second.id);
    });

    it('Escape esconde o tooltip CSS até o foco/ponteiro sair', () => {
      const { container } = render(
        <Tooltip content="Ajuda">
          <button>Info</button>
        </Tooltip>
      );
      const wrapper = container.firstChild as HTMLElement;
      const tooltip = screen.getByRole('tooltip');

      fireEvent.keyDown(document, { key: 'Escape' });
      expect(tooltip).not.toHaveClass('!invisible');

      fireEvent.mouseEnter(wrapper);
      fireEvent.keyDown(document, { key: 'a' });
      expect(tooltip).not.toHaveClass('!invisible');

      fireEvent.keyDown(document, { key: 'Escape' });
      expect(tooltip).toHaveClass('!opacity-0', '!invisible');

      fireEvent.mouseLeave(wrapper);
      expect(tooltip).not.toHaveClass('!invisible');

      fireEvent.focusIn(wrapper);
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(tooltip).toHaveClass('!invisible');
      fireEvent.focusOut(wrapper);
      expect(tooltip).not.toHaveClass('!invisible');
    });

    it('mantém o tooltip CSS do foco de teclado quando o ponteiro só passa', () => {
      render(
        <Tooltip content="Ajuda">
          <button>Info</button>
        </Tooltip>
      );
      const button = screen.getByRole('button');
      const wrapper = button.parentElement as HTMLElement;
      const tooltip = screen.getByRole('tooltip');

      act(() => button.focus());
      fireEvent.mouseEnter(wrapper);
      fireEvent.mouseLeave(wrapper);
      expect(button).toHaveFocus();
      expect(tooltip).not.toHaveClass('!invisible');

      // Continua aberto, então o Escape ainda o fecha
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(tooltip).toHaveClass('!invisible');
    });

    it('esconde o tooltip CSS quando o ponteiro sai do gatilho clicado', () => {
      render(
        <Tooltip content="Ajuda">
          <button>Info</button>
        </Tooltip>
      );
      const button = screen.getByRole('button');
      const wrapper = button.parentElement as HTMLElement;
      const tooltip = screen.getByRole('tooltip');

      fireEvent.mouseEnter(wrapper);
      fireEvent.pointerDown(button);
      act(() => button.focus());
      expect(tooltip).not.toHaveClass('!invisible');

      fireEvent.mouseLeave(wrapper);
      expect(button).toHaveFocus();
      expect(tooltip).toHaveClass('!invisible');

      // O foco segue sendo o do clique, mesmo ao passar de novo sem clicar
      fireEvent.mouseEnter(wrapper);
      expect(tooltip).not.toHaveClass('!invisible');
      fireEvent.mouseLeave(wrapper);
      expect(tooltip).toHaveClass('!invisible');
    });

    it('mostra um tooltip CSS por vez', () => {
      render(
        <>
          <Tooltip content="Tocar">
            <button>A</button>
          </Tooltip>
          <Tooltip content="Tela cheia">
            <button>B</button>
          </Tooltip>
        </>
      );
      const [a, b] = screen.getAllByRole('button');
      const [tipA, tipB] = screen.getAllByRole('tooltip');

      act(() => a.focus());
      fireEvent.mouseEnter(b.parentElement as HTMLElement);
      expect(tipA).toHaveClass('!invisible');
      expect(tipB).not.toHaveClass('!invisible');

      act(() => a.blur());
      act(() => a.focus());
      expect(tipA).not.toHaveClass('!invisible');
      expect(tipB).toHaveClass('!invisible');
    });

    it('Escape fecha o tooltip em portal e usa id único', () => {
      render(
        <Tooltip content="Ajuda" usePortal>
          <button>Info</button>
        </Tooltip>
      );
      const trigger = screen.getByText('Info').parentElement!;

      fireEvent.mouseEnter(trigger);
      const tooltip = screen.getByRole('tooltip');
      expect(tooltip.id).not.toBe('tooltip-portal');
      expect(trigger).toHaveAttribute('aria-describedby', tooltip.id);

      fireEvent.keyDown(document, { key: 'Enter' });
      expect(screen.getByRole('tooltip')).toBeInTheDocument();

      fireEvent.keyDown(document, { key: 'Escape' });
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      expect(trigger).not.toHaveAttribute('aria-describedby');
    });
  });

  describe('Portal — inside the viewport', () => {
    /** Places the trigger and sizes the tooltip (jsdom viewport: 1024×768). */
    const layout = (trigger: { left: number; top: number }) => {
      jest
        .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
        .mockReturnValue({
          left: trigger.left,
          right: trigger.left + 40,
          top: trigger.top,
          bottom: trigger.top + 20,
          width: 40,
          height: 20,
          x: trigger.left,
          y: trigger.top,
          toJSON: () => ({}),
        });
      jest
        .spyOn(HTMLElement.prototype, 'offsetWidth', 'get')
        .mockReturnValue(600);
      jest
        .spyOn(HTMLElement.prototype, 'offsetHeight', 'get')
        .mockReturnValue(40);
    };

    const open = () => {
      render(
        <Tooltip content="Um texto longo" usePortal>
          <span>Gatilho</span>
        </Tooltip>
      );
      fireEvent.mouseEnter(
        screen.getByText('Gatilho').parentElement as HTMLElement
      );
      return screen.getByRole('tooltip');
    };

    afterEach(() => jest.restoreAllMocks());

    it('stays centered on the trigger when it fits', () => {
      layout({ left: 500, top: 300 });
      expect(open()).toHaveStyle({ left: '220px', top: '252px' });
    });

    it('moves off the left edge instead of starting off-screen', () => {
      layout({ left: 20, top: 300 });
      expect(open()).toHaveStyle({ left: '8px' });
    });

    it('moves off the right edge', () => {
      layout({ left: 1000, top: 300 });
      expect(open()).toHaveStyle({ left: '416px' });
    });

    it('opens below when there is no room above', () => {
      layout({ left: 500, top: 10 });
      expect(open()).toHaveStyle({ top: '38px' });
    });
  });

  describe('Portal — the pointer can rest on the tooltip (WCAG 1.4.13)', () => {
    const setup = () => {
      render(
        <Tooltip content="Reforço de matemática" usePortal>
          <span>Gatilho</span>
        </Tooltip>
      );
      const trigger = screen.getByText('Gatilho').parentElement as HTMLElement;
      fireEvent.mouseEnter(trigger);
      return { trigger, tooltip: screen.getByRole('tooltip') };
    };
    /** Lets the wait after the pointer leaves run out. */
    const waitOut = () => act(() => jest.advanceTimersByTime(200));

    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it('stays open while the pointer moves from the trigger onto it', () => {
      const { trigger, tooltip } = setup();

      fireEvent.mouseLeave(trigger);
      fireEvent.mouseEnter(tooltip);
      waitOut();

      expect(screen.getByRole('tooltip')).toBeInTheDocument();
    });

    it('closes once the pointer leaves the tooltip too', () => {
      const { trigger, tooltip } = setup();
      fireEvent.mouseLeave(trigger);
      fireEvent.mouseEnter(tooltip);

      fireEvent.mouseLeave(tooltip);
      waitOut();

      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    it('closes when the pointer leaves the trigger elsewhere', () => {
      const { trigger } = setup();

      fireEvent.mouseLeave(trigger);
      expect(screen.getByRole('tooltip')).toBeInTheDocument();
      waitOut();

      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    it('stays open when the pointer comes back to the trigger in time', () => {
      const { trigger } = setup();

      fireEvent.mouseLeave(trigger);
      fireEvent.mouseEnter(trigger);
      waitOut();

      expect(screen.getByRole('tooltip')).toBeInTheDocument();
    });

    it('closes at once when the focus leaves', () => {
      const { trigger } = setup();

      fireEvent.focusOut(trigger);

      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });
  });

  describe('Portal — turning on and off in place', () => {
    it('keeps the trigger and its focus, and opens once on for the focused trigger', () => {
      const { rerender } = render(
        <Tooltip content="MATEMÁTICA AVA" disabled usePortal>
          <button type="button">Voltar</button>
        </Tooltip>
      );
      const button = screen.getByRole('button', { name: 'Voltar' });
      button.focus();

      rerender(
        <Tooltip content="MATEMÁTICA AVA" usePortal>
          <button type="button">Voltar</button>
        </Tooltip>
      );

      expect(screen.getByRole('button', { name: 'Voltar' })).toBe(button);
      expect(button).toHaveFocus();
      expect(screen.getByRole('tooltip')).toHaveTextContent('MATEMÁTICA AVA');

      rerender(
        <Tooltip content="MATEMÁTICA AVA" disabled usePortal>
          <button type="button">Voltar</button>
        </Tooltip>
      );
      expect(screen.getByRole('button', { name: 'Voltar' })).toBe(button);
      expect(button).toHaveFocus();
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      expect(button.parentElement).not.toHaveAttribute('aria-describedby');
    });
  });

  describe('Portal — bridge over the gap to the trigger', () => {
    const openAt = (position: 'top' | 'bottom', triggerTop: number) => {
      jest
        .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
        .mockReturnValue({
          left: 500,
          right: 540,
          top: triggerTop,
          bottom: triggerTop + 20,
          width: 40,
          height: 20,
          x: 500,
          y: triggerTop,
          toJSON: () => ({}),
        });
      jest
        .spyOn(HTMLElement.prototype, 'offsetWidth', 'get')
        .mockReturnValue(200);
      jest
        .spyOn(HTMLElement.prototype, 'offsetHeight', 'get')
        .mockReturnValue(40);
      render(
        <Tooltip content="Texto" position={position} usePortal>
          <span>Gatilho</span>
        </Tooltip>
      );
      fireEvent.mouseEnter(
        screen.getByText('Gatilho').parentElement as HTMLElement
      );
      return screen.getByRole('tooltip');
    };

    afterEach(() => jest.restoreAllMocks());

    it('covers the gap above a tooltip that opens below', () => {
      expect(openAt('bottom', 300)).toHaveClass('before:-top-2', 'before:h-2');
    });

    it('covers the gap below a tooltip that opens above', () => {
      expect(openAt('top', 300)).toHaveClass('before:-bottom-2');
    });

    it('follows the tooltip when it has to open on the other side', () => {
      expect(openAt('top', 10)).toHaveClass('before:-top-2');
    });
  });
});
