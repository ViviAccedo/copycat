---
name: dashboard
description: Open the copycat dashboard, which lists the skills copycat learned and how often each is used, where they can be edited, restored to an earlier version, deleted or brought back from the trash. Use it when the user asks "open the copycat dashboard", "show my learned skills", "abre el dashboard de copycat" or "qué skills he aprendido". Needs Claude Code or Codex.
license: MIT
metadata:
  version: "1.0.0"
  author: "Viviana Vega"
  summary: "See, edit, restore or delete the skills copycat learned for you"
---

# Open the copycat dashboard

1. Run `python3 "<this skill's folder>/../../scripts/learner.py" dashboard --open`. It prints the dashboard's local address and opens it in the browser (macOS and Linux).
2. Run `python3 "<this skill's folder>/../../scripts/learner.py" list`.
3. Tell the user in two or three lines how many learned skills exist, which one is used most, and that the dashboard is open in their browser: there they can edit a skill's trigger phrases and prompt, go back to an earlier version, delete a skill, or restore one from the trash. The address only works on this machine, for 30 minutes without use. Skills unused for 60 days are moved to the trash automatically.
