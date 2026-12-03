<p align="center">
  <img src="icons/icon128.png" width="96" alt="Pending Requests Cleaner icon">
</p>

<h1 align="center">Pending Requests Cleaner</h1>

<p align="center">
  A Chrome extension that cancels your pending Facebook friend requests in bulk, with adjustable delays and batch pauses.
</p>

<p align="center">
  <a href="https://yashvirgaming.github.io/pending-requests-cleaner/">Homepage</a> ·
  <a href="https://yashvirgaming.github.io/pending-requests-cleaner/privacy.html">Privacy Policy</a> ·
  <a href="https://github.com/YashvirGaming/pending-requests-cleaner/issues">Support</a>
</p>


<img width="1280" height="800" alt="image_91027500" src="https://github.com/user-attachments/assets/79cbbb74-a81d-4977-8749-8944b3f22820" />

---

## What it does

If you have hundreds of sent friend requests on Facebook, cancelling them one by one takes forever. Pending Requests Cleaner cancels them for you, one at a time, with randomized delays so it behaves gently.

It never runs by itself. Nothing happens until you click the toolbar icon, press **Start** and confirm.

## Features

- Cancels your own pending (sent) friend requests
- Adjustable minimum and maximum delay between cancellations
- Batch size with automatic pauses between batches
- "Stop after" limit to test with a few requests first
- Stops automatically if Facebook shows a warning or block message
- Live counters for cancelled, failed and elapsed time, plus a log
- Settings are remembered locally
- No account, no ads, no tracking, no external servers

<img width="1400" height="560" alt="image_b3f0d584" src="https://github.com/user-attachments/assets/86d3a398-1583-4a57-9d2d-d841fd6264b5" />

---

## How to use

1. Open `https://www.facebook.com/friends/requests`
2. Click the extension icon in the Chrome toolbar. The control panel appears.
3. Press **Open list** to open your Sent requests.
4. Set your delays (or keep the defaults), then press **Start** and confirm.
5. Press **Stop** at any time. Click the icon again to hide or show the panel.

Tip: set **Stop after** to `3` the first time, to check everything works.

## Suggested settings

| Profile | Min delay | Max delay | Batch size | Batch pause |
|---|---|---|---|---|
| Default (gentlest) | 5 s | 11 s | 20 | 60 to 150 s |
| Faster | 3 s | 6 s | 50 | 45 to 90 s |

Faster settings raise the chance that Facebook slows or temporarily limits your account. If Facebook shows a warning, the extension stops itself. Wait a few hours, then retry with slower settings.

## Install

**From the Chrome Web Store:** link will be added here once published.

**Manually (developer mode):**

1. Download or clone this repository.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select this folder.

## Permissions

| Permission | Why it is needed |
|---|---|
| `activeTab` | Lets the extension show its panel on the Facebook tab you are viewing, only after you click the icon |
| `scripting` | Injects the control panel script into that tab |
| `storage` | Saves your delay and batch settings locally in your browser |

The extension does not request access to all sites, does not read your messages, and does not send any data anywhere. See the [Privacy Policy](https://yashvirgaming.github.io/pending-requests-cleaner/privacy.html).

## FAQ

**Is it free?** Yes.

**Does it work on mobile?** No. It needs desktop Chrome (or another Chromium browser that supports Chrome extensions).

**Can I pause it?** Yes. Press Stop, then Start again later.

**Why did it stop by itself?** It stops when Facebook shows a warning, when it finds no more requests, or after several failed clicks in a row.

**Facebook changed its layout and it stopped working.** Open an issue and describe what you see in the panel log.

## Disclaimer

Pending Requests Cleaner is an independent project. It is not affiliated with, endorsed by or sponsored by Meta Platforms, Inc. Facebook is a trademark of Meta Platforms, Inc. Automating actions on Facebook may be restricted by Facebook's terms, and aggressive settings can lead to temporary limits on your account. Use it at your own risk.

## License

MIT. See [LICENSE](LICENSE).

Developed by **Yashvir Gaming**.
