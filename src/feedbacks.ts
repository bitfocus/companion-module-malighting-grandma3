import type { ModuleInstance } from './main.js'

export const SEQUENCE_FEEDBACK_IDS = ['sequence_active', 'sequence_fader', 'sequence_cue']

export function UpdateFeedbacks(self: ModuleInstance): void {
	self.setFeedbackDefinitions({
		sequence_active: {
			type: 'boolean',
			name: 'Check if a sequence is active',
			description: 'Based on the native OSC playback feedback of grandMA3 (OSC line with "Send" = Yes).',
			defaultStyle: {
				bgcolor: 0x00ff00,
				color: 0x000000,
			},
			options: [
				{
					type: 'number',
					label: 'Sequence Number',
					id: 'sequence_number',
					min: 1,
					max: 9999,
					default: 1,
				},
			],
			callback: (feedback) => {
				const state = self.seqCache.get(Number(feedback.options.sequence_number))
				return state?.active === true
			},
		},
		sequence_fader: {
			type: 'boolean',
			name: 'Check the master fader level of a sequence',
			defaultStyle: {
				bgcolor: 0xffa500,
				color: 0x000000,
			},
			options: [
				{
					type: 'number',
					label: 'Sequence Number',
					id: 'sequence_number',
					min: 1,
					max: 9999,
					default: 1,
				},
				{
					type: 'dropdown',
					label: 'Comparison',
					id: 'operator',
					default: '>',
					choices: [
						{ id: '>', label: '>' },
						{ id: '>=', label: '>=' },
						{ id: '=', label: '=' },
						{ id: '<=', label: '<=' },
						{ id: '<', label: '<' },
					],
				},
				{
					type: 'number',
					label: 'Fader value (%)',
					id: 'value',
					min: 0,
					max: 100,
					default: 0,
				},
			],
			callback: (feedback) => {
				const fader = self.seqCache.get(Number(feedback.options.sequence_number))?.fader
				if (fader === undefined) return false
				const value = Number(feedback.options.value)
				switch (feedback.options.operator) {
					case '>':
						return fader > value
					case '>=':
						return fader >= value
					case '=':
						return Math.abs(fader - value) < 0.05
					case '<=':
						return fader <= value
					case '<':
						return fader < value
					default:
						return false
				}
			},
		},
		sequence_cue: {
			type: 'boolean',
			name: 'Check the current cue of a sequence',
			defaultStyle: {
				bgcolor: 0x0000ff,
				color: 0xffffff,
			},
			options: [
				{
					type: 'number',
					label: 'Sequence Number',
					id: 'sequence_number',
					min: 1,
					max: 9999,
					default: 1,
				},
				{
					type: 'textinput',
					label: 'Cue Number',
					id: 'cue_number',
					default: '1',
					useVariables: true,
				},
			],
			callback: async (feedback, context) => {
				const state = self.seqCache.get(Number(feedback.options.sequence_number))
				if (!state?.cueNumber) return false
				const wanted = (await context.parseVariablesInString(String(feedback.options.cue_number ?? ''))).trim()
				if (wanted === '') return false
				// compare numerically so "1" matches "1.0"
				const a = Number(wanted)
				const b = Number(state.cueNumber)
				return Number.isFinite(a) && Number.isFinite(b) ? a === b : wanted === state.cueNumber
			},
		},
	})
}
