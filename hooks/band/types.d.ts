export type SkillRow = { name: string; uses: number; last: string; inSession: boolean; created?: string }

export type Band = {
  lang: 'en' | 'es'
  skills: SkillRow[]
  total: number
  week: number
  pending: boolean
  /** the person hid the cat (/cat brings it back) */
  hidden: boolean
  /** the session's last copycat notice, until the next prompt: the bar's cat matches it */
  notice?: 'learned' | 'used' | 'filed' | 'removed' | 'cross'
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
