import type { SomeCompanionConfigField } from '@companion-module/base'
import { DEFAULT_SEQUENCE_ADDRESS } from './sequenceFeedback.js'

export type ModuleConfig = {
	host: string
	port: number
	inputPrefix: string
	outputPrefix: string
	feedbackPort: number
	sequenceAddress: string
}

export function GetConfigFields(): SomeCompanionConfigField[] {
	return [
		{
			type: 'static-text',
			id: 'info',
			width: 12,
			label: 'Information',
			value:
				'This module uses OSC in grandMA3. For more information please visit <a href="https://help.malighting.com/grandMA3/2.3/HTML/remote_inputs_osc.html" target="_blank">this link</a>.<br>' +
				'<br>Here is an short explanaiton for the configuration fields below:' +
				'<br>- gMA3 Input Port / Prefix = Companion -> gMA3' +
				'<br>- gMA3 Output Port / Prefix = gMA3 -> Companion<br>' +
				'<br><b>Important:</b> Prefixes are only being considered if they are set, if not, any message gets through.<br>' +
				'<br><b>Feedback:</b> Create a second OSC line in grandMA3 (Menu -> In & Out -> OSC) with "Send" = Yes, ' +
				'"Enable Output" = Yes, Destination IP = the IP of this Companion machine and Port = the Output Port below. ' +
				'grandMA3 then sends sequence playback actions (keys, faders, current cue) natively, no plugin needed.',
		},
		{
			type: 'textinput',
			id: 'host',
			label: 'grandMA3 Console IP / Hostname',
			width: 6,
			minLength: 1,
			default: '127.0.0.1',
		},
		{
			type: 'number',
			id: 'port',
			label: 'grandMA3 Input Port',
			width: 6,
			min: 1,
			max: 65535,
			asInteger: true,
			clampValues: true,
			default: 8081,
		},
		{
			type: 'textinput',
			id: 'inputPrefix',
			label: 'grandMA3 Input Prefix',
			width: 6,
			default: '',
		},
		{
			type: 'number',
			id: 'feedbackPort',
			label: 'grandMA3 Output Port',
			width: 6,
			min: 1,
			max: 65535,
			asInteger: true,
			clampValues: true,
			default: 8082,
		},
		{
			type: 'textinput',
			id: 'outputPrefix',
			label: 'grandMA3 Output Prefix',
			width: 6,
			default: '',
		},
		{
			type: 'textinput',
			id: 'sequenceAddress',
			label: 'Sequence address (feedback)',
			tooltip:
				'Enumerated address of the sequence pool, without the sequence number. ' +
				'It can change between grandMA3 versions. Check it with: Lua "Printf(GetObject(\'Sequence 1\'):Addr())" ' +
				'and remove the last number.',
			width: 6,
			default: DEFAULT_SEQUENCE_ADDRESS,
			regex: '/^\\d+(\\.\\d+)*$/',
		},
	]
}
