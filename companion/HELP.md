# MA Lighting grandMA3

Control a grandMA3 console or grandMA3 onPC from Companion via OSC, and show the state of your sequences on your buttons.

> [!IMPORTANT]
> **Compatibility**
>
> - **grandMA3 2.6** (grandMA3 OSC documentation, 12/2026). Only this version is supported. With older grandMA3 versions you may see errors or no feedback at all.
> - **Companion 5.1 or newer**.

## How it works

The module uses two OSC connections:

| Direction            | Used for                                 | Config fields in Companion                           | Default port |
| -------------------- | ---------------------------------------- | ---------------------------------------------------- | ------------ |
| Companion → grandMA3 | Actions (commands, executor keys)        | **grandMA3 Input Port**, **grandMA3 Input Prefix**   | `8081`       |
| grandMA3 → Companion | Feedbacks and variables (sequence state) | **grandMA3 Output Port**, **grandMA3 Output Prefix** | `8082`       |

You only need the second connection if you want feedbacks or variables.

## Setup

### 1. Companion

In the connection config, enter:

- **grandMA3 Console IP / Hostname**: the IP address of your console or onPC computer.
- **grandMA3 Input Port**: the port grandMA3 receives on (default `8081`).
- **grandMA3 Output Port**: the port Companion receives feedback on (default `8082`).
- **Prefixes** (optional): leave them empty unless you also set a prefix in grandMA3. If a prefix is set, it must be exactly the same in Companion and grandMA3.

### 2. grandMA3: line for actions

1. Open **Menu → In & Out → OSC** and add an OSC line.
2. **Destination IP**: the IP address of the Companion computer.
3. **Port**: the same as **grandMA3 Input Port** in Companion (default `8081`).
4. Set **Enable Input**, **Receive** and **Receive Command** to `Yes`.

Without **Receive** and **Receive Command** the actions do nothing.

### 3. grandMA3: line for feedback (optional)

grandMA3 sends sequence playback feedback by itself. No plugin is needed.

1. Add a **second** OSC line. Each line uses its port for both sending and receiving, so feedback needs its own line.
2. **Destination IP**: the IP address of the Companion computer.
3. **Port**: the same as **grandMA3 Output Port** in Companion (default `8082`).
4. Set **Enable Output** and **Send** to `Yes`.
5. Optional: set **Echo Output** to `Yes` to see the sent messages in the System Monitor.

## Actions

| Action                            | What it does                                                                     |
| --------------------------------- | -------------------------------------------------------------------------------- |
| Select Quickey via number / name  | Runs a Quickey.                                                                  |
| Select Group via number / name    | Selects the fixtures of a group.                                                 |
| Select MAtrick via number / name  | Applies a MAtricks pool object.                                                  |
| Select Sequence via number / name | Selects a sequence.                                                              |
| Call Plugin via number / name     | Starts a plugin.                                                                 |
| Call Macro via number / name      | Runs a macro.                                                                    |
| At Menu                           | At Full, At Zero, Release, Copy/Paste Programmer and more.                       |
| Run Command                       | Sends any grandMA3 command. Variables are allowed.                               |
| Executor Button                   | Presses or releases an executor key (e.g. 201) on a page or on the current page. |

## Feedbacks

| Feedback                                   | Is on when                                                                                             |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| Check if a sequence is active              | The sequence runs (Go, On, Toggle, master fader above 0) or is held on (Flash, Temp, Swop, FaderTemp). |
| Check the master fader level of a sequence | The master fader matches the comparison, for example `> 50` %.                                         |
| Check the current cue of a sequence        | The sequence is at the given cue number. Variables are allowed.                                        |

## Variables

A sequence gets variables after grandMA3 has sent feedback for it once. `X` is the sequence number. Replace `grandma3` with the label of your connection.

| Variable                     | Content                                         |
| ---------------------------- | ----------------------------------------------- |
| `$(grandma3:seq_X_active)`   | `true` or `false`                               |
| `$(grandma3:seq_X_fader)`    | Master fader, 0–100                             |
| `$(grandma3:seq_X_cue)`      | Current cue number                              |
| `$(grandma3:seq_X_cue_name)` | Current cue name                                |
| `$(grandma3:seq_X_name)`     | Sequence name                                   |
| `$(grandma3:seq_X_info)`     | Text as sent by grandMA3, e.g. `Strobe;1 Cue 1` |
| `$(grandma3:last_seq)`       | Number of the last sequence that sent feedback  |

You can use the variables in button text and in triggers.

## Good to know

- **The state is unknown after a start.** grandMA3 only sends feedback when something happens on a sequence, and Companion cannot ask for the current state. After Companion or the connection starts, every sequence shows as inactive until it is used again.
- **Some changes are not reported.** The state is worked out from the keys and faders used (Go, On, Off, Toggle, Flash, Temp, Swop, FaderMaster, FaderTemp). If grandMA3 changes a sequence without such an action, for example when another sequence stops it, Companion does not see it.
- **Names with `;`:** the sequence name and the cue are split at the `;`. If a sequence name contains a `;` followed by a number, check `seq_X_info`.

## Example configuration

A ready-made Companion layout for a Stream Deck XL is available in the [configuration examples](https://github.com/bitfocus/companion-module-malighting-grandma3/tree/main/configuration-examples). It includes:

- A Lua plugin for grandMA3 that creates the OSC line and the Quickeys the layout uses.
- A "Numpad" page that works as a virtual keyboard for grandMA3 together with VICREO Listener (downloadable from the plugin page after importing the layout).
