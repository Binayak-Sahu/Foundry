import { motion } from 'motion/react';
import type { ComponentProps, ReactNode } from 'react';
import { useSettings } from '../app/settingsContext';
import { reducedFade, tactilePress } from './motion';

type Tone = 'accent' | 'running' | 'neutral';
type Props = Omit<ComponentProps<typeof motion.button>, 'children'> & {
  tone?: Tone;
  icon?: ReactNode;
  block?: boolean;
  wrapClassName?: string;
  children?: ReactNode;
};

/** Tactile 3D button (DESIGN.md §4). The 52px wrapper keeps layout fixed while the face sinks 2px. */
export function Button({ tone = 'accent', icon, block, wrapClassName, children, className, ...rest }: Props) {
  const { reduced } = useSettings();
  return (
    <span className={`btn-wrap${block ? ' btn-block' : ''}${wrapClassName ? ` ${wrapClassName}` : ''}`}>
      <motion.button
        type="button"
        className={`btn btn-${tone}${className ? ` ${className}` : ''}`}
        whileTap={reduced ? { opacity: 0.8 } : { y: 2, height: 50, borderBottomWidth: 2 }}
        transition={reduced ? reducedFade : tactilePress}
        {...rest}
      >
        {icon}
        {children != null && <span>{children}</span>}
      </motion.button>
    </span>
  );
}
