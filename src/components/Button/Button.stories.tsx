import type { Story } from '@ladle/react';
import { PlusIcon } from '@phosphor-icons/react/dist/csr/Plus';
import { SignInIcon } from '@phosphor-icons/react/dist/csr/SignIn';
import { XIcon } from '@phosphor-icons/react/dist/csr/X';
import Button, { ButtonReadingFluency } from './Button';

const sizes = [
  'extra-small',
  'small',
  'medium',
  'large',
  'extra-large',
] as const;
const variants = ['solid', 'outline', 'link'] as const;
const actions = ['primary', 'positive', 'negative'] as const;

/**
 * Showcase principal: todas as combinações possíveis do Button
 */
export const AllButtons: Story = () => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
    <h2 className="font-bold text-3xl text-text-900">Button</h2>
    <p className="text-text-700">
      Variações possíveis do componente <code>Button</code>:
    </p>

    {/* Tamanhos + variantes + actions */}
    <h3 className="font-bold text-2xl text-text-900">
      Tamanhos, Variantes e Actions
    </h3>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {sizes.map((size) => (
        <div key={size}>
          <div className="font-medium text-text-900 mb-2">{size}</div>
          <div className="flex flex-row gap-4 flex-wrap">
            {variants.map((variant) =>
              actions.map((action) => (
                <Button
                  key={variant + action}
                  size={size}
                  variant={variant}
                  action={action}
                >
                  {variant} {action}
                </Button>
              ))
            )}
          </div>
        </div>
      ))}
    </div>

    {/* Ícones à esquerda, direita e ambos */}
    <h3 className="font-bold text-2xl text-text-900">Com Ícones</h3>
    <div className="flex flex-col gap-4">
      <div>
        <div className="font-medium text-text-900 mb-2">Ícone à esquerda</div>
        <div className="flex flex-row gap-4">
          {variants.map((variant) => (
            <Button
              key={variant}
              variant={variant}
              className="my-4"
              iconLeft={<PlusIcon size={16} />}
            >
              Button
            </Button>
          ))}
        </div>
      </div>
      <div>
        <div className="font-medium text-text-900 mb-2">Ícone à direita</div>
        <div className="flex flex-row gap-4">
          {variants.map((variant) => (
            <Button
              key={variant}
              variant={variant}
              className="my-4"
              iconRight={<PlusIcon size={16} />}
            >
              Button
            </Button>
          ))}
        </div>
      </div>
    </div>

    {/* Desabilitado */}
    <h3 className="font-bold text-2xl text-text-900">Desabilitado</h3>
    <div className="flex flex-row gap-4 flex-wrap">
      {variants.map((variant) => (
        <Button key={variant} variant={variant} disabled>
          Disabled
        </Button>
      ))}
    </div>
  </div>
);

// Stories individuais para referência rápida
export const Solid: Story = () => (
  <div className="flex flex-row gap-4">
    {actions.map((action) => (
      <Button key={action} variant="solid" action={action}>
        Solid Button
      </Button>
    ))}
  </div>
);
export const Outline: Story = () => (
  <div className="flex flex-row gap-4">
    {actions.map((action) => (
      <Button key={action} variant="outline" action={action}>
        Outline Button
      </Button>
    ))}
  </div>
);
export const Link: Story = () => (
  <div className="flex flex-row gap-4">
    {actions.map((action) => (
      <Button key={action} variant="link" action={action}>
        Link Button
      </Button>
    ))}
  </div>
);
/** Solid in `primary-500` (the buttons that open the AI assistant) */
export const SolidLight: Story = () => (
  <div className="flex flex-row gap-4">
    <Button variant="solid-light" iconLeft={<PlusIcon size={18} />}>
      Criar plano com IA
    </Button>
    <Button variant="solid-light" disabled>
      Desabilitado
    </Button>
  </div>
);
export const IconLeft: Story = () => (
  <div className="flex flex-row gap-4">
    {variants.map((variant) => (
      <Button key={variant} variant={variant} iconLeft={<PlusIcon size={16} />}>
        Ícone à esquerda
      </Button>
    ))}
  </div>
);
export const IconRight: Story = () => (
  <div className="flex flex-row gap-4">
    {variants.map((variant) => (
      <Button
        key={variant}
        variant={variant}
        iconRight={<PlusIcon size={16} />}
      >
        Ícone à direita
      </Button>
    ))}
  </div>
);
export const Disabled: Story = () => (
  <div className="flex flex-row gap-4">
    {actions.map((action) => (
      <Button key={action} variant="solid" action={action} disabled>
        Desabilitado
      </Button>
    ))}
  </div>
);

/**
 * ButtonReadingFluency — variante default (solid) do botão do Reading Fluency.
 * Renderizado sob o tema reading fluency; os estados hover/pressed/foco são
 * interativos (passe o mouse, clique e segure, ou use Tab).
 */
export const ButtonReadingFluencyShowcase: Story = () => (
  <div
    data-theme="papole-light"
    className="flex flex-col gap-8 p-8 bg-background"
  >
    <p className="text-sm text-text-700">
      Interaja para ver os estados (hover / pressed / foco via Tab). Cada
      variante segue os tokens do tema reading fluency.
    </p>

    <div className="flex flex-col gap-3">
      <p className="text-sm font-bold uppercase text-text-900">Solid</p>
      <div className="flex flex-wrap items-center gap-6">
        <ButtonReadingFluency>Entrar</ButtonReadingFluency>
        <ButtonReadingFluency iconLeft={<SignInIcon weight="bold" />}>
          Entrar
        </ButtonReadingFluency>
        <ButtonReadingFluency disabled>Entrar</ButtonReadingFluency>
      </div>
    </div>

    <div className="flex flex-col gap-3">
      <p className="text-sm font-bold uppercase text-text-900">Outline</p>
      <div className="flex flex-wrap items-center gap-6">
        <ButtonReadingFluency variant="outline">Entrar</ButtonReadingFluency>
        <ButtonReadingFluency
          variant="outline"
          iconLeft={<SignInIcon weight="bold" />}
        >
          Entrar
        </ButtonReadingFluency>
        <ButtonReadingFluency variant="outline" disabled>
          Entrar
        </ButtonReadingFluency>
      </div>
    </div>

    <div className="flex flex-col gap-3">
      <p className="text-sm font-bold uppercase text-text-900">
        Outline-inverse (fundo escuro)
      </p>
      <div className="flex flex-wrap items-center gap-6 rounded-xl bg-secondary-500 p-6">
        <ButtonReadingFluency variant="outline-inverse">
          Sair
        </ButtonReadingFluency>
        <ButtonReadingFluency
          variant="outline-inverse"
          iconLeft={<SignInIcon weight="bold" />}
        >
          Sair
        </ButtonReadingFluency>
        <ButtonReadingFluency variant="outline-inverse" disabled>
          Sair
        </ButtonReadingFluency>
      </div>
    </div>

    <div className="flex flex-col gap-3">
      <p className="text-sm font-bold uppercase text-text-900">Link</p>
      <div className="flex flex-wrap items-center gap-6">
        <ButtonReadingFluency variant="link">Entrar</ButtonReadingFluency>
        <ButtonReadingFluency
          variant="link"
          iconLeft={<SignInIcon weight="bold" />}
        >
          Entrar
        </ButtonReadingFluency>
        <ButtonReadingFluency variant="link" disabled>
          Entrar
        </ButtonReadingFluency>
      </div>
    </div>

    <div className="flex flex-col gap-3">
      <p className="text-sm font-bold uppercase text-text-900">
        Tamanhos (xl / medium / small)
      </p>
      <div className="flex flex-wrap items-center gap-6">
        <ButtonReadingFluency size="xl" iconLeft={<SignInIcon weight="bold" />}>
          Entrar
        </ButtonReadingFluency>
        <ButtonReadingFluency
          size="medium"
          iconLeft={<SignInIcon weight="bold" />}
        >
          Entrar
        </ButtonReadingFluency>
        <ButtonReadingFluency
          size="small"
          iconLeft={<SignInIcon weight="bold" />}
        >
          Entrar
        </ButtonReadingFluency>
      </div>
    </div>

    <div className="flex flex-col gap-3">
      <p className="text-sm font-bold uppercase text-text-900">Ícone</p>
      <div className="flex flex-wrap items-center gap-6">
        <ButtonReadingFluency variant="icon" aria-label="Fechar">
          <XIcon weight="bold" />
        </ButtonReadingFluency>
        <ButtonReadingFluency variant="icon" aria-label="Fechar" disabled>
          <XIcon weight="bold" />
        </ButtonReadingFluency>
      </div>
    </div>
  </div>
);
