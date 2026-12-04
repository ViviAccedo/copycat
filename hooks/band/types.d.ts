export type SkillRow = { name: string; uses: number; last: string; inSession: boolean; created?: string }

export type Band = {
  lang: 'en' | 'es'
  skills: SkillRow[]
  total: number
  week: number
  pending: boolean
  open: boolean
  /** the person hid the cat (/cat brings it back) */
  hidden: boolean
  /** learned skills created since the menu was last opened */
  fresh?: number
  /** a learned skill was used in the last few minutes */
  recent?: boolean
  /** this is the first session after install: the cat waves hello */
  welcome?: boolean
  /** a one-off act playing in the band: putting on the disguise before hiding, or taking it off on /catshow */
  act?: 'disguise' | 'unmask'
}

declare module 'claude-code' {
  interface PluginState {
    'copycat': { band: Band }
  }
}
