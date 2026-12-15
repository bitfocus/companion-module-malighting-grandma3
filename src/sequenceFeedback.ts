// Parsing of grandMA3 native "Object Playback Feedback" for sequences.
// Format (grandMA3 OSC API, v2.2.1.1):
//   /[prefix/]<seqBase>.X ,sis <KeyFn>, 0|1, "<SeqName> <CueNumber> <CueName>"  (3rd arg missing for "Off")
//   /[prefix/]<seqBase>.X ,sif <FaderFn>, handle, 0.0 … 100.0                    (absolute fader)
//   /[prefix/]<seqBase>.X ,sii <FaderFn>, handle, -100 … 100                     (relative, rotary knob)

export const DEFAULT_SEQUENCE_ADDRESS = '14.14.1.6'

/** Converts an action/feedback option value to text. Objects/arrays/null become an empty string. */
export function optionText(value: unknown): string {
	if (typeof value === 'string') return value
	if (typeof value === 'number' || typeof value === 'boolean') return String(value)
	return ''
}

export type SequenceState = {
	/** latched || momentary */
	active: boolean
	/** sequence switched on via Go/On/Toggle/FaderMaster */
	latched: boolean
	/** sequence temporarily on via Flash/Temp/Swop/FaderTemp */
	momentary: boolean
	fader?: number
	name?: string
	cueNumber?: string
	cueName?: string
	/** raw "<SeqName> <CueNumber> <CueName>" string as sent by grandMA3 */
	raw?: string
	lastKey?: string
}

const OFF_KEYS = new Set(['Off'])
const TOGGLE_KEYS = new Set(['Toggle'])
const MOMENTARY_KEYS = new Set(['Flash', 'Temp', 'Swop'])
const ON_KEYS = new Set(['On', 'Top', 'Goto'])

const escapeRegex = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Returns the sequence number if the address belongs to a sequence, otherwise null.
 * Accepts "/<path>" and "/<prefix>/<path>". If outputPrefix is set, the prefix must match.
 */
export function parseSequenceAddress(address: string, outputPrefix: string, seqBase: string): number | null {
	if (typeof address !== 'string') return null
	const parts = address.split('/').filter((p) => p.length > 0)

	let path: string
	if (parts.length === 1) {
		if (outputPrefix) return null
		path = parts[0]
	} else if (parts.length === 2) {
		if (outputPrefix && parts[0] !== outputPrefix) return null
		path = parts[1]
	} else {
		return null
	}

	const base = (seqBase || DEFAULT_SEQUENCE_ADDRESS).trim().replace(/^\/+|\.+$/g, '')
	const match = new RegExp(`^${escapeRegex(base)}\\.(\\d+)$`).exec(path)
	if (!match) return null

	const seq = Number(match[1])
	return Number.isInteger(seq) && seq > 0 ? seq : null
}

/** Splits "<SeqName> <CueNumber> <CueName>". Greedy name, so default cue names like "Cue 3" work. */
export function parseCueInfo(raw: string): { name?: string; cueNumber?: string; cueName?: string } {
	const match = /^(.+) (\d+(?:\.\d+)?) (.*)$/.exec(raw)
	if (!match) return {}
	return { name: match[1], cueNumber: match[2], cueName: match[3] }
}

const toNumber = (v: unknown): number | null => {
	if (typeof v === 'number' && Number.isFinite(v)) return v
	if (typeof v === 'boolean') return v ? 1 : 0
	return null
}

const clamp = (v: number): number => Math.min(100, Math.max(0, v))

export function emptySequenceState(): SequenceState {
	return { active: false, latched: false, momentary: false }
}

/** Applies one feedback message to the previous state. Returns null if the message is not understood. */
export function applySequenceMessage(
	prev: SequenceState | undefined,
	args: unknown[],
	typeTags?: string,
): SequenceState | null {
	const fn = args[0]
	const second = toNumber(args[1])
	if (typeof fn !== 'string' || second === null) return null

	const next: SequenceState = { ...(prev ?? emptySequenceState()) }

	if (fn.startsWith('Fader')) {
		const value = toNumber(args[2])
		if (value === null) return null
		const isRelative = isRelativeFaderMessage(second, typeTags)

		if (fn === 'FaderMaster') {
			if (isRelative) {
				if (next.fader === undefined) return next
				next.fader = clamp(next.fader + value)
			} else {
				next.fader = clamp(value)
			}
			next.latched = next.fader > 0
		} else if (fn === 'FaderTemp') {
			if (!isRelative) next.momentary = value > 0
		} else {
			return next
		}
	} else {
		const pressed = second === 1
		next.lastKey = fn

		if (pressed) {
			if (OFF_KEYS.has(fn)) {
				next.latched = false
			} else if (TOGGLE_KEYS.has(fn)) {
				next.latched = !next.latched
			} else if (MOMENTARY_KEYS.has(fn)) {
				next.momentary = true
			} else if (ON_KEYS.has(fn) || fn.startsWith('Go')) {
				next.latched = true
			}
		} else if (MOMENTARY_KEYS.has(fn)) {
			next.momentary = false
		}

		if (typeof args[2] === 'string' && args[2].length > 0) {
			next.raw = args[2]
			const info = parseCueInfo(args[2])
			if (info.cueNumber !== undefined) {
				next.name = info.name
				next.cueNumber = info.cueNumber
				next.cueName = info.cueName
			}
		}
	}

	next.active = next.latched || next.momentary
	return next
}

/** "sii" = relative move (rotary knob), "sif" = absolute fader position. */
function isRelativeFaderMessage(handle: number, typeTags?: string): boolean {
	if (typeof typeTags === 'string' && typeTags.length >= 3) return typeTags.charAt(2) === 'i'
	// Without type tags: handle 0 is only used by physical rotary knobs (relative)
	return handle === 0
}

/** Reads the OSC type tag string (without the leading ",") from a raw OSC message packet. */
export function readOscTypeTags(packet: Buffer): string | undefined {
	const addressEnd = packet.indexOf(0)
	if (addressEnd < 0) return undefined
	const tagStart = (Math.floor(addressEnd / 4) + 1) * 4
	if (packet[tagStart] !== 0x2c) return undefined // ','
	const tagEnd = packet.indexOf(0, tagStart)
	if (tagEnd < 0) return undefined
	return packet.toString('ascii', tagStart + 1, tagEnd)
}
