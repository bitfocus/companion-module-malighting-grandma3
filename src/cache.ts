// src/cache.ts
import type { SequenceState } from './sequenceFeedback.js'

/** State of all sequences that grandMA3 has sent feedback for, keyed by sequence number. */
export type SequenceCache = Map<number, SequenceState>
