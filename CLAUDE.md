# CLAUDE.md

Bitfocus Companion module that controls grandMA3 via OSC and receives its native playback feedback.

## Follow the official module guide

Work according to the Companion module development guide: https://companion.free/for-developers/module-development/
This applies especially to **versioning** and **upgrade scripts** (rules below). If this file and the guide disagree, the guide wins. Update this file.

## Project facts

- **Supported grandMA3 version: 2.6** (grandMA3 OSC API documentation, 12/2026, the latest available). Only the latest grandMA3 version is supported, with no fallbacks for older versions. The sequence feedback address `14.14.1.7.X` is fixed in `src/sequenceFeedback.ts` (no config field), with message formats `sis` (key, cue text `<SeqName>;<CueNumber> <CueName>`), `sifs` (fader, absolute) and `siis` (fader, relative); the last `s` is the sequence name. Other v2.6 pool addresses: Group `14.14.1.6.X`, Preset `14.14.1.5.X.Y`, Plugin `14.14.1.8.X`, Timer `14.14.1.16.X`, ScreenConfiguration `14.19.X.11.Y`. When moving to a newer grandMA3 version, update this line and the "Compatibility" section in `companion/HELP.md`.
- **Companion module API 2.2** (`@companion-module/base` ~2.2, `@companion-module/tools` 3.x), which needs **Companion 5.1+**. The module follows the newest stable Companion API. Raising the API version is a **major** version bump.
  - Entry point: `export default class ModuleInstance` and `export { UpgradeScripts }` in `src/main.ts`. There is no `runEntrypoint`. Import the class type with `import type ModuleInstance from './main.js'`.
  - Options in upgrade-script props are wrapped as `{ isExpression, value }`. Handle both forms.
  - `parseVariablesInString` no longer exists. Options with `useVariables: true` arrive already parsed. Option values are `JsonValue`, so convert them with `optionText()` from `src/sequenceFeedback.ts`.
  - `setVariableDefinitions` takes an object (`{ id: { name } }`).
  - `checkFeedbacks` needs at least one id. To re-check every feedback, use `checkAllFeedbacks()`.
  - A field referenced by an `isVisibleExpression` needs `disableAutoExpression: true`.
  - `Regex.IP`, `Regex.PORT` and the other generic `Regex` constants are deprecated. Use `textinput` without a regex for hosts, and `number` fields (`min`, `max`, `asInteger`) for ports and numbers. Config ports are numbers (upgrade script `convertPortsToNumbers`).
  - Variable ids may only contain letters, numbers, `-`, `_`, `.` and `!`.
  - Action and feedback schemas in `ModuleTypes` (`src/main.ts`): actions are `CompanionActionSchemaWithoutResult`, and feedbacks are `CompanionBooleanFeedbackSchema`.
  - The OSC meta argument types are only `i`, `f`, `s` and `b`. `T` and `F` are not allowed; for a key press use `i, 1`.
- Feedbacks are `type: 'boolean'` with `defaultStyle`. Advanced feedbacks are not recommended.
- OSC is handled through Companion: send with `this.oscSend(...)`. Receive on the Companion-owned shared socket `this.createSharedUdpSocket('udp4')`, and decode packets with `decode` from `node-osc`. Do not open your own `dgram` socket or `node-osc` `Server`.
- Feedback uses **only what grandMA3 sends natively** ("Object Playback Feedback" with `Send = Yes`, see the grandMA3 OSC API PDF). No Lua plugins. Parsing lives in `src/sequenceFeedback.ts`.
- Commands: `yarn build`, `yarn lint`, `yarn package` (builds the `.tgz` with esbuild via `companion-module-build`), `yarn format`.
- Dependencies: `.yarnrc.yml` has a 3-day `npmMinimalAgeGate`, so choose version ranges that let Yarn pick an allowed release. Check for vulnerabilities with `yarn npm audit --all --recursive`.

## Versioning (SemVer `major.minor.patch`)

- **Major**: breaking changes, i.e. stored user data (actions, feedbacks, config) can no longer be used and no upgrade script is provided, or support for a device or variant is dropped.
- **Minor**: functionality is added or changed, e.g. a new action, feedback or variable, or better naming of an option.
- **Patch**: bug fixes, refactors, dependency or library updates, help-file (`companion/HELP.md`) updates.
- When one number is incremented, reset the numbers to its right to 0.
- `package.json` is the **only** place the version is set. `companion/manifest.json` keeps `"version": "0.0.0"` and `"apiVersion": "0.0.0"`, and the build fills in both. Versions must not be stored redundantly.
- The manifest `name` is the display name and must differ from `id`.
- Release: tag `vX.Y.Z`, then submit that tag in the Bitfocus developer portal (https://developer.bitfocus.io/). Only versions submitted there get reviewed.

## Upgrade scripts (`src/upgrades.ts`)

- Any change that breaks what users already saved needs an upgrade script. That covers renamed or removed action or feedback IDs, renamed option IDs, changed option types or meanings, and renamed or new required config fields.
- **Never remove or reorder existing upgrade scripts.** Companion counts how many have run, so removing one makes it skip the next new one for some users. Only **append** to the `UpgradeScripts` array.
- Scripts must be **idempotent**: they may run more than once, so check before changing (e.g. only set a config field if it is `undefined`).
- Never modify `id` or `controlId` of actions or feedbacks in the props.
- Return only what was changed in `updatedActions`, `updatedFeedbacks` and `updatedConfig` (`null` if the config is unchanged).
- Test by exporting a config from an older version and re-importing it.
- Prefer keeping action and feedback IDs and option IDs stable over writing upgrade scripts.

## User-facing changes

- Update `companion/HELP.md`, the user help shown in Companion, for every user-facing change. `README.md` is for developers only.
