# Installing copycat

copycat runs four small hooks with `python3`, so Python 3 must be on your PATH (macOS and most Linux distributions have it). Windows is not supported.

If adding the marketplace fails with `Permission denied (publickey)`, git is trying SSH without a working key. Load your key (`ssh-add`), or let git use HTTPS through `gh` with `gh auth setup-git`, and try again.

## Claude Code

The same install covers the desktop app and the terminal.

In a session:

```
/plugin marketplace add ViviAccedo/copycat
/plugin install copycat@copycat
```

Or from a terminal:

```bash
claude plugin marketplace add ViviAccedo/copycat
claude plugin install copycat@copycat --scope user
```

Start a new session. You see one notice: *copycat is watching for repeated requests · local only · /copycat:dashboard*. The band with the cat appears above the prompt.

The animated cats in replies need the desktop app. In a terminal you get the band and a still cat in kitty, Ghostty or iTerm2 3.5 and later, and plain text elsewhere.

## Codex

Not tested yet. The hooks follow Codex's documented format.

```bash
codex plugin marketplace add ViviAccedo/copycat
codex plugin add copycat@copycat
```

Run `codex`, open `/hooks`, review and trust copycat's hooks, and start a new thread. Learned skills are shared with Claude Code through links in `~/.agents/skills`.

## Already have another copy

Only one copy of copycat should be installed. Two copies would both run their hooks and ask twice.

If you have an earlier local install (for example `copycat@local`), run `claude plugin uninstall copycat@local`, then install from here. Your learned skills and history stay, because they live in `~/.claude/`, not in the plugin.

## Updating

```bash
claude plugin marketplace update copycat
claude plugin update copycat@copycat
```

## Removing

```bash
claude plugin uninstall copycat@copycat
codex plugin remove copycat
```

This removes the plugin, not what it learned. Your skills stay in `~/.claude/skills/copycat-*` and the history in `~/.claude/copycat/`. Delete those folders too if you want them gone.
