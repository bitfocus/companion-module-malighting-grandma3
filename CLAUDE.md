# CLAUDE.md

Bitfocus Companion module that controls grandMA3 via OSC and receives its native playback feedback.

## Follow the official module guide

Work according to the Companion module development guide: https://companion.free/for-developers/module-development/
This applies especially to **versioning** and **upgrade scripts** (rules below). If this file and the guide disagree, the guide wins. Update this file.

## Project facts

- **Supported grandMA3 version: 2.2.1.1** (grandMA3 OSC API documentation, 01/2025, the latest available). The sequence feedback address is `14.14.1.6.X`, with message formats `sis` (key), `sif` (fader, absolute) and `sii` (fader, relative). When moving to a newer grandMA3 version, update this line and the "Compatibility" section in `companion/HELP.md`.
- `@companion-module/base` ~1.14 is **module API 1.x**. Upgrade scripts are passed to `runEntrypoint(ModuleInstance, UpgradeScripts)` in `src/main.ts`. Options in upgrade props are plain values, not `{ isExpression, value }`.
- Feedbacks are `type: 'boolean'` with `defaultStyle`. Advanced feedbacks are not recommended. Re-check them with `checkFeedbacks(...ids)`.
- OSC is handled through Companion: send with `this.oscSend(...)`. Receive on the Companion-owned shared socket `this.createSharedUdpSocket('udp4')`, and decode packets with `decode` from `node-osc`. Do not open your own `dgram` socket or `node-osc` `Server`.
- Feedback uses **only what grandMA3 sends natively** ("Object Playback Feedback" with `Send = Yes`, see the grandMA3 OSC API PDF). No Lua plugins. Parsing lives in `src/sequenceFeedback.ts`.
- Commands: `yarn build`, `yarn lint`, `yarn package` (builds the `.tgz`), `yarn format`.

## Versioning (SemVer `major.minor.patch`)

- **Major**: breaking changes, i.e. stored user data (actions, feedbacks, config) can no longer be used and no upgrade script is provided, or support for a device or variant is dropped.
- **Minor**: functionality is added or changed, e.g. a new action, feedback or variable, or better naming of an option.
- **Patch**: bug fixes, refactors, dependency or library updates, help-file (`companion/HELP.md`) updates.
- When one number is incremented, reset the numbers to its right to 0.
- `package.json` is the source of the version. Keep `companion/manifest.json` at the same value; the build overrides it from `package.json` anyway.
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
