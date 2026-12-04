import { useId, type FC } from 'react';
import type { ReadingFluencyIconProps } from './types';

/**
 * Ícone do modo LER do menu do Papolê (AE-3391): as letras "A", "B" e "C" em círculos coloridos. Ilustração multicolor com cores fixas; os ids das sombras levam o `useId` para várias instâncias não colidirem. Arte 34×35: `size` define a largura e a altura, e o desenho fica centralizado.
 * `aria-hidden` por ser decorativo; quem usa em botão deve prover o rótulo.
 */
export const LettersIconReadingFluency: FC<ReadingFluencyIconProps> = ({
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
      viewBox="0 0 34 35"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <g filter={`url(#${uid}-0)`}>
        <rect
          x="1.57437"
          y="1.18076"
          width="15"
          height="15"
          rx="7.5"
          fill="#EF99A4"
          shapeRendering="crispEdges"
        />
        <path
          d="M8.87884 5.11689L6.27696 13.6035C6.22358 13.8139 6.12309 13.9861 5.97547 14.1202C5.83739 14.2424 5.67773 14.3131 5.49649 14.3321C5.20862 14.3623 4.987 14.3047 4.83162 14.1593C4.67624 14.014 4.58624 13.824 4.56163 13.5894C4.55156 13.4935 4.55693 13.3905 4.57773 13.2805L7.55633 3.29928C7.61925 3.0771 7.72985 2.89842 7.88812 2.76325C8.05707 2.62695 8.24394 2.55884 8.44875 2.55891C8.64065 2.53877 8.82272 2.57895 8.99495 2.67945C9.17673 2.76816 9.31555 2.90989 9.41144 3.10463L14.3289 12.0633C14.3968 12.1963 14.4368 12.3215 14.4491 12.4388C14.4794 12.7266 14.4075 12.9659 14.2334 13.1566C14.0701 13.3462 13.8765 13.4528 13.6526 13.4763C13.4607 13.4964 13.2786 13.4562 13.1064 13.3557C12.9448 13.2541 12.8108 13.1065 12.7042 12.9129L8.42513 5.26151L8.87884 5.11689ZM6.56799 11.6004L7.25459 9.66897L11.5725 9.21589L12.0694 11.0231L6.56799 11.6004Z"
          fill="#133A20"
        />
      </g>
      <g filter={`url(#${uid}-1)`}>
        <rect
          width="15"
          height="15"
          rx="7.5"
          transform="matrix(0.994826 0.101594 -0.107546 0.9942 18.1535 2.37863)"
          fill="#8C8CEC"
          shapeRendering="crispEdges"
        />
        <path
          d="M26.2899 5.77946C27.2063 5.90187 27.8601 6.20838 28.2513 6.69898C28.6424 7.18958 28.7817 7.85598 28.6692 8.69817C28.6092 9.14798 28.4463 9.53048 28.1807 9.84569C27.9164 10.1513 27.5567 10.3711 27.1015 10.5052C26.6477 10.6296 26.1057 10.6498 25.4756 10.5656L25.6192 9.92726C25.9152 9.96679 26.2483 10.0551 26.6186 10.1923C26.9903 10.3198 27.3386 10.5125 27.6637 10.7702C27.9996 11.0197 28.2572 11.3463 28.4365 11.7501C28.6265 12.1457 28.6832 12.6306 28.6065 13.2048C28.5221 13.8365 28.3481 14.3392 28.0844 14.7131C27.8302 15.0883 27.5214 15.3636 27.1579 15.5391C26.7943 15.7146 26.4159 15.8199 26.0225 15.855C25.6305 15.8806 25.2578 15.8698 24.9046 15.8226L21.3391 15.3463C21.0909 15.3132 20.8917 15.2038 20.7416 15.0181C20.6023 14.8242 20.5493 14.6028 20.5825 14.3539L21.6909 6.05644C21.7242 5.80761 21.8328 5.61269 22.0168 5.47167C22.2117 5.32236 22.4332 5.26428 22.6814 5.29744L26.2899 5.77946ZM25.8059 7.43898L23.257 7.09851L23.4738 6.89368L23.1267 9.49204L22.9722 9.33988L25.5497 9.68418C25.8265 9.72116 26.0869 9.6634 26.3307 9.51089C26.5746 9.35839 26.7195 9.10986 26.7655 8.76533C26.8205 8.35381 26.7551 8.0431 26.5694 7.83321C26.3945 7.61502 26.14 7.48361 25.8059 7.43898ZM25.395 11.3877L22.7888 11.0396L22.9331 10.9419L22.5284 13.971L22.4044 13.8083L25.1251 14.1717C25.5643 14.2304 25.928 14.1621 26.2165 13.9668C26.5062 13.762 26.6824 13.4251 26.745 12.9561C26.8025 12.5255 26.7582 12.203 26.6119 11.9886C26.4656 11.7742 26.2764 11.6272 26.0441 11.5475C25.8118 11.4677 25.5955 11.4145 25.395 11.3877Z"
          fill="#F1EEE0"
        />
      </g>
      <g filter={`url(#${uid}-2)`}>
        <rect
          width="15.7968"
          height="15.353"
          rx="7.67651"
          transform="matrix(0.9977 0.0677868 -0.0717828 0.99742 7.58414 17.045)"
          fill="#F1EEE0"
          shapeRendering="crispEdges"
        />
        <path
          d="M16.1569 19.5957C16.6459 19.6369 17.1137 19.7296 17.5591 19.8737C17.8714 19.9712 18.0703 20.1644 18.1558 20.454C18.2525 20.7423 18.2106 21.0233 18.0291 21.2955C17.908 21.5057 17.7299 21.6377 17.4956 21.6911C17.2725 21.743 17.0342 21.7321 16.7825 21.6586C16.4956 21.5792 16.1952 21.5284 15.8816 21.5065C15.5792 21.4829 15.2642 21.4935 14.9366 21.538C14.3262 21.6209 13.7894 21.7853 13.3279 22.0311C12.8779 22.2752 12.5066 22.5894 12.2136 22.9735C11.9191 23.3473 11.7115 23.7743 11.5924 24.2535C11.4847 24.7312 11.4686 25.2452 11.5433 25.795C11.6309 26.4398 11.8025 26.9874 12.0592 27.437C12.3273 27.8852 12.6589 28.2441 13.0523 28.5136C13.4457 28.7831 13.8908 28.9652 14.3869 29.0593C14.8815 29.1427 15.4058 29.147 15.9594 29.0718C16.2645 29.0304 16.566 28.9615 16.8639 28.8672C17.1618 28.7729 17.4429 28.638 17.7067 28.4622C17.9297 28.3242 18.157 28.2565 18.3873 28.2575C18.6288 28.257 18.8413 28.3408 19.0253 28.5094C19.2872 28.7429 19.404 29.0071 19.3751 29.3016C19.356 29.5842 19.2139 29.8089 18.9486 29.9742C18.6734 30.1515 18.3835 30.3092 18.08 30.4474C17.7865 30.5733 17.4845 30.6791 17.1739 30.7643C16.8647 30.8601 16.546 30.9297 16.2183 30.9742C15.4045 31.0848 14.6136 31.0683 13.8459 30.9249C13.0896 30.78 12.3909 30.5092 11.7499 30.1117C11.1202 29.7127 10.5929 29.1808 10.1689 28.5169C9.74357 27.8425 9.46654 27.0349 9.33873 26.094C9.22818 25.28 9.27362 24.5095 9.47405 23.7824C9.68587 23.0537 10.029 22.4035 10.5041 21.8329C10.9889 21.2501 11.5858 20.7705 12.2944 20.3943C13.0016 20.0075 13.7961 19.7543 14.6777 19.6346C15.1749 19.567 15.6679 19.5544 16.1569 19.5957Z"
          fill="#EF99A4"
        />
      </g>
      <defs>
        <filter
          id={`${uid}-0`}
          x="1.21593e-05"
          y="-1.37687e-05"
          width="18.1487"
          height="18.1487"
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
            result="effect1_dropShadow_411_185"
          />
          <feBlend
            mode="normal"
            in="SourceGraphic"
            in2="effect1_dropShadow_411_185"
            result="shape"
          />
        </filter>
        <filter
          id={`${uid}-1`}
          x="14.966"
          y="1.19786"
          width="19.6843"
          height="19.5856"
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
            result="effect1_dropShadow_411_185"
          />
          <feBlend
            mode="normal"
            in="SourceGraphic"
            in2="effect1_dropShadow_411_185"
            result="shape"
          />
        </filter>
        <filter
          id={`${uid}-2`}
          x="4.9077"
          y="15.8642"
          width="20.0113"
          height="19.5329"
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
            result="effect1_dropShadow_411_185"
          />
          <feBlend
            mode="normal"
            in="SourceGraphic"
            in2="effect1_dropShadow_411_185"
            result="shape"
          />
        </filter>
      </defs>
    </svg>
  );
};
LettersIconReadingFluency.displayName = 'LettersIconReadingFluency';
