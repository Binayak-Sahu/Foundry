// DESIGN.md §5 — the only springs in the app. Copied verbatim; do not tweak values here without DESIGN.md.
import type { Transition } from 'motion/react';

export const tactilePress = { type: 'spring', stiffness: 500, damping: 30, mass: 0.6 } as const; // buttons, options, chips
export const stageSlide = { type: 'spring', stiffness: 300, damping: 32, mass: 1 } as const; // card → card, screen transitions
export const feedbackSheet = { type: 'spring', stiffness: 400, damping: 36, mass: 0.9 } as const; // correct/incorrect sheet
export const machineBuilt = { type: 'spring', stiffness: 220, damping: 14, mass: 1 } as const; // the one big celebratory bounce
export const scoreTick = { duration: 0.6, ease: [0.22, 1, 0.36, 1] } as const; // number count-up

export const springs = { tactilePress, stageSlide, feedbackSheet, machineBuilt, scoreTick } as const;
export type SpringName = keyof typeof springs;

/** Reduced motion: every spring becomes a 0.15 s fade (DESIGN.md §5). */
export const reducedFade = { duration: 0.15 } as const satisfies Transition;
