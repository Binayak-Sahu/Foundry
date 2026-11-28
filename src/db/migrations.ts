// Dexie store definitions per schema version. NEVER edit a past version: add SCHEMA_V2 + .upgrade().
export const SCHEMA_V1 = {
  settings: 'id',
  machines: 'topicId, status',
  cardStates: 'cardId, due, topicId',
  attempts: '++id, pyqId, at, mode',
  lessonProgress: 'topicId',
  testRuns: '++id, kind, subject, at',
  science: 'date',
  wallet: 'id',
  research: 'nodeId',
  modules: 'id, subject',
  rating: 'id',
  daily: 'date',
  meta: 'key',
} as const;
