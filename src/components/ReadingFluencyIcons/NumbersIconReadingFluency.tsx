import { useId, type FC } from 'react';
import type { ReadingFluencyIconProps } from './types';

/**
 * Ícone do modo CONTAR do menu do Papolê (AE-3391): os blocos "1", "2", "3" e o relógio. Ilustração multicolor com cores fixas; os ids das sombras levam o `useId` para várias instâncias não colidirem. Arte 35×36: `size` define a largura e a altura, e o desenho fica centralizado.
 * `aria-hidden` por ser decorativo; quem usa em botão deve prover o rótulo.
 */
export const NumbersIconReadingFluency: FC<ReadingFluencyIconProps> = ({
  size,
  className,
}) => {
  // `useId` devolve algo como «r1»; só letras, dígitos, `-` e `_` são seguros
  // dentro de um `url(#...)`.
  const uid = `rf${useId().replaceAll(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size ?? 32}
      height={size ?? 32}
      viewBox="0 0 35 36"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <g filter={`url(#${uid}-0)`}>
        <rect
          x="1.57437"
          y="1.18076"
          width="14.7038"
          height="14.2867"
          rx="2.75513"
          fill="#EF99A4"
          shapeRendering="crispEdges"
        />
        <path
          d="M8.87719 12.1808C8.68 12.1808 8.51803 12.1241 8.39127 12.0108C8.26451 11.8908 8.20113 11.7441 8.20113 11.5708L8.20113 6.53076L8.34902 6.75076L7.57789 7.29076C7.4793 7.36409 7.35606 7.40076 7.20817 7.40076C7.03916 7.40076 6.89127 7.34076 6.76451 7.22076C6.63775 7.10076 6.57437 6.95742 6.57437 6.79076C6.57437 6.57742 6.68353 6.40409 6.90184 6.27076L8.42296 5.31076C8.49339 5.26409 8.57085 5.23076 8.65536 5.21076C8.74691 5.19076 8.83141 5.18076 8.90888 5.18076C9.1131 5.18076 9.27508 5.24076 9.39479 5.36076C9.51451 5.47409 9.57437 5.61742 9.57437 5.79076L9.57437 11.5708C9.57437 11.7441 9.50747 11.8908 9.37367 12.0108C9.24691 12.1241 9.08141 12.1808 8.87719 12.1808Z"
          fill="#F1EEE0"
        />
      </g>
      <g filter={`url(#${uid}-1)`}>
        <rect
          width="14.6993"
          height="14.2913"
          rx="2.75513"
          transform="matrix(0.994826 0.101594 -0.107546 0.9942 18.9511 2.48154)"
          fill="#F5A458"
          shapeRendering="crispEdges"
        />
        <path
          d="M26.9705 12.9389C27.1449 12.9384 27.29 12.998 27.406 13.1178C27.5219 13.2375 27.5795 13.3875 27.579 13.5677C27.5785 13.7403 27.5199 13.8869 27.4033 14.0073C27.2867 14.1203 27.1412 14.177 26.9668 14.1775L23.2608 14.1882C23.0719 14.1887 22.9231 14.1291 22.8145 14.0093C22.7058 13.8895 22.6518 13.7358 22.6523 13.5481C22.6529 13.3604 22.7188 13.1951 22.85 13.0521L25.234 10.4215C25.5037 10.1205 25.7154 9.81207 25.8689 9.49633C26.0297 9.18058 26.1105 8.90634 26.1112 8.67362C26.1123 8.29827 26.0078 7.99829 25.7977 7.77369C25.5877 7.54158 25.3083 7.42603 24.9595 7.42703C24.8214 7.42743 24.6796 7.46162 24.5341 7.5296C24.3886 7.59758 24.2466 7.69183 24.1081 7.81234C23.977 7.93283 23.853 8.07207 23.7363 8.23005C23.6488 8.35041 23.5613 8.42574 23.474 8.45601C23.3868 8.48629 23.3068 8.50154 23.2341 8.50175C23.0742 8.50221 22.9255 8.44258 22.7877 8.32287C22.6573 8.19563 22.5924 8.04943 22.5929 7.88427C22.5932 7.75665 22.6336 7.63267 22.7139 7.51233C22.8014 7.39196 22.9071 7.26779 23.0311 7.13982C23.2133 6.95162 23.4172 6.78588 23.6429 6.6426C23.8686 6.49931 24.1015 6.38979 24.3415 6.31403C24.5815 6.23076 24.8142 6.1888 25.0395 6.18815C25.5263 6.18675 25.9475 6.28688 26.303 6.48854C26.6657 6.68268 26.9446 6.96339 27.1397 7.33066C27.3349 7.69044 27.4317 8.11805 27.4302 8.61352C27.429 9.0264 27.3077 9.48843 27.0664 9.9996C26.8324 10.5032 26.5149 10.9771 26.1139 11.4212L24.6376 13.0469L24.518 12.9459L26.9705 12.9389Z"
          fill="#1A4E2B"
        />
      </g>
      <g filter={`url(#${uid}-2)`}>
        <rect
          width="14.7007"
          height="14.2899"
          rx="2.75513"
          transform="matrix(0.996406 -0.0847013 0.0896802 0.995971 2.24274 17.4151)"
          fill="#1F5E34"
          shapeRendering="crispEdges"
        />
        <path
          d="M8.30845 25.7201C8.36848 25.7202 8.43186 25.7304 8.49861 25.7505C8.57202 25.7707 8.65216 25.8109 8.73901 25.8711C8.85261 25.958 8.98619 26.0349 9.13976 26.1019C9.29999 26.169 9.48349 26.2027 9.69024 26.2032C9.897 26.2037 10.0903 26.1542 10.2701 26.0547C10.4566 25.9485 10.6096 25.8023 10.7292 25.616C10.8488 25.423 10.9082 25.1933 10.9076 24.9267C10.9069 24.6735 10.8531 24.4635 10.7459 24.2966C10.6455 24.1298 10.5084 24.0028 10.3348 23.9158C10.1679 23.8288 9.98767 23.785 9.79425 23.7845C9.64752 23.7842 9.52417 23.7972 9.42419 23.8236C9.33088 23.8501 9.23758 23.8798 9.14429 23.9129C9.05766 23.9394 8.95431 23.9524 8.83426 23.9521C8.68086 23.9518 8.56068 23.8982 8.47371 23.7913C8.3934 23.6845 8.35307 23.5578 8.3527 23.4112C8.35247 23.3179 8.36894 23.2347 8.4021 23.1614C8.44194 23.0882 8.49843 23.0084 8.57158 22.922L10.3277 21.057L10.5984 21.2876L8.1373 21.2816C7.97723 21.2812 7.8437 21.2276 7.73673 21.1207C7.62975 21.0139 7.57606 20.8804 7.57566 20.7205C7.57528 20.5673 7.62832 20.4408 7.73478 20.3411C7.84123 20.2347 7.97448 20.1817 8.13455 20.1821L11.1959 20.1895C11.4026 20.19 11.5562 20.2471 11.6565 20.3606C11.7635 20.4741 11.8172 20.6175 11.8176 20.7908C11.8179 20.8774 11.7947 20.964 11.7483 21.0505C11.7018 21.1303 11.6453 21.2035 11.5787 21.27L9.81271 23.1649L9.54174 22.8244C9.61503 22.7912 9.715 22.7615 9.84165 22.7351C9.97497 22.7088 10.085 22.6957 10.1717 22.6959C10.5652 22.6969 10.9056 22.801 11.1929 23.0083C11.4869 23.2089 11.711 23.4727 11.8652 23.7996C12.026 24.1198 12.1069 24.4665 12.1079 24.8397C12.1091 25.3328 12.0001 25.759 11.7809 26.1183C11.5617 26.4776 11.2523 26.7534 10.8526 26.9457C10.4529 27.138 9.98627 27.2335 9.45271 27.2322C9.20594 27.2316 8.96242 27.201 8.72217 27.1405C8.48192 27.0799 8.27496 26.9994 8.1013 26.8991C7.95438 26.8187 7.85412 26.7319 7.80053 26.6384C7.75359 26.5384 7.73001 26.445 7.7298 26.3584C7.72941 26.2051 7.78241 26.062 7.88879 25.929C8.00183 25.7893 8.14171 25.7197 8.30845 25.7201Z"
          fill="#A4D6A3"
        />
      </g>
      <g filter={`url(#${uid}-3)`}>
        <rect
          width="14.7018"
          height="14.2888"
          rx="2.75513"
          transform="matrix(0.9977 0.0677868 -0.0717828 0.99742 17.6143 18.0675)"
          fill="#F1EEE0"
          shapeRendering="crispEdges"
        />
        <path
          d="M24.2924 20.4405C27.3316 20.4174 29.8138 22.864 29.8347 25.9032C29.8553 28.9424 27.4065 31.422 24.3673 31.4404C21.3316 31.4586 18.8547 29.0139 18.8338 25.9781C18.8131 22.9423 21.2567 20.4639 24.2924 20.4405ZM24.4571 22.4929C24.2065 22.5291 23.9862 22.6816 23.9668 22.9472C23.8986 23.8823 23.8795 24.8306 23.8216 25.7658L22.9293 26.9702C22.8088 27.1315 22.4678 27.5693 22.3903 27.7253C22.3463 27.8127 22.3307 27.9116 22.3443 28.0085C22.3644 28.1487 22.4404 28.2751 22.5552 28.358C22.6651 28.4367 22.7606 28.4587 22.8915 28.4593C23.2301 28.4001 23.3132 28.2029 23.502 27.9462C23.9053 27.3981 24.3107 26.851 24.7109 26.3006C24.7675 26.2222 24.8273 26.1381 24.8379 26.0398C24.8541 25.9416 24.8627 25.8415 24.8689 25.7412L24.974 23.5709C24.9829 23.3837 25.0114 23.0685 24.9788 22.8857C24.9402 22.6712 24.6816 22.4931 24.4571 22.4929Z"
          fill="#EF99A4"
        />
      </g>
      <defs>
        <filter
          id={`${uid}-0`}
          x="1.21593e-05"
          y="-1.37687e-05"
          width="17.8525"
          height="17.4354"
          filterUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
        >
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feColorMatrix
            in="SourceAlpha"
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy="0.39359" />
          <feGaussianBlur stdDeviation="0.78718" />
          <feComposite in2="hardAlpha" operator="out" />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0.0470588 0 0 0 0 0.0470588 0 0 0 0 0.0509804 0 0 0 0.101961 0"
          />
          <feBlend
            mode="normal"
            in2="BackgroundImageFix"
            result="effect1_dropShadow_411_251"
          />
          <feBlend
            mode="normal"
            in="SourceGraphic"
            in2="effect1_dropShadow_411_251"
            result="shape"
          />
        </filter>
        <filter
          id={`${uid}-1`}
          x="15.8397"
          y="1.30077"
          width="19.309"
          height="18.8505"
          filterUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
        >
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feColorMatrix
            in="SourceAlpha"
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy="0.39359" />
          <feGaussianBlur stdDeviation="0.78718" />
          <feComposite in2="hardAlpha" operator="out" />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0.0470588 0 0 0 0 0.0470588 0 0 0 0 0.0509804 0 0 0 0.101961 0"
          />
          <feBlend
            mode="normal"
            in2="BackgroundImageFix"
            result="effect1_dropShadow_411_251"
          />
          <feBlend
            mode="normal"
            in="SourceGraphic"
            in2="effect1_dropShadow_411_251"
            result="shape"
          />
        </filter>
        <filter
          id={`${uid}-2`}
          x="0.668378"
          y="14.9892"
          width="19.0781"
          height="18.6262"
          filterUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
        >
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feColorMatrix
            in="SourceAlpha"
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy="0.39359" />
          <feGaussianBlur stdDeviation="0.78718" />
          <feComposite in2="hardAlpha" operator="out" />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0.0470588 0 0 0 0 0.0470588 0 0 0 0 0.0509804 0 0 0 0.101961 0"
          />
          <feBlend
            mode="normal"
            in2="BackgroundImageFix"
            result="effect1_dropShadow_411_251"
          />
          <feBlend
            mode="normal"
            in="SourceGraphic"
            in2="effect1_dropShadow_411_251"
            result="shape"
          />
        </filter>
        <filter
          id={`${uid}-3`}
          x="15.0143"
          y="16.8867"
          width="18.8424"
          height="18.3972"
          filterUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
        >
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feColorMatrix
            in="SourceAlpha"
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy="0.39359" />
          <feGaussianBlur stdDeviation="0.78718" />
          <feComposite in2="hardAlpha" operator="out" />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0.0470588 0 0 0 0 0.0470588 0 0 0 0 0.0509804 0 0 0 0.101961 0"
          />
          <feBlend
            mode="normal"
            in2="BackgroundImageFix"
            result="effect1_dropShadow_411_251"
          />
          <feBlend
            mode="normal"
            in="SourceGraphic"
            in2="effect1_dropShadow_411_251"
            result="shape"
          />
        </filter>
      </defs>
    </svg>
  );
};
NumbersIconReadingFluency.displayName = 'NumbersIconReadingFluency';
