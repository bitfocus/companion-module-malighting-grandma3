import {
	InstanceBase,
	InstanceStatus,
	type CompanionActionSchemaWithoutResult,
	type CompanionBooleanFeedbackSchema,
	type CompanionOptionValues,
	type CompanionVariableValues,
	type InstanceTypes,
	type SharedUdpSocket,
	type SomeCompanionConfigField,
} from '@companion-module/base'
import { GetConfigFields, type ModuleConfig } from './config.js'
import { UpdateActions } from './actions.js'
import { UpdateFeedbacks } from './feedbacks.js'
import { UpdateVariableDefinitions, sequenceVariableValues } from './variables.js'
import { decode } from 'node-osc'
import type { SequenceCache } from './cache.js'
import { applySequenceMessage, parseSequenceAddress, readOscTypeTags } from './sequenceFeedback.js'

export { UpgradeScripts } from './upgrades.js'

export interface ModuleTypes extends InstanceTypes {
	config: ModuleConfig
	secrets: undefined
	actions: Record<string, CompanionActionSchemaWithoutResult<CompanionOptionValues>>
	feedbacks: Record<string, CompanionBooleanFeedbackSchema<CompanionOptionValues>>
	variables: CompanionVariableValues
}

export default class ModuleInstance extends InstanceBase<ModuleTypes> {
	config!: ModuleConfig // Setup in init()
	private oscSocket: SharedUdpSocket | null = null
	seqCache: SequenceCache = new Map()

	constructor(internal: unknown) {
		super(internal)
	}

	async init(config: ModuleConfig): Promise<void> {
		this.config = config

		this.seqCache.clear()
		this.updateStatus(InstanceStatus.Connecting)
		this.updateActions()
		this.updateFeedbacks()
		this.updateVariableDefinitions()
		await this.initOSC(config)
	}
	// When module gets deleted
	async destroy(): Promise<void> {
		await this.closeOSC()
		this.seqCache.clear()
		this.log('debug', 'Module destroyed')
	}

	private async closeOSC(): Promise<void> {
		const socket = this.oscSocket
		this.oscSocket = null
		if (!socket) return
		socket.removeAllListeners()
		socket.on('error', () => {})
		await new Promise<void>((resolve) => {
			try {
				socket.close(() => resolve())
			} catch (e) {
				this.log('debug', `OSC close failed: ${e instanceof Error ? e.message : String(e)}`)
				resolve()
			}
		})
	}

	async initOSC(config: ModuleConfig): Promise<void> {
		await this.closeOSC()

		const port = Number(config.feedbackPort)
		if (!Number.isInteger(port) || port < 1 || port > 65535) {
			this.updateStatus(InstanceStatus.BadConfig, `Invalid output port: ${config.feedbackPort}`)
			return
		}

		// The UDP port is owned by Companion (shared socket), so several connections can listen on it.
		const socket = this.createSharedUdpSocket('udp4')
		this.oscSocket = socket

		socket.on('listening', () => {
			this.updateStatus(InstanceStatus.Ok)
			this.log('info', `OSC server listening on port ${port}`)
		})

		socket.on('message', (packet: Buffer) => {
			let decoded: { oscType?: string; address?: string; args?: { value: unknown }[] }
			try {
				decoded = decode(packet) as typeof decoded
			} catch (e) {
				this.log('debug', `OSC: could not decode packet: ${e instanceof Error ? e.message : String(e)}`)
				return
			}
			if (decoded.oscType !== 'message' || typeof decoded.address !== 'string') {
				this.log('debug', 'OSC: ignoring bundle')
				return
			}
			const args = (decoded.args ?? []).map((a) => a.value)
			try {
				this.handleOSCMessage(decoded.address, args, readOscTypeTags(packet))
			} catch (e) {
				this.log('error', `OSC: failed to handle ${decoded.address}: ${e instanceof Error ? e.message : String(e)}`)
			}
		})

		socket.on('error', (err: Error) => {
			this.log('error', `OSC error: ${err.message}`)
			this.updateStatus(InstanceStatus.ConnectionFailure, err.message)
		})

		socket.bind(port)
	}

	handleOSCMessage(address: string, args: unknown[], typeTags?: string): void {
		this.log('debug', `OSC received: ${address} ${typeTags ? ',' + typeTags + ' ' : ''}${JSON.stringify(args)}`)

		const seq = parseSequenceAddress(address, this.config.outputPrefix, this.config.sequenceAddress)
		if (seq === null) return

		const prev = this.seqCache.get(seq)
		const next = applySequenceMessage(prev, args, typeTags)
		if (!next) {
			this.log('debug', `OSC: unknown sequence feedback format for sequence ${seq}`)
			return
		}

		this.seqCache.set(seq, next)
		if (!prev) this.updateVariableDefinitions()
		this.setVariableValues(sequenceVariableValues(seq, next))
		this.checkFeedbacks('sequence_active', 'sequence_fader', 'sequence_cue')

		this.log(
			'debug',
			`Sequence ${seq}: active=${next.active} fader=${next.fader ?? '-'} cue=${next.cueNumber ?? '-'} (${next.lastKey ?? ''})`,
		)
	}

	async configUpdated(config: ModuleConfig): Promise<void> {
		this.config = config
		this.seqCache.clear()
		this.updateActions()
		this.updateFeedbacks()
		this.updateVariableDefinitions()
		this.checkFeedbacks('sequence_active', 'sequence_fader', 'sequence_cue')
		await this.initOSC(config)
	}

	// Return config fields for web config
	getConfigFields(): SomeCompanionConfigField[] {
		return GetConfigFields()
	}

	updateActions(): void {
		UpdateActions(this)
	}

	updateFeedbacks(): void {
		UpdateFeedbacks(this)
	}

	updateVariableDefinitions(): void {
		UpdateVariableDefinitions(this)
	}
}
