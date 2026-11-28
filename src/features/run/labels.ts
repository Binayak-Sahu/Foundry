import type { CardStatus } from '../../db/types';

export const CARD_KIND_LABEL = { ore: 'New card', maintenance: 'Review', ahead: 'Review ahead' } as const;
export const STATUS_LABEL: Record<CardStatus, string> = { ore: 'Ore', assembled: 'Assembled', running: 'Running', hardened: 'Hardened' };
