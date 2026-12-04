import {
  useRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { cn } from '../../utils/utils';

export interface ModeToggleReadingFluencyOption<T extends string = string> {
  /** Valor do modo (ex.: `'ler'`, `'contar'`). */
  value: T;
  /**
   * Nome do modo. O menu mostra só o ícone (AE-3391); o rótulo é o nome
   * acessível do botão.
   */
  label: string;
  /** Ícone do modo (32×32 na arte), ex.: `LettersIconReadingFluency`. */
  icon: ReactNode;
}

export interface ModeToggleReadingFluencyProps<
  T extends string = string,
> extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** Modos disponíveis, na ordem em que aparecem. */
  options: readonly ModeToggleReadingFluencyOption<T>[];
  /** Modo selecionado. */
  value: T;
  /** Chamado com o modo escolhido (clique ou setas do teclado). */
  onChange: (value: T) => void;
  /**
   * Disposição da arte:
   * - `inline` (default): botões de 48px — o "MenuWeb2" do header web.
   * - `stacked`: botões de 58px — o "AppMenu2" que flutua no rodapé do
   *   tablet/celular.
   */
  layout?: 'inline' | 'stacked';
}

/**
 * Pílula verde (`secondary-500`) com a sombra ambiente da arte. A largura
 * acompanha o número de modos. A `stacked` ganha mais respiro e a aresta "3D"
 * interna (`#38A65C`) do "AppMenu2".
 */
const CONTAINER_CLASSES = {
  inline:
    'inline-flex items-center gap-2.5 rounded-full bg-secondary-500 px-3 py-1 [box-shadow:0px_0px_10px_0px_#2626261a]',
  stacked:
    'inline-flex items-center justify-center rounded-full bg-secondary-500 px-[18px] pt-4 pb-[18px] [box-shadow:0px_0px_10px_0px_#2626261a,inset_0px_-4px_0px_0px_#38A65C]',
} as const;

/** Dimensões de cada botão, um círculo em volta do ícone, por disposição. */
const BUTTON_LAYOUT_CLASSES = {
  inline: 'size-12',
  stacked: 'size-[58px]',
} as const;

/**
 * Selecionado: círculo `secondary-400`. Os demais ficam na cor da pílula. A
 * arte não tem hover/foco; o hover escurece um passo e o foco usa o anel claro
 * dos outros botões do Papolê.
 */
const BUTTON_STATE_CLASSES = {
  selected: 'bg-secondary-400',
  default: 'bg-secondary-500 hover:bg-secondary-600',
} as const;

/**
 * Menu de modos do Papolê (ler, contar, vídeos...): só ícones, como no
 * "MenuWeb2"/"AppMenu2" da arte (AE-3391). Cada botão leva o rótulo do modo
 * como nome acessível.
 *
 * Semântica de grupo de rádio: só o modo selecionado entra no Tab, e as setas
 * movem a seleção (e o foco) entre os modos, como num `radiogroup` nativo.
 * Passe `aria-label` descrevendo o grupo (ex.: "Modo do Papolê").
 */
export const ModeToggleReadingFluency = <T extends string = string>({
  options,
  value,
  onChange,
  layout = 'inline',
  className,
  ...props
}: ModeToggleReadingFluencyProps<T>) => {
  const buttonsRef = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = {
      ArrowRight: 1,
      ArrowDown: 1,
      ArrowLeft: -1,
      ArrowUp: -1,
    }[event.key];
    if (step == null) return;

    event.preventDefault();
    const current = options.findIndex((option) => option.value === value);
    const next = (current + step + options.length) % options.length;
    onChange(options[next].value);
    buttonsRef.current[next]?.focus();
  };

  return (
    <div
      role="radiogroup"
      className={cn(CONTAINER_CLASSES[layout], className)}
      {...props}
    >
      {options.map((option, index) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            ref={(node) => {
              buttonsRef.current[index] = node;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={option.label}
            title={option.label}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={handleKeyDown}
            className={cn(
              'flex shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary-200',
              BUTTON_LAYOUT_CLASSES[layout],
              BUTTON_STATE_CLASSES[selected ? 'selected' : 'default']
            )}
          >
            <span className="flex size-8 shrink-0 items-center justify-center [&_svg]:size-8">
              {option.icon}
            </span>
          </button>
        );
      })}
    </div>
  );
};
