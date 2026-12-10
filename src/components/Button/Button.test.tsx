import { render, fireEvent } from '@testing-library/react';
import { screen } from '@testing-library/dom';
import '@testing-library/jest-dom';
import { createRef } from 'react';
import Button, { ButtonReadingFluency } from './Button';

describe('Button', () => {
  it('renders the button with children text', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByRole('button')).toHaveTextContent('Click me');
  });

  describe('Variant tests', () => {
    it('applies default solid variant classes with primary action', () => {
      render(<Button>Test</Button>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('bg-primary-950');
      expect(button).toHaveClass('text-text');
      expect(button).toHaveClass('border-primary-950');
    });

    it('applies solid variant with positive action classes', () => {
      render(
        <Button variant="solid" action="positive">
          Test
        </Button>
      );
      const button = screen.getByRole('button');
      expect(button).toHaveClass('bg-success-500');
      expect(button).toHaveClass('text-text');
      expect(button).toHaveClass('border-success-500');
    });

    it('applies solid variant with negative action classes', () => {
      render(
        <Button variant="solid" action="negative">
          Test
        </Button>
      );
      const button = screen.getByRole('button');
      expect(button).toHaveClass('bg-error-500');
      expect(button).toHaveClass('text-text');
      expect(button).toHaveClass('border-error-500');
    });

    it('applies outline variant with primary action classes', () => {
      render(
        <Button variant="outline" action="primary">
          Test
        </Button>
      );
      const button = screen.getByRole('button');
      expect(button).toHaveClass('bg-transparent');
      expect(button).toHaveClass('text-primary-950');
      expect(button).toHaveClass('border-primary-950');
    });

    it('applies outline variant with positive action classes', () => {
      render(
        <Button variant="outline" action="positive">
          Test
        </Button>
      );
      const button = screen.getByRole('button');
      expect(button).toHaveClass('bg-transparent');
      expect(button).toHaveClass('text-success-500');
      expect(button).toHaveClass('border-success-300');
    });

    it('applies outline variant with negative action classes', () => {
      render(
        <Button variant="outline" action="negative">
          Test
        </Button>
      );
      const button = screen.getByRole('button');
      expect(button).toHaveClass('bg-transparent');
      expect(button).toHaveClass('text-error-500');
      expect(button).toHaveClass('border-error-300');
    });

    it('applies the solid-light variant classes whatever the action', () => {
      render(
        <Button variant="solid-light" action="negative">
          Test
        </Button>
      );
      const button = screen.getByRole('button');
      expect(button).toHaveClass('bg-primary-500');
      expect(button).toHaveClass('border-primary-500');
      expect(button).not.toHaveClass('bg-error-500');
    });

    it('applies link variant with primary action classes', () => {
      render(
        <Button variant="link" action="primary">
          Test
        </Button>
      );
      const button = screen.getByRole('button');
      expect(button).toHaveClass('bg-transparent');
      expect(button).toHaveClass('text-primary-950');
    });

    it('applies link variant with positive action classes', () => {
      render(
        <Button variant="link" action="positive">
          Test
        </Button>
      );
      const button = screen.getByRole('button');
      expect(button).toHaveClass('bg-transparent');
      expect(button).toHaveClass('text-success-500');
    });

    it('applies link variant with negative action classes', () => {
      render(
        <Button variant="link" action="negative">
          Test
        </Button>
      );
      const button = screen.getByRole('button');
      expect(button).toHaveClass('bg-transparent');
      expect(button).toHaveClass('text-error-500');
    });
  });

  describe('Size tests', () => {
    it('applies extra-small size classes', () => {
      render(<Button size="extra-small">Test</Button>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('text-xs');
      expect(button).toHaveClass('px-3.5');
      expect(button).toHaveClass('py-2');
    });

    it('applies small size classes', () => {
      render(<Button size="small">Test</Button>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('text-sm');
      expect(button).toHaveClass('px-4');
      expect(button).toHaveClass('py-2.5');
    });

    it('applies medium size classes (default)', () => {
      render(<Button>Test</Button>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('text-md');
      expect(button).toHaveClass('px-5');
      expect(button).toHaveClass('py-2.5');
    });

    it('applies large size classes', () => {
      render(<Button size="large">Test</Button>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('text-lg');
      expect(button).toHaveClass('px-6');
      expect(button).toHaveClass('py-3');
    });

    it('applies extra-large size classes', () => {
      render(<Button size="extra-large">Test</Button>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('text-lg');
      expect(button).toHaveClass('px-7');
      expect(button).toHaveClass('py-3.5');
    });
  });

  describe('Base classes and functionality', () => {
    it('applies base classes', () => {
      render(<Button>Test</Button>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('inline-flex');
      expect(button).toHaveClass('items-center');
      expect(button).toHaveClass('justify-center');
      expect(button).toHaveClass('rounded-full');
      expect(button).toHaveClass('cursor-pointer');
      expect(button).toHaveClass('font-medium');
    });

    it('applies custom className', () => {
      render(<Button className="custom-class">Test</Button>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('custom-class');
    });

    it('passes through button props', () => {
      render(<Button disabled>Test</Button>);
      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
    });

    it('applies disabled styles when disabled', () => {
      render(<Button disabled>Test</Button>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('disabled:opacity-40');
      expect(button).toHaveClass('disabled:cursor-not-allowed');
    });

    it('has default type="button"', () => {
      render(<Button>Test</Button>);
      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('type', 'button');
    });

    it('allows type to be overridden', () => {
      render(<Button type="submit">Test</Button>);
      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('type', 'submit');
    });
  });

  describe('Icon rendering', () => {
    it('renders left icon when provided', () => {
      const LeftIcon = () => <span data-testid="left-icon">←</span>;
      render(<Button iconLeft={<LeftIcon />}>Test</Button>);
      expect(screen.getByTestId('left-icon')).toBeInTheDocument();
    });

    it('renders right icon when provided', () => {
      const RightIcon = () => <span data-testid="right-icon">→</span>;
      render(<Button iconRight={<RightIcon />}>Test</Button>);
      expect(screen.getByTestId('right-icon')).toBeInTheDocument();
    });

    it('renders both icons when provided', () => {
      const LeftIcon = () => <span data-testid="left-icon">←</span>;
      const RightIcon = () => <span data-testid="right-icon">→</span>;
      render(
        <Button iconLeft={<LeftIcon />} iconRight={<RightIcon />}>
          Test
        </Button>
      );
      expect(screen.getByTestId('left-icon')).toBeInTheDocument();
      expect(screen.getByTestId('right-icon')).toBeInTheDocument();
    });
  });

  describe('Raw variant', () => {
    it('renders raw variant without default styling classes', () => {
      render(<Button variant="raw">Test</Button>);
      const button = screen.getByRole('button');
      // Should not have base classes
      expect(button).not.toHaveClass('inline-flex');
      expect(button).not.toHaveClass('rounded-full');
      expect(button).not.toHaveClass('cursor-pointer');
      // Should not have variant classes
      expect(button).not.toHaveClass('bg-primary-950');
      expect(button).not.toHaveClass('border-primary-950');
      // Should not have size classes
      expect(button).not.toHaveClass('px-5');
      expect(button).not.toHaveClass('py-2.5');
    });

    it('applies only custom className when using raw variant', () => {
      render(
        <Button variant="raw" className="custom-raw-class">
          Test
        </Button>
      );
      const button = screen.getByRole('button');
      expect(button).toHaveClass('custom-raw-class');
      expect(button.className).toBe('custom-raw-class');
    });

    it('renders children correctly with raw variant', () => {
      render(<Button variant="raw">Raw Button Content</Button>);
      expect(screen.getByRole('button')).toHaveTextContent(
        'Raw Button Content'
      );
    });

    it('handles disabled state with raw variant', () => {
      render(
        <Button variant="raw" disabled>
          Test
        </Button>
      );
      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
    });

    it('renders left icon with raw variant', () => {
      const LeftIcon = () => <span data-testid="left-icon">←</span>;
      render(
        <Button variant="raw" iconLeft={<LeftIcon />}>
          Test
        </Button>
      );
      expect(screen.getByTestId('left-icon')).toBeInTheDocument();
    });

    it('renders right icon with raw variant', () => {
      const RightIcon = () => <span data-testid="right-icon">→</span>;
      render(
        <Button variant="raw" iconRight={<RightIcon />}>
          Test
        </Button>
      );
      expect(screen.getByTestId('right-icon')).toBeInTheDocument();
    });

    it('renders both icons with raw variant', () => {
      const LeftIcon = () => <span data-testid="left-icon">←</span>;
      const RightIcon = () => <span data-testid="right-icon">→</span>;
      render(
        <Button variant="raw" iconLeft={<LeftIcon />} iconRight={<RightIcon />}>
          Test
        </Button>
      );
      expect(screen.getByTestId('left-icon')).toBeInTheDocument();
      expect(screen.getByTestId('right-icon')).toBeInTheDocument();
    });

    it('has default type="button" with raw variant', () => {
      render(<Button variant="raw">Test</Button>);
      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('type', 'button');
    });

    it('allows type to be overridden with raw variant', () => {
      render(
        <Button variant="raw" type="submit">
          Test
        </Button>
      );
      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('type', 'submit');
    });

    it('passes through additional props with raw variant', () => {
      render(
        <Button variant="raw" data-testid="raw-button" aria-label="Raw action">
          Test
        </Button>
      );
      const button = screen.getByTestId('raw-button');
      expect(button).toHaveAttribute('aria-label', 'Raw action');
    });
  });

  describe('Combined variant, action and size classes', () => {
    it('combines outline variant with positive action and large size correctly', () => {
      render(
        <Button variant="outline" action="positive" size="large">
          Test
        </Button>
      );
      const button = screen.getByRole('button');
      // Variant and action classes
      expect(button).toHaveClass('bg-transparent');
      expect(button).toHaveClass('text-success-500');
      expect(button).toHaveClass('border-success-300');
      // Size classes
      expect(button).toHaveClass('text-lg');
      expect(button).toHaveClass('px-6');
      expect(button).toHaveClass('py-3');
    });

    it('combines link variant with negative action and small size correctly', () => {
      render(
        <Button variant="link" action="negative" size="small">
          Test
        </Button>
      );
      const button = screen.getByRole('button');
      // Variant and action classes
      expect(button).toHaveClass('bg-transparent');
      expect(button).toHaveClass('text-error-500');
      // Size classes
      expect(button).toHaveClass('text-sm');
      expect(button).toHaveClass('px-4');
      expect(button).toHaveClass('py-2.5');
    });
  });
});

describe('ButtonReadingFluency', () => {
  it('renders the button with children text', () => {
    render(<ButtonReadingFluency>Continuar</ButtonReadingFluency>);
    expect(screen.getByRole('button')).toHaveTextContent('Continuar');
  });

  it('defaults to the solid variant, xl size and the Reading Fluency base classes', () => {
    render(<ButtonReadingFluency>Test</ButtonReadingFluency>);
    const button = screen.getByRole('button');
    // base
    expect(button).toHaveClass('font-quicksand', 'font-bold', 'uppercase');
    // solid variant
    expect(button).toHaveClass(
      'bg-primary-500',
      'border-primary-200',
      'text-primary-900'
    );
    // xl size
    expect(button).toHaveClass('rounded-[20px]', 'text-[20px]', 'px-8', 'py-4');
  });

  describe('variant classes', () => {
    it('applies outline variant classes', () => {
      render(
        <ButtonReadingFluency variant="outline">Test</ButtonReadingFluency>
      );
      const button = screen.getByRole('button');
      expect(button).toHaveClass(
        'bg-transparent',
        'border-4',
        'text-primary-900'
      );
    });

    it('applies outline-inverse variant classes (light text)', () => {
      render(
        <ButtonReadingFluency variant="outline-inverse">
          Test
        </ButtonReadingFluency>
      );
      const button = screen.getByRole('button');
      expect(button).toHaveClass(
        'bg-transparent',
        'border-4',
        'text-primary-100'
      );
    });

    it('applies link variant classes (transparent base border, no layout shift on focus)', () => {
      render(<ButtonReadingFluency variant="link">Test</ButtonReadingFluency>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass(
        'bg-transparent',
        'text-primary-900',
        'border-4',
        'border-transparent'
      );
    });
  });

  describe('size classes', () => {
    it('applies medium size classes', () => {
      render(<ButtonReadingFluency size="medium">Test</ButtonReadingFluency>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('rounded-2xl', 'text-[16px]', 'px-8', 'py-4');
    });

    it('applies small size classes', () => {
      render(<ButtonReadingFluency size="small">Test</ButtonReadingFluency>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('rounded-xl', 'text-[14px]', 'px-6', 'py-3');
    });
  });

  describe('iconLeft', () => {
    it('renders iconLeft in text variants', () => {
      render(
        <ButtonReadingFluency iconLeft={<svg data-testid="left-icon" />}>
          Test
        </ButtonReadingFluency>
      );
      expect(screen.getByTestId('left-icon')).toBeInTheDocument();
    });
  });

  describe('icon variant', () => {
    it('renders a 42px target wrapping the icon circle', () => {
      render(
        <ButtonReadingFluency variant="icon" aria-label="Fechar">
          <svg data-testid="icon" />
        </ButtonReadingFluency>
      );

      const button = screen.getByRole('button', { name: 'Fechar' });
      expect(button).toHaveClass('size-[42px]');

      // The child icon sits inside the visible circle span.
      const circle = button.querySelector('span');
      expect(circle).toHaveClass('bg-error-500', 'rounded-full');
      expect(circle).toContainElement(screen.getByTestId('icon'));

      // Text-variant size/variant classes are not applied to the icon button.
      expect(button).not.toHaveClass('font-quicksand');
      expect(button).not.toHaveClass('rounded-[20px]');
    });

    it('styles the circle with the art values (glyph, size and Drop Shadow/200)', () => {
      render(
        <ButtonReadingFluency variant="icon" aria-label="Fechar">
          <svg data-testid="icon" />
        </ButtonReadingFluency>
      );

      const circle = screen
        .getByRole('button', { name: 'Fechar' })
        .querySelector('span');

      expect(circle).toHaveClass(
        'size-[30px]',
        'border-[3px]',
        'border-primary-200',
        // Glyph is #FBF0CE, one step lighter than the primary-200 border.
        'text-[#FBF0CE]',
        // 14px = 33.33% of the 42px target, as in the art.
        '[&_svg]:size-[14px]'
      );
      expect(circle?.className).toContain(
        '[filter:drop-shadow(0px_1px_4px_#0c0c0d1a)_drop-shadow(0px_1px_4px_#0c0c0d0d)]'
      );
    });

    it('ignores iconLeft in the icon variant', () => {
      render(
        <ButtonReadingFluency
          variant="icon"
          iconLeft={<svg data-testid="left-icon" />}
        >
          <svg data-testid="icon" />
        </ButtonReadingFluency>
      );
      expect(screen.queryByTestId('left-icon')).not.toBeInTheDocument();
      expect(screen.getByTestId('icon')).toBeInTheDocument();
    });
  });

  describe('behavior', () => {
    it('defaults to type="button"', () => {
      render(<ButtonReadingFluency>Test</ButtonReadingFluency>);
      expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
    });

    it('respects a custom type', () => {
      render(<ButtonReadingFluency type="submit">Test</ButtonReadingFluency>);
      expect(screen.getByRole('button')).toHaveAttribute('type', 'submit');
    });

    it('applies a custom className', () => {
      render(
        <ButtonReadingFluency className="my-class">Test</ButtonReadingFluency>
      );
      expect(screen.getByRole('button')).toHaveClass('my-class');
    });

    it('forwards arbitrary props', () => {
      render(
        <ButtonReadingFluency
          data-testid="reading-fluency-btn"
          aria-label="Continuar"
        >
          Test
        </ButtonReadingFluency>
      );
      const button = screen.getByTestId('reading-fluency-btn');
      expect(button).toHaveAttribute('aria-label', 'Continuar');
    });

    it('forwards the ref to the button element', () => {
      const ref = createRef<HTMLButtonElement>();
      render(<ButtonReadingFluency ref={ref}>Test</ButtonReadingFluency>);
      expect(ref.current).toBeInstanceOf(HTMLButtonElement);
    });

    it('fires onClick when clicked', () => {
      const handleClick = jest.fn();
      render(
        <ButtonReadingFluency onClick={handleClick}>Test</ButtonReadingFluency>
      );
      fireEvent.click(screen.getByRole('button'));
      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('does not fire onClick when disabled', () => {
      const handleClick = jest.fn();
      render(
        <ButtonReadingFluency disabled onClick={handleClick}>
          Test
        </ButtonReadingFluency>
      );
      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
      expect(button).toHaveClass('disabled:opacity-40');
      fireEvent.click(button);
      expect(handleClick).not.toHaveBeenCalled();
    });

    it('disables the icon variant too', () => {
      const handleClick = jest.fn();
      render(
        <ButtonReadingFluency
          variant="icon"
          disabled
          aria-label="Fechar"
          onClick={handleClick}
        >
          <svg data-testid="icon" />
        </ButtonReadingFluency>
      );
      const button = screen.getByRole('button', { name: 'Fechar' });
      expect(button).toBeDisabled();
      fireEvent.click(button);
      expect(handleClick).not.toHaveBeenCalled();
    });
  });
});
