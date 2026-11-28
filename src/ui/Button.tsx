import type { ComponentProps, ReactNode } from 'react';
import type { Tone } from './tones';

type Props = Omit<ComponentProps<'button'>, 'children'> & {
  tone?: Tone;
  icon?: ReactNode;
  block?: boolean;
  wrapClassName?: string;
  children?: ReactNode;
};

/**
 * Tactile 3D button. The 4px lip is a box-shadow and the wrapper reserves it, so on press the face
 * sinks 4px into the lip (CSS, 70 ms, as in STRATA) and nothing around it moves.
 */
export function Button({ tone = 'ink', icon, block, wrapClassName, children, className, type = 'button', ...rest }: Props) {
  return (
    <span className={`btn-wrap${block ? ' btn-block' : ''}${wrapClassName ? ` ${wrapClassName}` : ''}`}>
      <button type={type} className={`btn btn-3d tone-${tone}${className ? ` ${className}` : ''}`} {...rest}>
        {icon}
        {children != null && <span>{children}</span>}
      </button>
    </span>
  );
}
