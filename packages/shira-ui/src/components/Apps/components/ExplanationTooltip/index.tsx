import { FunctionComponent, RefObject, useEffect, useRef, useState } from "react"
import styled from 'styled-components';
import './styles.css'

import { Explanation } from "../../../../domain/explanation";
import { arrow, autoUpdate, flip, offset, shift, size, useFloating } from "@floating-ui/react";

interface Props {
  explanation: Explanation
  explanationNumber?: number
  showExplanations?: boolean
  referenceRoot?: RefObject<HTMLElement>
}

const ExplanationTooltip: FunctionComponent<Props> = ({
  explanation,
  explanationNumber,
  showExplanations,
  referenceRoot,
}) => {

  const arrowRef = useRef(null);

  const referenceElementRef = useRef<HTMLElement | null>(null);
  const [boundary, setBoundary] = useState<HTMLElement | null>(null);
  const getReference = (index: string | number | undefined) =>
    (referenceRoot?.current ?? document).querySelector(`[data-explanation="${index}"]`) as HTMLElement | null;

  const getExplanations = () =>
    (referenceRoot?.current ?? document).querySelectorAll('[data-explanation]') as NodeListOf<HTMLElement>;

  const getFooterHeight = () =>
    (document.querySelector('[data-quiz-footer]') as HTMLElement | null)?.getBoundingClientRect().height ?? 0;

  const isUrl = (text: string) => {
    if (!text || text.length === 0) return false;
    try {
      new URL(text);
      return true;
    } catch {
      return text.startsWith('http://') || text.startsWith('https://') || text.startsWith('www.');
    }
  };

  const { refs, floatingStyles, update, middlewareData, placement } = useFloating({
    placement: 'bottom',
    middleware: [
      offset(8),
      flip(() => ({
        fallbackPlacements: ['top', 'bottom'],
        boundary: boundary ?? undefined,
        padding: { bottom: getFooterHeight() },
      })),
      shift(() => ({
        boundary: boundary ?? undefined,
        padding: { bottom: getFooterHeight() },
      })),
      size(() => ({
        boundary: boundary ?? undefined,
        padding: { bottom: getFooterHeight() },
        apply({ availableWidth, elements }) {
          const maxTooltipWidth = boundary?.clientWidth ?? availableWidth;
          elements.floating.style.maxWidth = `${Math.max(0, maxTooltipWidth)}px`;
        },
      })),
      arrow({ element: arrowRef }),
    ],
    whileElementsMounted: autoUpdate
  });

  useEffect(() => {
    const referenceElement = getReference(explanation.index);
    referenceElementRef.current = referenceElement;
    refs.setReference(referenceElement);
    const phoneBoundary = referenceElement?.closest('[data-explanation-boundary]');
    setBoundary(phoneBoundary instanceof HTMLElement ? phoneBoundary : null);
  }, [explanation.index, referenceRoot]);

  useEffect(() => {
    const referenceElement = getReference(explanation.index);

    if (showExplanations && parseInt(explanation.index) === explanationNumber) {
      referenceElement?.scrollIntoView?.({ behavior: 'smooth' })
    }
  }, [explanationNumber, showExplanations, explanation.index, referenceRoot])

  useEffect(() => {
    const references = (referenceRoot?.current ?? document).querySelectorAll(`[data-explanation="${explanationNumber}"]`) as NodeListOf<HTMLElement>
    const explanations = getExplanations()
    let parentDiv: HTMLElement | null = null

    // here we should remove the background color from all the explanations
    explanations.forEach(e => {
      e.style.zIndex = '0'
      e.style.background = "transparent"

      // Restore the original inline text color when the explanation highlight is removed.
      const originalColor = e.dataset.explanationOriginalColor;
      if (originalColor !== undefined) {
        if (originalColor) e.style.color = originalColor;
        else e.style.removeProperty('color');
        delete e.dataset.explanationOriginalColor;
      }

      parentDiv = e.parentElement as HTMLElement;
      if (parentDiv) {
        parentDiv.style.zIndex = '0';
      }
    })

    // here we should highlight the current explanation
    references.forEach(reference => {
      if (reference && showExplanations) {
        parentDiv = reference.parentElement as HTMLElement;
        reference.style.zIndex = '4';
        reference.style.position = 'relative';
        reference.style.background = "white"

        // Override a white background on a highlighted element so its text remains readable
        if (getComputedStyle(reference).color === 'rgb(255, 255, 255)') {
          if (reference.dataset.explanationOriginalColor === undefined) {
            reference.dataset.explanationOriginalColor = reference.style.color;
          }
          reference.style.color = '#242424';
        }

        if (parentDiv) {
          parentDiv.style.zIndex = '4';
        }
      }
    })

    // recheck ref position since images take a second to load
    update && update()
  }, [explanationNumber, showExplanations, referenceRoot, update])

  return (
    <Wrapper
      ref={refs.setFloating}
      id={`explanation-${explanation.index}`}
      className="tooltip"
      style={floatingStyles}
      hide={parseInt(explanation.index) !== explanationNumber || !showExplanations}
    >

      <Arrow
        ref={arrowRef}
        $x={middlewareData.arrow?.x}
        $y={middlewareData.arrow?.y}
        $side={placement.split('-')[0] as 'top' | 'bottom' | 'left' | 'right'}
      />

      <TooltipContent isUrl={isUrl(explanation.text)}>
        {explanation.text}
      </TooltipContent>
    </Wrapper>
  )
}

const Wrapper = styled('div') <{ hide: boolean }>`
  ${props => props.hide && `
    visibility: hidden;
    > #arrow::before {
      visibility: hidden;
    }
  `}
`

const TooltipContent = styled.div<{ isUrl: boolean }>`
  line-height: 1.4;
  
  ${props => props.isUrl ? `
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 280px;
  ` : `
    white-space: pre-wrap;
    word-wrap: break-word;
    max-width: 280px;
  `}

  max-height: 600px;
  overflow-y: auto;
`

export const Arrow = styled.div<{
  $x?: number;
  $y?: number;
  $side: 'top' | 'bottom' | 'left' | 'right';
}>`
  pointer-events: none;
  position: absolute;
  width: 20px;
  height: 20px;
  background: #9FB747;

  /* $x/$y come from floating-ui's arrow middleware, which always returns physical
     viewport pixel offsets (measured via getBoundingClientRect), not logical/reading-
     direction values — keeping "left"/"top" here is correct even under RTL. */
  ${({ $x }) => ($x != null ? `left: ${$x}px;` : '')}
  ${({ $y }) => ($y != null ? `top: ${$y}px;` : '')}

  /* $side is placement.split('-')[0] from floating-ui, i.e. the physical side the
     tooltip actually landed on in the viewport (not a logical side we chose), so the
     map below is already keyed off the physical side and needs no RTL adjustment. */
  ${({ $side }) => {
    const map = {
      top: 'bottom',
      bottom: 'top',
      left: 'right',
      right: 'left',
    }
    return `${map[$side]}: -10px;`
  }}

  ${({ $side }) => {
    const clipPaths: Record<string, string> = {
      bottom: 'clip-path: polygon(50% 0%, 100% 50%, 0% 50%);',
      top: 'clip-path: polygon(0% 50%, 100% 50%, 50% 100%);',
      left: 'clip-path: polygon(50% 0%, 100% 50%, 50% 100%);',
      right: 'clip-path: polygon(50% 0%, 0% 50%, 50% 100%);',
    }
    return clipPaths[$side]
  }}
`;

export default ExplanationTooltip
