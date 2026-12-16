import type {
	CompanionStaticUpgradeProps,
	CompanionStaticUpgradeResult,
	CompanionStaticUpgradeScript,
	CompanionUpgradeContext,
} from '@companion-module/base'
import type { ModuleConfig } from './config.js'

type UpgradeProps = CompanionStaticUpgradeProps<ModuleConfig, undefined>
type UpgradeResult = CompanionStaticUpgradeResult<ModuleConfig, undefined>

function updateExecButtonPageFromDropdownToInteger(
	_context: CompanionUpgradeContext<ModuleConfig>,
	props: UpgradeProps,
): UpgradeResult {
	const result: UpgradeResult = {
		updatedActions: [],
		updatedConfig: null,
		updatedFeedbacks: [],
	}

	for (const action of props.actions) {
		// Module API 2.0: option values are wrapped as { isExpression, value }
		const page = action.options.page
		if (
			action.actionId === 'exec_button' &&
			page &&
			!page.isExpression &&
			typeof page.value === 'string' &&
			!isNaN(parseInt(page.value))
		) {
			action.options.page = { isExpression: false, value: parseInt(page.value) }
			result.updatedActions.push(action)
		}
	}

	return result
}

function migratePrefixAndPorts(_context: CompanionUpgradeContext<ModuleConfig>, props: UpgradeProps): UpgradeResult {
	const result: UpgradeResult = {
		updatedActions: [],
		updatedConfig: null,
		updatedFeedbacks: [],
	}
	const cfg = props.config as (Omit<ModuleConfig, 'feedbackPort'> & { prefix?: string; feedbackPort?: unknown }) | null
	if (!cfg) return result

	let changed = false
	if (cfg.inputPrefix === undefined) {
		cfg.inputPrefix = cfg.prefix ?? ''
		delete cfg.prefix
		changed = true
	}
	if (cfg.outputPrefix === undefined) {
		cfg.outputPrefix = ''
		changed = true
	}
	if (cfg.feedbackPort === undefined) {
		cfg.feedbackPort = 8082
		changed = true
	}

	if (changed) result.updatedConfig = cfg as unknown as ModuleConfig
	return result
}

/**
 * Used to add the "sequenceAddress" config field, which no longer exists (the address is fixed
 * by grandMA3 2.6). Kept as a no-op because upgrade scripts must never be removed.
 */
function addSequenceFeedbackAddress(
	_context: CompanionUpgradeContext<ModuleConfig>,
	_props: UpgradeProps,
): UpgradeResult {
	return {
		updatedActions: [],
		updatedConfig: null,
		updatedFeedbacks: [],
	}
}

/** Module API 2.2: the ports are number fields instead of text fields with Regex.PORT. */
function convertPortsToNumbers(_context: CompanionUpgradeContext<ModuleConfig>, props: UpgradeProps): UpgradeResult {
	const result: UpgradeResult = {
		updatedActions: [],
		updatedConfig: null,
		updatedFeedbacks: [],
	}
	const cfg = props.config as (Omit<ModuleConfig, 'port' | 'feedbackPort'> & Record<string, unknown>) | null
	if (!cfg) return result

	let changed = false
	for (const [key, fallback] of [
		['port', 8081],
		['feedbackPort', 8082],
	] as const) {
		const value = cfg[key]
		if (typeof value !== 'number') {
			const parsed = typeof value === 'string' ? parseInt(value, 10) : NaN
			cfg[key] = Number.isInteger(parsed) && parsed >= 1 && parsed <= 65535 ? parsed : fallback
			changed = true
		}
	}

	if (changed) result.updatedConfig = cfg as unknown as ModuleConfig
	return result
}

/** The sequence address is fixed by grandMA3 2.6, so the "sequenceAddress" config field was removed. */
function removeSequenceAddressConfig(
	_context: CompanionUpgradeContext<ModuleConfig>,
	props: UpgradeProps,
): UpgradeResult {
	const result: UpgradeResult = {
		updatedActions: [],
		updatedConfig: null,
		updatedFeedbacks: [],
	}
	const cfg = props.config as (ModuleConfig & { sequenceAddress?: unknown }) | null | undefined
	if (cfg && 'sequenceAddress' in cfg) {
		delete cfg.sequenceAddress
		result.updatedConfig = cfg
	}
	return result
}

export const UpgradeScripts: CompanionStaticUpgradeScript<ModuleConfig, undefined>[] = [
	updateExecButtonPageFromDropdownToInteger,
	migratePrefixAndPorts,
	addSequenceFeedbackAddress,
	convertPortsToNumbers,
	removeSequenceAddressConfig,
	/*
	 * Place your upgrade scripts here
	 * Remember that once it has been added it cannot be removed!
	 */
	// function (context, props) {
	// 	return {
	// 		updatedConfig: null,
	// 		updatedActions: [],
	// 		updatedFeedbacks: [],
	// 	}
	// },
]
