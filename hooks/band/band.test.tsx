import { expect, test } from 'claude-code/testing'
import { catSvg } from './cat'

// a 1x1 transparent PNG
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='

// a terminal that draws pictures (Ghostty) vs one that cannot (Warp)
const GHOSTTY = { TERM_PROGRAM: 'ghostty' } as Record<string, string>
const WARP = { TERM_PROGRAM: 'WarpTerminal' } as Record<string, string>
const env = (on: any, vars: Record<string, string>) => on('env.get', (_: unknown, e: any) => ({ value: vars[e.name] }))

const SEEDED = {
  lang: 'en',
  skills: [{ name: 'copycat-pr-review', uses: 3, last: new Date().toISOString(), inSession: true }],
  total: 3,
  week: 2,
  pending: true,
  hidden: false,
}

for (const surface of ['terminal', 'desktop'] as const) {
  test(`band draws buttons, the used skill and English labels on ${surface}`, async ($, on) => {
    on('state.get', () => ({ value: { value: SEEDED, version: 1 } }))
    on('store.set', () => ({ value: undefined }))
    on('clock.now', () => ({ value: Date.now() }))

    const ui = await $.ui.mount({ plugin: 'copycat', surface, component: 'AbovePrompt', props: { bodyColumns: 120, hasSurvey: false } as any })
    expect(await ui.find({ key: 'dashboard' })).toBeDefined()
    expect(await ui.find({ key: 'learn' })).toBeDefined()
    expect(await ui.find({ key: 'hide' }), 'hide').toBeDefined()
    expect(await ui.find({ key: 'details' }), 'no Skills button').toBeUndefined()
    expect((await ui.find({ type: 'Text', text: /^learned$/ }))).toBeDefined()
    expect((await ui.find({ type: 'Text', text: /^\s*COPYCAT\s*$/ }))).toBeDefined()
    expect((await ui.find({ type: 'Text', text: /EXPEDIENTES/ }))).toBeUndefined()
    expect((await ui.find({ type: 'Text', text: /PATTERN DETECTED/ }))).toBeDefined()
    // the reply's notice names the skill; the bar does not repeat it
    expect((await ui.find({ type: 'Text', text: /copycat-pr-review/ }))).toBeUndefined()
    expect(await ui.find({ key: 'close' }), 'no ×: the menu is always open').toBeUndefined()
    // the bar's cat is half the drawing (32x30) and waves on hover
    if (surface === 'desktop') {
      const cat = (await ui.find({ type: 'Svg' })) as any
      expect([cat?.props?.width, cat?.props?.height]).toEqual([32, 30])
      expect(cat?.props?.source).toContain('svg:hover .wave')
      expect(cat?.props?.source, 'centred frame').toContain('viewBox="0 -6 64 60"')
    }
    await ui.unmount()
  })
}

for (const surface of ['terminal', 'desktop'] as const) {
  test(`the reply's copycat notice shows the drawn cat on ${surface}`, async ($, on) => {
    on('fs.read', () => ({ value: { base64: PNG } }))
    env(on, GHOSTTY)
    const text = 'Done.\n\n> 🐱💭 **Skill used:** `copycat-x`  \n> Use #1 · `/copycat:dashboard`'
    const ui = await $.ui.mount({ plugin: 'copycat', surface, component: 'AssistantMessage', props: { text, isFirstOfReply: true } as any })
    // the menu's small cat, drawn (desktop) or as a picture (terminal)
    const cat = await ui.find({ type: surface === 'desktop' ? 'Svg' : 'Image' } as any)
    expect(cat, 'cat').toBeDefined()
    if (surface === 'desktop') expect((cat as any).props.width).toBe(22)
    await ui.unmount()
  })
}

test('the terminal menu shows COPYCAT and no cat', async ($, on) => {
    on('state.get', () => ({ value: { value: SEEDED, version: 1 } }))
    on('clock.now', () => ({ value: Date.now() }))
    on('store.set', () => ({ value: undefined }))
    on('fs.read', () => ({ value: { base64: PNG } }))
    env(on, GHOSTTY)
    const ui = await $.ui.mount({ plugin: 'copycat', surface: 'terminal', component: 'AbovePrompt', props: { bodyColumns: 120, hasSurvey: false } as any })
    expect(await ui.find({ type: 'Text', text: /^\s*COPYCAT\s*$/ }), 'word').toBeDefined()
    expect(await ui.find({ type: 'Image' } as any), 'no picture').toBeUndefined()
    expect(await ui.find({ type: 'Text', text: /🐱|▀/ }), 'no emoji or cells').toBeUndefined()
    await ui.unmount()
  })

for (const text of ['Done.\n\n> 🐱💭 **Skill used:** `copycat-x`  \n> Use #1', 'Done.\n\n> 🗂️ **New skill:** `copycat-x`'])
  test(`a terminal without pictures (Warp) shows COPYCAT instead of ${text.includes('🗂️') ? '🗂️' : '🐱💭'}`, async ($, on) => {
    on('fs.read', () => ({ value: { base64: PNG } }))
    env(on, WARP)
    const ui = await $.ui.mount({ plugin: 'copycat', surface: 'terminal', component: 'AssistantMessage', props: { text, isFirstOfReply: true } as any })
    expect(await ui.find({ type: 'Text', text: /^COPYCAT$/ }), 'word').toBeDefined()
    expect(await ui.find({ type: 'Image' } as any), 'no picture').toBeUndefined()
    expect(JSON.stringify(await ui.find({ type: 'Markdown' } as any)), 'emoji replaced').not.toMatch(/🐱|🗂/)
    await ui.unmount()
  })

test('two notices in one reply each get their cat (no emoji left)', async ($, on) => {
  on('fs.read', () => ({ value: { base64: PNG } }))
  env(on, WARP)
  const text = 'Done.\n\n> 🐱💭 **Skill used:** `copycat-x`  \n> Use #10\n\n> 🗂️ **New skill:** `copycat-y`  \n> Next time a short request is enough'
  const ui = await $.ui.mount({ plugin: 'copycat', surface: 'terminal', component: 'AssistantMessage', props: { text, isFirstOfReply: true } as any })
  expect(await ui.find({ type: 'Markdown', text: /Skill used/ } as any), 'first notice').toBeDefined()
  expect(await ui.find({ type: 'Markdown', text: /New skill/ } as any), 'second notice').toBeDefined()
  expect(await ui.find({ type: 'Markdown', text: /🐱|🗂/ } as any), 'no emoji').toBeUndefined()
  await ui.unmount()
})

const BLOCKS = [
  { mood: 'removed', text: 'Done.\n\n> 🐱💭 **Skill removed:** `copycat-x`  \n> Unused for 60 days', mark: 'animateMotion' },
  { mood: 'filed', text: 'Done.\n\n> 🗂️ **New skill:** `copycat-x`  \n> Next time a short request is enough', mark: '>NEW<' },
  { mood: 'cross', text: '> 🐱💭 **Got it:** I won\'t suggest this one again · `/copycat:learn` saves it any time', mark: '#e8140a' },
  { mood: 'learned', text: 'Done.\n\n> 🐱💭 **Pattern detected:** you asked for this in 2 sessions  \n> Save it as a skill? Reply **yes** or **no**', mark: '#dff3ff' },
  { mood: 'filed', text: 'Done.\n\n> 🐱💭 **Skill updated:** `copycat-x` · now adds a changelog  \n> Previous version in `/copycat:dashboard`', mark: '>NEW<' },
] as const
for (const b of BLOCKS)
  for (const surface of ['terminal', 'desktop'] as const) {
    test(`the ${b.mood} block draws its own cat on ${surface}`, async ($, on) => {
      const read: string[] = []
      on('fs.read', (_, e) => (read.push(JSON.stringify(e)), { value: { base64: PNG } }))
      env(on, GHOSTTY)
      const ui = await $.ui.mount({ plugin: 'copycat', surface, component: 'AssistantMessage', props: { text: b.text, isFirstOfReply: true } as any })
      const cat = (await ui.find({ type: surface === 'desktop' ? 'Svg' : 'Image' } as any)) as any
      expect(cat, 'cat').toBeDefined()
      if (surface === 'desktop') expect(cat.props.source).toContain(b.mark)
      else expect(read.join(" "), "its PNG").toContain(`cat-${b.mood}.png`)
      await ui.unmount()
    })
  }

for (const surface of ['terminal', 'desktop'] as const) {
  test(`a hidden cat draws nothing on ${surface}`, async ($, on) => {
    on('state.get', () => ({ value: { value: { ...SEEDED, hidden: true }, version: 1 } }))
    on('clock.now', () => ({ value: Date.now() }))
    on('store.set', () => ({ value: undefined }))
    const ui = await $.ui.mount({ plugin: 'copycat', surface, component: 'AbovePrompt', props: { bodyColumns: 120, hasSurvey: false } as any })
    expect(await ui.find({ key: 'open' })).toBeUndefined()
    expect(await ui.find({ type: 'Svg' })).toBeUndefined()
    await ui.unmount()
  })
}

for (const command of ['catshow', 'cathide'] as const) {
  test(`/${command} answers with the cat`, async ($, on) => {
    on('fs.read', () => ({ value: { base64: PNG } }))
    const ui = await $.ui.mount({ plugin: 'copycat', surface: 'desktop', component: 'CommandOutput', props: { command, args: '', text: 'The cat is back above the prompt.', isErrored: false } as any })
    expect(await ui.find({ type: 'Svg' })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /cat is back/ })).toBeDefined()
    await ui.unmount()
  })
}

for (const [command, file] of [['catshow', 'cat-idle.png'], ['cathide', 'cat-disguise.png']] as const) {
  test(`/${command} plays its act: the disguise on desktop, the still pose in the terminal`, async ($, on) => {
    const read: string[] = []
    on('fs.read', (_, e) => (read.push(JSON.stringify(e)), { value: { base64: PNG } }))
    env(on, GHOSTTY)
    const props = { command, args: '', text: 'x', isErrored: false } as any
    const app = await $.ui.mount({ plugin: 'copycat', surface: 'desktop', component: 'CommandOutput', props })
    const src = ((await app.find({ type: 'Svg' })) as any).props.source as string
    expect(src).toContain('#7a4e2d') // the fedora
    expect(src).toContain('fill="freeze"') // played once, then held
    await app.unmount()
    const term = await $.ui.mount({ plugin: 'copycat', surface: 'terminal', component: 'CommandOutput', props })
    expect(await term.find({ type: 'Image' } as any)).toBeDefined()
    expect(read.join(' ')).toContain(file)
    await term.unmount()
  })
}

test('a pending pattern adds SAVE AS SKILL, which answers yes as the person', async ($, on) => {
  const sent: any[] = []
  let pending = true
  on('state.get', () => ({ value: { value: { ...SEEDED, pending }, version: 1 } }))
  on('store.set', () => ({ value: undefined }))
  on('clock.now', () => ({ value: Date.now() }))
  on('prompt.submit', (_: unknown, e: any) => (sent.push(e), { text: e.text }))
  const ui = await $.ui.mount({ plugin: 'copycat', surface: 'desktop', component: 'AbovePrompt', props: { bodyColumns: 120, hasSurvey: false } as any })
  expect(await ui.find({ key: 'save' })).toBeDefined()
  await ui.press({ key: 'save' })
  expect(sent[0]?.text).toBe('yes, save it as a skill')
  expect(sent[0]?.origin?.asUser).toBe(true)
  await ui.unmount()
  // nothing pending: no button
  pending = false
  const none = await $.ui.mount({ plugin: 'copycat', surface: 'desktop', component: 'AbovePrompt', props: { bodyColumns: 120, hasSurvey: false } as any })
  expect(await none.find({ key: 'save' })).toBeUndefined()
  await none.unmount()
})

test("the first session after install: the bar's cat waves hello", async ($, on) => {
  on('state.get', () => ({ value: { value: { ...SEEDED, welcome: true }, version: 1 } }))
  on('store.set', () => ({ value: undefined }))
  const ui = await $.ui.mount({ plugin: 'copycat', surface: 'desktop', component: 'AbovePrompt', props: { bodyColumns: 120, hasSurvey: false } as any })
  const src = ((await ui.find({ type: 'Svg' })) as any).props.source as string
  expect(src).not.toContain('class="rest"') // the paw is up, not typing
  await ui.unmount()
})

test('a fresh install, nothing stored: the whole menu shows', async ($, on) => {
  on('state.get', () => ({ value: { value: undefined, version: 0 } }))
  on('store.get', () => ({ value: undefined }))
  const ui = await $.ui.mount({ plugin: 'copycat', surface: 'desktop', component: 'AbovePrompt', props: { bodyColumns: 120, hasSurvey: false } as any })
  expect(await ui.find({ key: 'dashboard' })).toBeDefined()
  expect(await ui.find({ key: 'open' })).toBeUndefined()
  await ui.unmount()
})

// the bar's cat follows the session's last notice: lens, stars (as the "Skill used" message), filing, tossing, crossed paws
const NOTICE_CATS = [
  ['learned', '#dff3ff'],
  ['used', '#f5c542'],
  ['filed', '>NEW<'],
  ['removed', 'animateMotion'],
  ['cross', '#e8140a'],
] as const
for (const [notice, mark] of NOTICE_CATS)
  test(`after a ${notice} notice the bar shows its cat`, async ($, on) => {
    on('state.get', () => ({ value: { value: { ...SEEDED, notice }, version: 1 } }))
    on('store.set', () => ({ value: undefined }))
    const ui = await $.ui.mount({ plugin: 'copycat', surface: 'desktop', component: 'AbovePrompt', props: { bodyColumns: 120, hasSurvey: false } as any })
    const src = ((await ui.find({ type: 'Svg' })) as any).props.source as string
    expect(src).toContain(mark)
    expect(src).not.toBe(catSvg('idle').replace('0 -12 64 60', '0 -6 64 60'))
    await ui.unmount()
  })

test('no notice: the plain cat', async ($, on) => {
  on('state.get', () => ({ value: { value: SEEDED, version: 1 } }))
  on('store.set', () => ({ value: undefined }))
  const ui = await $.ui.mount({ plugin: 'copycat', surface: 'desktop', component: 'AbovePrompt', props: { bodyColumns: 120, hasSurvey: false } as any })
  const src = ((await ui.find({ type: 'Svg' })) as any).props.source as string
  expect(src).toBe(catSvg('idle').replace('0 -12 64 60', '0 -6 64 60'))
  await ui.unmount()
})
