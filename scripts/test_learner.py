"""Self-check for copycat's version history, trash, "save it?" flow, prompt retention and Codex links: python3 scripts/test_learner.py (uses a throwaway folder)."""
import contextlib
import datetime as dt
import io
import json
import os
import sys
import tempfile
from pathlib import Path

tmp = Path(tempfile.mkdtemp(prefix="copycat-test-"))
os.environ["COPYCAT_DATA"], os.environ["COPYCAT_SKILLS"] = str(tmp / "data"), str(tmp / "skills")
os.environ["COPYCAT_AGENT_SKILLS"] = str(tmp / "agents")
sys.path.insert(0, str(Path(__file__).resolve().parent))
import learner as L  # noqa: E402

clock = [dt.datetime(2026, 12, 1, 10, 0).astimezone()]
L.now = lambda: clock[0]


def make(name, body="Step one.", triggers=("do it",)):
    d = L.SKILLS / name
    d.mkdir(parents=True)
    (d / "SKILL.md").write_text(f"---\nname: {name}\ndescription: test\n---\n{body}\n")
    (d / "meta.json").write_text(json.dumps({"created": L.iso(), "triggers": list(triggers)}))
    L.record_version(name, "learned")
    return d


d = make("copycat-a")
assert [v["by"] for v in L.list_versions("copycat-a")] == ["learned"]
L.record_all()  # nothing changed: no new version
assert len(L.list_versions("copycat-a")) == 1

# Claude edits the file directly; the next check records it
(d / "SKILL.md").write_text((d / "SKILL.md").read_text().replace("Step one.", "Step one, then two."))
L.record_all()
assert [v["by"] for v in L.list_versions("copycat-a")] == ["claude", "learned"]

# a dashboard save, then restoring the first version (it becomes a new version, so it can be undone)
L.save_skill("copycat-a", ["do it", "again"], "Saved body.")
vs = L.list_versions("copycat-a")
assert [v["by"] for v in vs] == ["dashboard", "claude", "learned"] and vs[0]["triggers"] == ["again", "do it"]
L.restore_version("copycat-a", vs[-1]["id"])
assert "Step one." in (d / "SKILL.md").read_text() and json.loads((d / "meta.json").read_text())["triggers"] == ["do it"]
assert L.list_versions("copycat-a")[0]["by"] == "restored" and len(L.list_versions("copycat-a")) == 4
for bad in [("copycat-a", "nope"), ("../x", "1")]:
    try:
        L.restore_version(*bad)
        raise AssertionError(f"restore_version{bad} should fail")
    except ValueError:
        pass

# only the newest KEEP_VERSIONS are kept
for i in range(L.KEEP_VERSIONS + 3):
    L.save_skill("copycat-a", [], f"Body {i}.")
assert len(L.list_versions("copycat-a")) == L.KEEP_VERSIONS

# trash: delete, restore, name clash, prune does not undo a restore, empty
make("copycat-b")
L.remove_skill("copycat-b")
(tid,) = [x["id"] for x in L.trashed()]
clock[0] += dt.timedelta(days=L.UNUSED_DAYS + 5)
assert L.restore_trash(tid) == "copycat-b" and (L.SKILLS / "copycat-b").exists() and not L.trashed()
assert L.prune_unused() == ["copycat-a"], "the old skill goes, the just-restored one stays"
L.remove_skill("copycat-b")
make("copycat-b")  # a new skill with the same name
try:
    L.restore_trash(L.trashed()[0]["id"])
    raise AssertionError("restore over an existing skill should fail")
except ValueError:
    pass
assert L.empty_trash() == 2 and not L.trashed()
assert not (L.VERSIONS / "copycat-a").exists(), "versions of an erased skill go too"
assert (L.VERSIONS / "copycat-b").exists(), "versions of a skill in use stay"

# an empty trash: no trash can and no 60-day warning; the subtitle names copycat
page = L.build_dashboard(token="t")
assert 'class="binwrap"' not in page and 'class="sticker"' not in page and "What copycat has learned" in page

# the dashboard shows the versions and the trash can
L.remove_skill("copycat-b")
make("copycat-c")
page = L.build_dashboard(token="t")
assert 'class="versions"' in page and 'class="binwrap"' in page and "binRestore" in page and "Empty trash" in page
assert 'class="sticker"' in page, "the 60-day warning shows once something is in the trash"
assert "binRestore" not in L.build_dashboard().read_text(), "the read-only copy has no buttons"

# Codex links: one per learned skill, gone with the skill; a real folder there is never touched
L.sync_links()
assert (L.AGENT_SKILLS / "copycat-c").is_symlink() and not (L.AGENT_SKILLS / "copycat-b").exists()
(L.AGENT_SKILLS / "copycat-mine").mkdir()
L.remove_skill("copycat-c")
assert not (L.AGENT_SKILLS / "copycat-c").exists() and (L.AGENT_SKILLS / "copycat-mine").is_dir()


def hook(cmd, payload):
    """Run a hook as the CLI would: JSON on stdin, what it says to Claude back."""
    sys.stdin, out = io.StringIO(json.dumps(payload)), io.StringIO()
    with contextlib.redirect_stdout(out):
        cmd()
    return out.getvalue()


ask = "review the pull request and comment every changed line in english and spanish"
assert hook(L.cmd_prompt, {"prompt": ask, "session_id": "s1"}) == ""
said = hook(L.cmd_prompt, {"prompt": ask + " please", "session_id": "s2"})
assert "**Pattern detected:** you asked for this in 2 sessions" in said and "do NOT create a skill" in said
assert L.load_state()["pending"]["asked"] == 1
# not answered: a similar request asks once more ...
said = hook(L.cmd_prompt, {"prompt": "review the pull request comment changed lines english spanish", "session_id": "s3"})
assert "**Pattern detected again:** you asked for this in 3 sessions" in said and "I won't ask again" in said
# ... and the next one drops it without a word
assert hook(L.cmd_prompt, {"prompt": "review pull request comment changed lines english spanish now", "session_id": "s4"}) == ""
assert "pending" not in L.load_state()

# yes: Claude is told to create the skill; no: "Got it", and the pattern is never suggested again
for s_ in ("s5", "s6"):
    hook(L.cmd_prompt, {"prompt": "translate the release notes into spanish and french keeping markdown", "session_id": s_})
assert L.load_state()["pending"]
assert L.answer("yes, save it as a skill") == "yes" and L.answer("sí") == "yes" and L.answer("no") == "no"
assert L.answer("no, use tabs instead of spaces in every file") is None, "a correction is not an answer"
# a plain "yes" counts only as the next prompt in the session that asked: elsewhere it answers something else
assert L.answer("yes", next_reply=False) is None and L.answer("yes, save it as a skill", next_reply=False) == "yes"
# a refusal is never a yes, and elsewhere a request that says "save" is not an answer
assert L.answer("okay, don't save it") is None and L.answer("sí, no la guardes") is None
assert L.answer("no, don't save it") == "no"
assert L.answer("yes, save the report", next_reply=False) is None
assert L.answer("no, suggest another approach", next_reply=False) is None
assert "said yes" not in hook(L.cmd_prompt, {"prompt": "yes", "session_id": "s5"}), "another session"
hook(L.cmd_prompt, {"prompt": "check the build logs for errors", "session_id": "s6"})
assert "said yes" not in hook(L.cmd_prompt, {"prompt": "yes", "session_id": "s6"}), "two prompts later"
assert L.load_state()["pending"], "still waiting for an answer"
assert "said yes" in hook(L.cmd_prompt, {"prompt": "yes, save it as a skill", "session_id": "s6"})
said = hook(L.cmd_prompt, {"prompt": "no, don't save it", "session_id": "s6"})
assert "**Got it:** I won't suggest this one again" in said and "pending" not in L.load_state()
for s_ in ("s7", "s8", "s9"):
    assert hook(L.cmd_prompt, {"prompt": "translate the release notes into spanish and french keeping the markdown", "session_id": s_}) == ""

# a used skill: the next prompt in that session may update it
make("copycat-d", triggers=("ship the build",))
used = hook(L.cmd_skill_used, {"tool_input": {"skill": "copycat-d"}, "session_id": "s10"})
assert "**Skill used:** `copycat-d`" in used and "Use #1" in used
said = hook(L.cmd_prompt, {"prompt": "also attach the changelog to the release", "session_id": "s10"})
assert "**Skill updated:** `copycat-d`" in said
# Codex: reading the SKILL.md counts as one use, once per task
read = {"tool_input": {"command": f"cat {L.SKILLS}/copycat-d/SKILL.md"}, "session_id": "c1"}
assert "Use #2" in hook(L.cmd_skill_used, read) and hook(L.cmd_skill_used, read) == ""

# the first-run notice, once
assert L.WELCOME_TEXT in hook(L.cmd_start, {"session_id": "s11"}) and hook(L.cmd_start, {"session_id": "s12"}) == ""
assert L.load_state()["welcome_session"] == "s11"

# retention: old prompts that made no skill go; recent ones and those a skill learned from stay
rows = L.read_jsonl(L.PROMPTS)
keep = rows[0]["id"]
meta = json.loads((L.SKILLS / "copycat-d" / "meta.json").read_text())
(L.SKILLS / "copycat-d" / "meta.json").write_text(json.dumps({**meta, "source_prompt_ids": [keep]}))
clock[0] += dt.timedelta(days=L.PROMPT_DAYS + 1)
L.append_jsonl(L.PROMPTS, {"id": "new", "ts": L.iso(), "text": "x"})
assert L.prune_prompts() == len(rows) - 1
assert [r["id"] for r in L.read_jsonl(L.PROMPTS)] == [keep, "new"]
# the data folder is private, and register writes only into copycat-* folders
assert L.DATA.stat().st_mode & 0o777 == 0o700
for bad in ("my-skill", "../x", "copycat-../x"):
    try:
        L.cmd_register([bad])
        raise AssertionError(f"register {bad} should fail")
    except SystemExit as e:
        assert "not a copycat-" in str(e), e

print("ok")

# Copilot's PR 77 findings: triggers reach the description, meta.json is private, state is replaced whole
head = '---\nname: copycat-x\ndescription: Does x. Use it when the user asks "old".\n---\n'
assert 'Use it when the user asks "a" or "b".' in L.sync_description(head, ["a", "b"])
assert L.sync_description('---\ndescription: "quoted. Use it when x"\n---\n', ["a"]).count("quoted") == 1
assert L.sync_description(head, ["has: colon"]) == head
make("copycat-z", triggers=("deploy the docs",))
mf = L.SKILLS / "copycat-z" / "meta.json"
mf.chmod(0o644)
L.save_skill("copycat-z", ["deploy the docs"], "Deploy.")
assert mf.stat().st_mode & 0o077 == 0, "meta.json readable by others"
assert not list(L.DATA.glob(".state-*.tmp"))
said = hook(L.cmd_prompt, {"prompt": "deploy the docs now please", "session_id": "c9"})
assert "no Skill tool (Codex)" in said
print("copilot fixes ok")

# the band's cat follows the last notice of each session, until the next prompt there
kind = lambda s: ((L.load_state().get("notice") or {}).get(s) or {}).get("kind")
L.save_state({**L.load_state(), "pending": None})
hook(L.cmd_prompt, {"prompt": "write the weekly delivery status for the team in a table", "session_id": "n1"})
assert kind("n1") is None
hook(L.cmd_prompt, {"prompt": "write the weekly delivery status for the team in a table please", "session_id": "n2"})
assert kind("n2") == "learned", "pattern detected: the lens"
hook(L.cmd_prompt, {"prompt": "no", "session_id": "n2"})
assert kind("n2") == "cross", "said no: crossed paws"
hook(L.cmd_prompt, {"prompt": "thanks, that is all for today", "session_id": "n2"})
assert kind("n2") is None, "the next prompt clears it"
make("copycat-n")
hook(L.cmd_prompt, {"prompt": "something else entirely for now", "session_id": "n3"})
hook(L.cmd_skill_used, {"tool_input": {"skill": "copycat-n"}, "session_id": "n3"})
assert kind("n3") == "used", "skill used: the stars"
assert kind("n1") is None, "other sessions untouched"
# the skill's file changed during the turn: "Skill updated", the filing cat
clock[0] = dt.datetime.now().astimezone() - dt.timedelta(seconds=5)
hook(L.cmd_prompt, {"prompt": "one more small change please", "session_id": "n3"})
(L.SKILLS / "copycat-n" / "SKILL.md").write_text("---\nname: copycat-n\ndescription: test\n---\nStep two.\n")
hook(L.cmd_stop, {"session_id": "n3"})
assert kind("n3") == "filed", "skill updated: the filing cat"
# a turn that changed no skill file keeps its notice
clock[0] = dt.datetime.now().astimezone() + dt.timedelta(seconds=5)
hook(L.cmd_prompt, {"prompt": "and another unrelated question", "session_id": "n3"})
hook(L.cmd_stop, {"session_id": "n3"})
assert kind("n3") is None
print("notices ok")
