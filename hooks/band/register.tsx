import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { catSvg, type Mood } from './cat'
import type { Band, SkillRow } from './types'

// The band above the prompt: what copycat has learned, what is used, and shortcuts.
// Everything copycat shows is English. One cat everywhere: the drawing (desktop, Svg) or the same cat as a
// still picture (terminal, Image, where the terminal can show pictures; the emoji elsewhere).

const EMPTY: Band = { lang: 'en', skills: [], total: 0, week: 0, pending: false, open: true, hidden: false }
const band = atom({ plugin: 'copycat', key: 'band' } as const, EMPTY)
const load = async ($: EngineInterface): Promise<Band> => ({ ...EMPTY, ...(await read($, band)) })

const PREFIX = 'copycat-'
const ICON = '🐱💭'
const FILE_ICON = '🗂️' // the "New skill" block's marker, redrawn as the filing cat
// blank room the cat sits on in a reply's notice, about as wide as the emoji
const CAT_ROOM = '\u00a0'.repeat(7)
const CAT_ROOM_TERM = '\u00a0'.repeat(3)
const WORD_ROOM_TERM = '\u00a0'.repeat(9) // COPYCAT (7) and a space, from the quote's left edge
// the menu header's cat, used in every message too (px; the drawing is 64x60)
const SMALL_W = 22
const SMALL_H = 21
// the click target over the keyboard: a blank link (text would show behind the cat); OPEN is never opened, the press is ours
const FILL = '\u00a0'.repeat(6)
const OPEN = 'https://copycat.invalid/open'
// the closed cat's size in px (the drawing is 64x60)
const CAT_W = 48
const CAT_H = 45
const DAY = 24 * 60 * 60 * 1000

// The menu is English (the user's own skill names and phrases are shown as they are).
const T = {
  learned: 'learned',
  uses: (n: number) => (n === 1 ? 'use' : 'uses'),
  pending: 'PATTERN DETECTED',
  dashboard: 'DASHBOARD',
  learn: 'LEARN',
  hide: 'HIDE CAT',
  hidden: 'copycat: the cat is hidden. Type /catshow to bring it back',
  hiddenNow: 'The cat is hidden. Type /catshow to bring it back.',
  shown: 'The cat is back above the prompt.',
  noDash: 'copycat: could not open the dashboard',
  save: 'SAVE AS SKILL',
  saveText: 'yes, save it as a skill',
}
// how long the disguise and unmask acts last (the drawing's own 1.8 s, and a beat)
const ACT_MS = 2000

const home = async ($: EngineInterface) => (await $.env.get('HOME')) ?? (await $.env.get('USERPROFILE')) ?? ''
const claudeDir = async ($: EngineInterface) => (await $.env.get('CLAUDE_CONFIG_DIR')) ?? `${await home($)}/.claude`

type Usage = { ts: string; session: string; skill: string }

function parseJsonl(text: string): Usage[] {
  const out: Usage[] = []
  for (const line of text.split('\n')) {
    if (line.trim() === '') continue
    try {
      out.push(JSON.parse(line))
    } catch {
      // a half-written line: skip it
    }
  }
  return out
}

// Reads what the Python hooks wrote: learned skills (with meta.json), usage log, state.
async function refresh($: EngineInterface) {
  const dir = await claudeDir($)
  const data = `${dir}/copycat`
  const session = await $.session.id().catch(() => '')
  const now = await $.clock.now()

  const state = JSON.parse((await $.fs.read(`${data}/state.json`).catch(() => '')) || '{}')
  const lang: 'en' | 'es' = state.session_lang?.[session] === 'es' || (!state.session_lang?.[session] && state.lang === 'es') ? 'es' : 'en'
  const usage = parseJsonl(await $.fs.read(`${data}/usage.jsonl`).catch(() => ''))

  const entries = await $.fs.list(`${dir}/skills`).catch(() => [])
  const names: string[] = []
  for (const d of entries) {
    if (d.kind !== 'dir' || !d.name.startsWith(PREFIX)) continue
    // only skills learned through copycat carry a meta.json
    if (await $.fs.exists(`${dir}/skills/${d.name}/meta.json`).catch(() => false)) names.push(d.name)
  }
  const created: Record<string, string> = {}
  for (const name of names) {
    const meta = JSON.parse((await $.fs.read(`${dir}/skills/${name}/meta.json`).catch(() => '')) || '{}')
    created[name] = typeof meta.created === 'string' ? meta.created : ''
  }

  const skills: SkillRow[] = names
    .map(name => {
      const mine = usage.filter(u => u.skill === name)
      return {
        name,
        uses: mine.length,
        last: mine.reduce((a, u) => (u.ts > a ? u.ts : a), ''),
        inSession: mine.some(u => u.session === session),
        created: created[name],
      }
    })
    .sort((a, b) => b.uses - a.uses || a.name.localeCompare(b.name))

  const known = new Set(names)
  const counted = usage.filter(u => known.has(u.skill))
  const week = counted.filter(u => now - Date.parse(u.ts) < 7 * DAY).length
  const hidden = (await $.store.get('hidden')) === true
  // open until the person closes it once, so a fresh install shows the whole menu, not just the cat
  const isOpen = (await $.store.get('open')) !== false
  // "new" = created after the menu was last opened; opening it marks them seen
  const seen = Number((await $.store.get('seen')) ?? 0)
  const fresh = names.filter(n => Date.parse(created[n] ?? '') > seen).length
  // shortcut: "recent" is judged when the band refreshes (each tool call / turn end), not on a live timer
  const recent = counted.some(u => now - Date.parse(u.ts) < 10 * 60 * 1000)

  // the first session after install (marked by the Python SessionStart hook): the cat waves hello
  const welcome = Boolean(session) && state.welcome_session === session
  await update($, band, b => ({ ...EMPTY, ...b, lang, skills, total: counted.length, week, pending: Boolean(state.pending), hidden, open: isOpen, fresh, recent, welcome }))
}

const setAct = ($: EngineInterface, act: Band['act']) => update($, band, x => ({ ...x, act }))

async function setHidden($: EngineInterface, hidden: boolean) {
  await update($, band, x => ({ ...x, hidden, open: false }))
  await $.store.set('hidden', hidden)
  await $.store.set('open', false)
}

// the terminal's cat: the PNG of each mood (assets/cat-<mood>.png), read once; unmask ends as the plain cat
const pngs: Partial<Record<Mood, string>> = {}
async function png($: EngineInterface, mood: Mood) {
  const file = mood === 'unmask' ? 'idle' : mood
  pngs[mood] ??= ((await $.fs.read(`${$.plugin.root}/assets/cat-${file}.png`, { as: 'bytes' })) as { base64: string }).base64
  return pngs[mood]!
}

// Terminals that draw pictures (kitty, Ghostty, iTerm2 3.5+) get the app's cat; every other one (Warp, Terminal.app,
// VS Code...) gets the word COPYCAT in its place. Known from the terminal's own variables.
// shortcut: a picture terminal these variables miss shows COPYCAT (the picture's alt); add it here if one turns up.
let pictures: boolean | undefined
async function canDraw($: EngineInterface) {
  if (pictures === undefined) {
    const [term, prog, ver] = await Promise.all([
      $.env.get('TERM').catch(() => undefined),
      $.env.get('TERM_PROGRAM').catch(() => undefined),
      $.env.get('TERM_PROGRAM_VERSION').catch(() => undefined),
    ])
    const [major = 0, minor = 0] = (ver ?? '').split('.').map(Number)
    pictures = Boolean(term?.includes('kitty')) || prog === 'ghostty' || (prog === 'iTerm.app' && (major > 3 || (major === 3 && minor >= 5)))
  }
  return pictures
}
const WORD = 'COPYCAT'
const AMBER = '#e8a33d'

// The small cat as the surface can draw it: Svg on desktop; in the terminal a 2x1-cell picture, or the word.
async function smallCat($: EngineInterface, e: { surface: string }, mood: Mood) {
  const els = $.ui.resolve(e as any) as { Svg?: any; Image?: any; Text: any }
  if (e.surface !== 'terminal' && els.Svg) return <els.Svg source={catSvg(mood)} alt="copycat" width={SMALL_W} height={SMALL_H} />
  if (els.Image && (await canDraw($))) {
    const base64 = await png($, mood).catch(() => '')
    if (base64) return <els.Image source={{ png: base64 }} columns={2} rows={1} alt={WORD} />
  }
  return <els.Text color={AMBER} bold>{WORD}</els.Text>
}

async function openDashboard($: EngineInterface) {
  const r = await $.process.run(['python3', `${$.plugin.root}/scripts/learner.py`, 'dashboard', '--open'])
  if (r.exitCode !== 0) throw new Error(r.stderr)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'catshow', description: 'Show the copycat cat above the prompt' }).catch(() => undefined)
    await $.command.register({ name: 'cathide', description: 'Hide the copycat cat above the prompt' }).catch(() => undefined)
    await refresh($).catch(() => undefined)
    return next(e)
  }).catch(($, e, next) => next(e))

  on('command.run', { command: 'catshow' }, async $ => {
    await setHidden($, false)
    // the band's cat takes off its disguise as it comes back
    await setAct($, 'unmask')
    void $.clock.sleep(ACT_MS).then(() => setAct($, undefined)).catch(() => undefined)
    return { text: T.shown }
  })
  on('command.run', { command: 'cathide' }, async $ => {
    await setHidden($, true)
    return { text: T.hiddenNow }
  })

  // the answers of /catshow and /cathide carry the cat
  on('ui.render', { component: 'CommandOutput' }, async ($, e, next) => {
    if (!['catshow', 'cathide'].includes(e.props.command) || e.props.isErrored) return next(e)
    const { Box, Text } = $.ui.resolve(e)
    return (
      <Box flexDirection="row" alignItems="center" gap={1}>
        {await smallCat($, e, e.props.command === 'cathide' ? 'disguise' : 'unmask')}
        <Text>{e.props.text}</Text>
      </Box>
    )
  }).catch(($, e, next) => next(e))

  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    // after next: the Python Stop hook has written this turn's usage by then
    await refresh($).catch(() => undefined)
    return result
  }).catch(($, e, next) => next(e))

  on('tool.call', { tool: 'Skill' }, async ($, e, next) => {
    const ran = await next(e)
    await refresh($).catch(() => undefined)
    return ran
  }).catch(($, e, next) => next(e))

  // The blocks Claude ends a reply with ("> 🐱💭 **Skill used:** ...", "**Skill removed:**", "> 🗂️ **New skill:**") are plain
  // markdown, so they show the emoji; they are redrawn with the menu's small cat in its place.
  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    const els = $.ui.resolve(e) as { Box: any; Svg?: any; Image?: any; Markdown?: any }
    const lines = e.props.text.split('\n')
    const hasIcon = (l: string) => l.includes(ICON) || l.includes(FILE_ICON)
    // every notice line starts a block; a reply can end with several (e.g. "Skill used" then "New skill")
    const starts = lines.flatMap((l, i) => (hasIcon(l) ? [i] : []))
    const term = e.surface === 'terminal'
    if (starts.length === 0 || !els.Markdown || (!term && !els.Svg)) return next(e)
    const before = lines.slice(0, starts[0]).join('\n').trimEnd()
    const room = !term ? CAT_ROOM : (await canDraw($)) ? CAT_ROOM_TERM : WORD_ROOM_TERM
    // The surface draws the engine's own node once only, and never under a positioned Box, so the
    // text before the notices is the engine's node and each notice is our own Markdown (drawn as a reply
    // is: the quote's bar and lighter text), the emoji left as blank room the drawn cat lies on.
    // shortcut: the cat is placed in cells; nudge top/left if it sits off the room.
    const notices = await Promise.all(starts.map(async (at, i) => {
      const text = lines.slice(at, starts[i + 1] ?? lines.length).join('\n').trimEnd()
      const icon = lines[at].includes(FILE_ICON) ? FILE_ICON : ICON
      const line = lines[at]
      const mood: Mood =
        icon === FILE_ICON ? 'filed'
        : line.includes('Got it') ? 'cross'
        : line.includes('Pattern detected') ? 'learned'
        : line.includes('Skill updated') ? 'filed'
        : line.includes('removed') ? 'removed'
        : 'used'
      return { text: text.replace(icon, room), cat: await smallCat($, e, mood) }
    }))
    const { Box } = els
    return (
      <Box flexDirection="column">
        {before ? await next({ ...e, props: { ...e.props, text: before } }) : null}
        {/* well apart from the reply, so the notices read as copycat's, not Claude's */}
        {notices.map((n, i) => (
          <Box key={`notice-${i}`} position="relative" marginTop={i === 0 ? 2 : 1}>
            <els.Markdown text={n.text} />
            <Box position="absolute" top={0} left={2}>
              {n.cat}
            </Box>
          </Box>
        ))}
      </Box>
    )
  }).catch(($, e, next) => next(e))

  // copycat's row goes first in the band, above ponytail's and any other plugin's
  on('ui.render', { component: 'AbovePromptList' }, ($, e, next) => {
    const rows = e.props.rows
    const mine = rows.filter(r => r.plugin === 'copycat')
    if (mine.length === 0 || rows[0]?.plugin === 'copycat') return next(e)
    return next({ ...e, props: { ...e.props, rows: [...mine, ...rows.filter(r => r.plugin !== 'copycat')] } })
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    // Other plugins (ponytail) share this slot: draw theirs below ours.
    const below = await next(e).catch(() => undefined)

    const b = await load($)
    if (b.hidden && b.act !== 'disguise') return below ?? next(e)
    const t = T
    const now = await $.clock.now()
    const used = b.skills.filter(s => s.inSession)
    // learning beats using: the magnifying glass stays until the menu is opened
    const mood: Mood = b.act ?? (b.fresh ? 'learned' : b.welcome ? 'wave' : b.recent ? 'used' : 'idle')

    // the cat puts on its detective disguise in the closed row, then the row goes
    const hide = async () => {
      await update($, band, x => ({ ...x, open: false, act: 'disguise' }))
      await $.store.set('open', false)
      await $.clock.sleep(ACT_MS)
      await setHidden($, true)
      await setAct($, undefined)
      $.ui.toast(t.hidden)
    }
    const save = () => $.prompt.submit({ text: t.saveText, asUser: true })
    const setOpen = async (open: boolean) => {
      await update($, band, x => ({ ...x, open, ...(open ? { fresh: 0 } : {}) }))
      await $.store.set('open', open)
      if (open) await $.store.set('seen', now)
    }
    const dashboard = () => openDashboard($).catch(() => $.ui.toast(t.noDash))
    const learn = () => $.command.run({ command: 'copycat:learn', args: '' })

    const { Box, Text, Button } = $.ui.resolve(e)
    const els = $.ui.resolve(e) as { Svg?: any; Markdown?: any }
    // the closed cat: the big interactive drawing on desktop; the terminal shows the word
    const drawn = Boolean(els.Svg) && e.surface !== 'terminal'
    const width = e.surface === 'terminal' ? e.props.bodyColumns : undefined
    // the terminal menu has no cat, only the word (it is already in the header)
    const cat = e.surface === 'terminal' ? null : await smallCat($, e, mood)
    const stack = (mine: NonNullable<typeof below>) => (below ? <Box flexDirection="column">{mine}{below}</Box> : mine)

    // A faint green card, apart from ponytail's plain row; translucent, so it sits on light and dark alike.
    // shortcut: the terminal cannot blend a translucent fill, so it keeps only the dim border.
    // The dashboard's "Case File" look: graphite, amber, a red stamp, monospace.
    // shortcut: the terminal cannot blend the warm tint, so it keeps only the amber border.
    const C = { amber: '#e8a33d', light: '#f4c46b', muted: '#8f8a7e', red: '#c8463c' }
    const frame = {
      ...(e.surface === 'terminal' ? {} : { backgroundColor: 'rgba(232, 163, 61, 0.07)' }),
      borderStyle: 'single',
      borderColor: C.amber,
      paddingX: 1,
    } as const
    // each button in its own keyed Box, so only the one under the pointer turns amber
    const action = (key: string, label: string, onPress: () => unknown) => (
      <Box key={`${key}-box`}>
        <Button key={key} plain hover={{ color: C.amber }} onPress={onPress}>
          <Text size="caption" mono>{label}</Text>
        </Button>
      </Box>
    )

    const header = (
      <Box flexDirection="row" alignItems="center" gap={2} flexWrap="wrap">
        <Box flexDirection="row" alignItems="center" gap={1}>
          {cat}
          <Text mono weight="semibold" color={C.amber}>
            COPYCAT
          </Text>
        </Box>
        <Text>
          <Text mono bold color={C.light}>{b.skills.length}</Text> <Text color={C.muted}>{t.learned}</Text>
        </Text>
        <Text>
          <Text mono bold color={C.light}>{b.total}</Text> <Text color={C.muted}>{t.uses(b.total)}</Text>
        </Text>
        {used.length > 0 && (
          <Text mono color={C.amber} wrap="truncate-end">
            ✓ {used.map(s => s.name).join(', ')}
          </Text>
        )}
        {b.pending && (
          <Text mono bold color={C.red}>
            [{t.pending}]
          </Text>
        )}
        <Box flexGrow={1} />
        {/* the options as one tight group, small, a faint dot between them */}
        <Box flexDirection="row" alignItems="center" gap={1}>
          {b.pending && action('save', t.save, save)}
          {b.pending && <Text size="caption" color={C.muted}>·</Text>}
          {action('dashboard', t.dashboard, dashboard)}
          <Text size="caption" color={C.muted}>·</Text>
          {action('learn', t.learn, learn)}
          <Text size="caption" color={C.muted}>·</Text>
          {action('hide', t.hide, hide)}
          <Text size="caption" color={C.muted}>·</Text>
          {action('close', '×', () => setOpen(false))}
        </Box>
      </Box>
    )

    // Closed: one small icon at the right end of the row, just above the prompt.
    if (!b.open) {
      return stack(
        <Box flexDirection="row" alignItems="center" width={width}>
          <Box flexGrow={1} />
          {drawn ? (
            // One interactive drawing: hovering its top makes the cat wave (CSS :hover in the SVG).
            // The click goes on a blank markdown link over the bottom row (the keyboard): a Button would
            // block that hover and the app inverts a Button under the pointer (the grey square).
            // shortcut: rows are character cells; if the hover or click area feels off, adjust top/height.
            <Box key="cat" position="relative" width={6} height={3}>
              <els.Svg source={catSvg(mood)} alt={`copycat${b.fresh ? ' !' : ''}`} width={CAT_W} height={CAT_H} isInteractive />
              <Box position="absolute" top={2} left={0} width={6} height={1}>
                <els.Markdown key="open" text={`[${FILL}](${OPEN})`} pressableLinks={[OPEN]} onLinkPress={() => setOpen(true)} />
              </Box>
            </Box>
          ) : (
            // The terminal: the word, then a small button that opens the menu; "!" for a new skill.
            <Box flexDirection="row" alignItems="center" gap={1}>
              <Text mono weight="semibold" color={C.amber}>
                {WORD}
              </Text>
              <Button key="open" plain label="▾" onPress={() => setOpen(true)} />
              {b.fresh ? <Text color="warning">!</Text> : null}
            </Box>
          )}
        </Box>
      )
    }

    return stack(
      <Box flexDirection="column" width={width} {...frame}>
        {header}
      </Box>
    )
  }).catch(($, e, next) => next(e))
}
