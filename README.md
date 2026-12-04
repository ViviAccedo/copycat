<p align="center">
  <img src="assets/readme/header.png" width="880" alt="copycat · Case files · Learned Skills. Say it twice, and it asks to remember it. Claude Code, Codex, macOS, Linux, runs locally.">
</p>

<h1 align="center">copycat</h1>

<p align="center">
  <img src="https://img.shields.io/badge/works%20with-Claude%20Code%20%C2%B7%20Codex-e8a33d?style=flat-square&labelColor=1b1c1f" alt="Works with Claude Code and Codex">
  <img src="https://img.shields.io/badge/platform-macOS%20%C2%B7%20Linux-e8a33d?style=flat-square&labelColor=1b1c1f" alt="macOS and Linux">
  <img src="https://img.shields.io/badge/data-stays%20local-c8463c?style=flat-square&labelColor=1b1c1f" alt="Data stays local">
</p>

https://github.com/user-attachments/assets/678d0353-388f-4c46-954b-f43a312e7563

<p align="center">
  <sub>The 67-second promo. Sharper copies: <a href="assets/promo/copycat-promo.mp4">1080p in this repo</a> · <a href="../../releases/tag/v1.0.0">full-quality master in release v1.0.0</a>.</sub>
</p>

---

You keep telling the assistant the same things. Review the PR in English, file and line for every comment, only the changed lines. Every session, the long version.

copycat notices. When the same kind of request shows up in two sessions, it asks **"Save it as a skill?"**. Say yes, and the assistant writes a personal skill that captures how you like the task done. Next time, `review PR 517` is enough.

<a name="what-it-does"></a>
<a href="#what-it-does"><img src="assets/readme/section-1.png" width="880" alt="What it does"></a>

<p align="center"><img src="assets/readme/cases.png" width="880" alt="Five case files. Watches: each prompt is compared with your earlier ones, on your machine. Asks: the same kind of task in two sessions gets &quot;Save it as a skill? Reply yes or no&quot;; a no means it never asks about that one again. Saves: on yes, the assistant writes a copycat skill in plain Markdown you own and can edit. Reuses: a short request loads the skill; when you correct it, the skill is updated and the notice says so. Tracks: a local dashboard lists every learned skill, its uses, earlier versions and the trash."></p>

In Claude Code a small band above the prompt shows your learned skills and buttons for the dashboard, saving a skill and hiding the cat. Its cat matches the latest notice (a magnifying glass for a pattern or a new skill, stars for a skill used) until your next prompt. Its notices come with an animated cat in the desktop app and a still one in terminals that show images (kitty, Ghostty, iTerm2 3.5+). In Codex the notices are plain text.

<p align="center"><img src="assets/readme/dashboard.png" width="880" alt="The copycat dashboard with demo data: 34 learned skills, a 30-day activity chart and the latest learned skills."></p>

<a name="install"></a>
<a href="#install"><img src="assets/readme/section-2.png" width="880" alt="Install"></a>

You need Claude Code or Codex, and `python3`. macOS or Linux.

**Claude Code** (in a session):

```
/plugin marketplace add ViviAccedo/copycat
/plugin install copycat@copycat
```

Or from a terminal:

```bash
claude plugin marketplace add ViviAccedo/copycat
claude plugin install copycat@copycat
```

Start a new session. copycat says once that it is on: *copycat is watching for repeated requests · local only · /copycat:dashboard*.

**Codex** (not tested yet):

```bash
codex plugin marketplace add ViviAccedo/copycat
codex plugin add copycat@copycat
```

[INSTALL.md](INSTALL.md) has updating, removing, and what to do if you already have another copy of copycat.

<a name="use"></a>
<a href="#use"><img src="assets/readme/section-3.png" width="880" alt="Use"></a>

| Command | What it does |
|---|---|
| `/copycat:learn` | Save a skill from the current conversation, without waiting to be asked |
| `/copycat:dashboard` | Open the dashboard: see, edit, restore or delete learned skills |
| `/cathide` · `/catshow` | Hide the cat and its band, or bring them back (Claude Code) |

Or just answer **yes** or **no** when it asks.

<a name="privacy"></a>
<a href="#privacy"><img src="assets/readme/section-4.png" width="880" alt="Privacy"></a>

Everything stays on your machine.

- Nothing is sent anywhere. The dashboard's fonts are bundled.
- Prompts are kept in `~/.claude/copycat/`, readable by your account only. Prompts that led to no skill are deleted after 60 days.
- Skills unused for 60 days move to the trash. Only **Empty trash** in the dashboard deletes them for good.
- The dashboard runs on `127.0.0.1`, every change needs a one-time token, and it stops after 30 minutes idle.

<a name="how-it-works"></a>
<a href="#how-it-works"><img src="assets/readme/section-5.png" width="880" alt="How it works"></a>

| Path | What it is |
|---|---|
| `hooks/hooks.json` | Four hooks, each running `python3 scripts/learner.py <command>`: SessionStart (the first-run notice), UserPromptSubmit (spotting repeats), PostToolUse (counting skill use), Stop (rebuilding the dashboard). Each exits 0 on error, so it never blocks a session. |
| `scripts/learner.py` | The whole plugin: prompt log, matching, the "save it?" flow, versions, trash, the dashboard and its local server. Python standard library only. |
| `hooks/band/` | A Claude Code mod: the band above the prompt and the animated cats. |
| `skills/learn`, `skills/dashboard` | The two skills behind the commands. |

Learned skills live in `~/.claude/skills` (or under `CLAUDE_CONFIG_DIR`), with links in `~/.agents/skills` so Codex sees the same ones.

## Development

```bash
python3 scripts/test_learner.py   # learner self-check, in a throwaway folder
claude plugin test .              # the band's tests
claude plugin validate .
```

## License

MIT, see [LICENSE](LICENSE). Fonts: SIL Open Font License, in `assets/fonts/`.
