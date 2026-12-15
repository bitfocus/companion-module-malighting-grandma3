import type { CompanionVariableDefinition, CompanionVariableValues } from '@companion-module/base'
import type { ModuleInstance } from './main.js'
import type { SequenceState } from './sequenceFeedback.js'

export function UpdateVariableDefinitions(self: ModuleInstance): void {
	const definitions: CompanionVariableDefinition[] = [
		{ variableId: 'last_seq', name: 'Number of the last sequence grandMA3 sent feedback for' },
	]

	const sequences = [...self.seqCache.keys()].sort((a, b) => a - b)
	for (const seq of sequences) {
		definitions.push(
			{ variableId: `seq_${seq}_active`, name: `Sequence ${seq}: active (true/false)` },
			{ variableId: `seq_${seq}_fader`, name: `Sequence ${seq}: master fader (0-100)` },
			{ variableId: `seq_${seq}_cue`, name: `Sequence ${seq}: current cue number` },
			{ variableId: `seq_${seq}_cue_name`, name: `Sequence ${seq}: current cue name` },
			{ variableId: `seq_${seq}_name`, name: `Sequence ${seq}: name` },
			{ variableId: `seq_${seq}_info`, name: `Sequence ${seq}: raw info "<name> <cue number> <cue name>"` },
		)
	}

	self.setVariableDefinitions(definitions)
}

export function sequenceVariableValues(seq: number, state: SequenceState): CompanionVariableValues {
	return {
		last_seq: seq,
		[`seq_${seq}_active`]: state.active,
		[`seq_${seq}_fader`]: state.fader !== undefined ? Math.round(state.fader * 10) / 10 : undefined,
		[`seq_${seq}_cue`]: state.cueNumber,
		[`seq_${seq}_cue_name`]: state.cueName,
		[`seq_${seq}_name`]: state.name,
		[`seq_${seq}_info`]: state.raw,
	}
}
