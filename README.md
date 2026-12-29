# Lounge for Twitch

Browse Twitch from the couch on a Windows PC. Use a controller to find a live channel, watch in fullscreen and bring up chat alongside the stream.

**[Download Lounge for Twitch for Windows x64](https://github.com/CizzleGH/lounge-for-twitch/releases/latest/download/Lounge-for-Twitch-Windows-x64.exe)** · [Release notes](https://github.com/CizzleGH/lounge-for-twitch/releases/latest)

Save the EXE in a folder you can write to and run it. The interface and icon are built in. You need Windows 10 or 11 x64, an internet connection and [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/). The executable is unsigned.

## Take a look

### Browse categories

Move between games and topics with the D-pad or left stick. Open a category to see who's live.

![The Twitch category grid with the current selection outlined in purple](docs/categories.jpg)

### Pick a channel

Compare stream previews, titles and viewer counts. When you leave a stream, Lounge remembers which channel you were on.

![Live Minecraft channels in a four-column grid](docs/minecraft.jpg)

### Search from your controller

Press **Y** for the on-screen keyboard. You can also type a channel name directly with a physical keyboard.

![Searching for Minecraft with Twitch suggestions alongside the on-screen keyboard](docs/search.jpg)

### Watch live

Live chat opens on the right automatically. The entire video fits beside it at its original aspect ratio, so you may see black bars. Press **X** or **C** to hide chat and give the stream the full window. Lounge remembers your choice across live channels and restarts. Press the same button again to bring chat back. Past broadcasts start with chat closed.

Press **A** to reveal the controls. From the center, press **Up** for Go Back, **Right** for Follow or **Down** for More. Move right from More to change video quality or toggle live chat. The quality menu lists the options Twitch provides for that stream. **More → Twitch controls** opens the full website player.

![The live player with channel and stream information at the bottom left and actions at the bottom right](docs/playing.jpg)

### Watch a past broadcast

When you open a replay, use Left and Right on the timeline to move ten seconds at a time. Press **A** at the center to pause or resume.

![A paused Twitch broadcast with the seek bar and elapsed time above the channel details](docs/replay.jpg)

Screenshots show public Twitch content at the time of testing. Channels, games and artwork belong to their respective owners.

## Controls

| Action | Xbox-style controller | Keyboard |
| --- | --- | --- |
| Navigate or move between player buttons | D-pad or left stick | Arrow keys |
| Select or reveal player controls | A | Enter |
| Close a menu, hide controls, then go back | B | Esc |
| Open search while browsing | Y | / |
| Toggle chat while watching | X | C |
| Play or pause directly | View | Space |
| Adjust volume or mute the player | More → Volume or Mute | More → Volume or Mute |
| Seek 10 seconds in a past broadcast | Left / Right on the timeline | Left / Right on the timeline |
| Cycle featured channels, adjust live volume or seek 10 seconds in a past broadcast | LB / RB | Use on-screen controls |
| Open Lounge settings | Menu | F10 |
| Toggle fullscreen | Menu → Toggle fullscreen | F11 |

Connect a standard gamepad and press a button while the app is focused. You can also use a mouse. The featured preview rotates on Home and respects reduced motion. Under **Settings**, you can switch hardware acceleration on or off for the next launch.

## Your Twitch account

You can watch public streams as a guest. **Log in** opens Twitch's own sign-in interface inside WebView2. Use your regular Twitch account for Following and account features. Lounge has no separate account service or login server. It does not bypass subscriptions, ads or other Twitch access requirements.

Lounge loads Twitch's website and uses its player and search results. Some pages, chat entry, consent prompts and sign-in checks may require a keyboard or mouse. If a page changes or a feature is unavailable, use **Menu → Twitch website** or **Open in browser**. Use **Menu → Return to Lounge** to switch back on supported pages.

WebView2 stores the local browser profile, including session cookies, under `%LOCALAPPDATA%\LoungeForTwitch\WebView`. Sign out on shared devices. This independent project is unaffiliated with Twitch or Amazon.

## Automatic updates

Release builds check this repository's latest stable GitHub release at startup. A newer Windows EXE is downloaded in the background and checked against the GitHub asset size and SHA-256 digest before replacement. The new version runs the next time you open Lounge. Keep the EXE in a writable folder.

To disable checks, set `LOUNGE_DISABLE_UPDATES=1` before launching. The two most recent check logs are `update.log` and `update.previous.log` in `%LOCALAPPDATA%\LoungeForTwitch`.

## Build and test

Use current stable Rust for Windows MSVC, the Visual Studio C++ build tools and a Windows SDK. From PowerShell in this folder, run `.\Build.ps1`. The output is `dist\Lounge-for-Twitch-Windows-x64.exe`. Source builds default to manual updates. `.\Build.ps1 -GitHubUpdates` enables this project's release channel.

Run `cargo test --locked --features github-updates` for navigation and updater tests and `node --test` for directory, search and chat tests. Node.js is only needed for those tests.
