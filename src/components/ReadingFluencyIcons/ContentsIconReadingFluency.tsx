import { useId, type FC } from 'react';
import type { ReadingFluencyIconProps } from './types';

/** The three stacked bars of the icon, drawn once and reused for the inner border. */
const BARS_PATH =
  'M12.1257 45.2666C11.9779 42.1843 12.7768 39.8495 17.573 39.0361C19.9073 38.6403 21.8694 38.5689 24.2458 38.4687C28.3934 38.303 32.5515 38.3087 36.698 38.4854C39.6438 38.6124 43.6223 38.7194 46.0769 40.0361C47.7159 40.9154 48.1457 42.123 48.3689 43.4971L48.3845 43.6934C48.5039 45.2364 48.5799 47.5346 46.9636 48.7139C44.6554 50.3978 40.4937 50.2658 37.4021 50.374C36.2616 50.4139 35.0937 50.4201 33.9568 50.4336C30.728 50.4776 27.4982 50.4644 24.2703 50.3955C21.0973 50.3275 16.4211 50.4676 13.8689 48.9189C12.3894 48.021 12.2182 46.5538 12.1257 45.2666ZM12.1121 30.1396C12.0919 28.7 12.1787 26.8948 13.7224 25.8418C15.9156 24.346 20.2742 24.3657 23.1814 24.3008C24.743 24.2676 26.3057 24.2431 27.8679 24.2275C30.9066 24.2073 33.9457 24.2289 36.9832 24.292C37.6795 24.3063 38.3742 24.3181 39.0789 24.3428C42.0173 24.4459 46.0912 24.5565 47.6589 26.627C48.3992 27.6048 48.4341 28.9751 48.4402 30.0625C48.4625 35.032 44.7311 35.8104 38.4802 36.1074L35.1296 36.252C31.2022 36.3802 27.2673 36.3513 23.3445 36.166C19.8562 36.0101 15.0465 35.9623 13.1052 33.5498C12.3182 32.5716 12.2074 31.5441 12.1248 30.4512C12.1176 30.3474 12.113 30.2435 12.1121 30.1396ZM12.1121 16.0117C12.0919 14.572 12.1785 12.7659 13.7224 11.7129C15.9156 10.2171 20.2742 10.2368 23.1814 10.1719C24.743 10.1387 26.3057 10.1151 27.8679 10.0996C30.9066 10.0794 33.9457 10.1 36.9832 10.1631C37.6795 10.1774 38.3742 10.1901 39.0789 10.2148C42.0172 10.3179 46.0911 10.4277 47.6589 12.498C48.3992 13.4758 48.4341 14.8462 48.4402 15.9336C48.4625 20.9031 44.7311 21.6824 38.4802 21.9795L35.1296 22.123C31.2022 22.2513 27.2673 22.2234 23.3445 22.0381C19.8563 21.8822 15.0466 21.8342 13.1052 19.4219C12.3181 18.4436 12.2074 17.4152 12.1248 16.3223C12.1176 16.2188 12.113 16.1153 12.1121 16.0117Z';

/**
 * Contents ("sumário") icon of the Papolê book reader (AE-3392): three
 * stacked yellow bars with a light inner border, the Figma "Menu" icon.
 * Fixed colors, native viewBox 61×61.
 *
 * The inner border is a stroke twice as wide clipped to the bars, as Figma
 * draws an inside stroke. The clip id carries `useId`, so several icons on
 * one page never share it. `aria-hidden` because it is decorative: the
 * button that holds it gives the label.
 */
export const ContentsIconReadingFluency: FC<ReadingFluencyIconProps> = ({
  size,
  className,
}) => {
  const clipId = `rf${useId().replaceAll(/[^a-zA-Z0-9_-]/g, '')}-bars`;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size ?? 61}
      height={size ?? 61}
      viewBox="0 0 61 61"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <path d={BARS_PATH} />
        </clipPath>
      </defs>
      <path d={BARS_PATH} fill="#F9CB3B" />
      <path
        d={BARS_PATH}
        stroke="#FDEFC4"
        strokeWidth={8}
        clipPath={`url(#${clipId})`}
      />
    </svg>
  );
};
ContentsIconReadingFluency.displayName = 'ContentsIconReadingFluency';
