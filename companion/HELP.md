# GrandMA3 Connection

Connection to control your grandMA3 Software via OSC.

# Installation

1. In configuration tab specify the "Console IP", "Console OSC Port" and "Prefix" you want to send on.
2. Configure OSC (Settings -> In&Out) with the same settings as set in the configuration tab. (Same IP, Port & Prefix). Make sure to check "Receive Command" and "Receive", if not checked, the plugin will not work. [Tutorial](https://help2.malighting.com/Page/grandMA3/remote_inputs_osc/en/1.9)
3. Create a button, select action and start!

# Example configuration

I do provide a custom-made Companion Layout for a StreamDeck XL, that is fully compatible with this plugin. You can download it from [here](https://github.com/bitfocus/companion-module-malighting-grandma3/tree/main/configuration-examples).
It comes with a LUA plugin, that you can import into your grandMA3 onPC Software, that automatically creates an OSC entry, and the corresponding Quickeys needed for my custom Companion Layout.

It also comes with a page named "Numpad" that allows you to use it with the Software VICREO-Listener which can be downloaded on the plugin page after importing the Layout.
This page is a virtual numpad that allows you to use the grandMA3 Software without a physical keyboard.

# Functions

- Select Sequences
- Select MAtricks
- Call Macros
- Call Plugins
- Select Groups
- Run Quick Keys
- At Menu
- Run Commands
- Toggle Executor Buttons (100/200/300/400)

# Compatibility

Built for and based on **grandMA3 version 2.2.1.1** (grandMA3 OSC documentation, 01/2025).

Requires **Companion 5.1 or newer** (module API 2.2).

The feedback uses the sequence address `14.14.1.6.X` documented for this version. grandMA3 can change this address between software versions. If feedback stops working after an update, adjust the **Sequence address** field in the connection config.

# Feedback (grandMA3 → Companion)

grandMA3 natively sends OSC feedback for sequence playback actions. No plugin is needed.

## Setup in grandMA3

1. Menu → In & Out → OSC: add a **second** OSC line for the feedback. A line uses its port for both sending and receiving.
2. Destination IP = the IP of the Companion machine. Port = the **grandMA3 Output Port** from the connection config (default `8082`).
3. Set **Enable Output** and **Send** to `Yes`.
4. Optional: set a prefix and enter the same prefix as **grandMA3 Output Prefix** in Companion. If a prefix is set in Companion, only messages with exactly this prefix are accepted.
5. Optional: enable **Echo Output** to see the sent messages in the System Monitor.

The **Sequence address** config field (default `14.14.1.6`) is the enumerated address of the sequence pool. It can change between grandMA3 versions. Check it with `Lua "Printf(GetObject('Sequence 1'):Addr())"` and remove the last number.

## Feedbacks

- **Check if a sequence is active**: the sequence is running (Go/On/Toggle/FaderMaster > 0) or temporarily on (Flash/Temp/Swop held, FaderTemp > 0).
- **Check the master fader level of a sequence**: compares the master fader value (%).
- **Check the current cue of a sequence**: matches the current cue number. Variables are allowed.

## Variables

Variables are created for every sequence grandMA3 has sent feedback for (`X` = sequence number):

| Variable                     | Content                                                           |
| ---------------------------- | ----------------------------------------------------------------- |
| `$(grandma3:seq_X_active)`   | `true` / `false`                                                  |
| `$(grandma3:seq_X_fader)`    | Master fader value 0–100                                          |
| `$(grandma3:seq_X_cue)`      | Current cue number                                                |
| `$(grandma3:seq_X_cue_name)` | Current cue name                                                  |
| `$(grandma3:seq_X_name)`     | Sequence name                                                     |
| `$(grandma3:seq_X_info)`     | Raw text from grandMA3: `<sequence name> <cue number> <cue name>` |
| `$(grandma3:last_seq)`       | Number of the last sequence that sent feedback                    |

Replace `grandma3` with the label of your connection. The variables can be used in button text and in triggers.

## Limitations

- grandMA3 only sends feedback when a playback action happens. It cannot be asked for the current state. After Companion or the connection starts, the state stays unknown (inactive) until the next action on that sequence.
- The state is derived from the keys and faders used: Go, On, Off, Toggle, Flash, Temp, Swop, FaderMaster and FaderTemp. Changes made in ways grandMA3 does not report (for example, a sequence stopped by another sequence) are not seen.
- The sequence and cue name are split from one text sent by grandMA3. If a sequence name ends with a number, check `seq_X_info`.
