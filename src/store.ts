import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { byId, keyOf, type Line, type Config } from './catalog'
type Overlay = 'menu' | 'search' | 'bag' | 'quick' | 'model' | 'photo' | 'filters' | 'shop' | null
type State = {
  dark: boolean
  lines: Line[]
  saved: string[]
  compare: string[]
  choices: Record<string, Config>
  overlay: Overlay
  focus: string
  note: string
  change: (cfg: Config) => void
  toggle: () => void
  add: (cfg: Config, qty?: number, open?: boolean) => boolean
  quantity: (key: string, qty: number) => void
  save: (id: string) => void
  versus: (id: string) => void
  open: (overlay: Overlay, focus?: string) => void
  tell: (msg: string) => void
}
let timer: ReturnType<typeof setTimeout>
const toggle = (set: string[], id: string) =>
  set.includes(id) ? set.filter((x) => x !== id) : [...set, id]
export const useShop = create<State>()(
  persist(
    (set, get) => ({
      dark: document.documentElement.dataset.theme === 'dark',
      lines: [],
      saved: [],
      compare: [],
      choices: {},
      overlay: null,
      focus: '',
      note: '',
      change: (cfg) => set((s) => ({ choices: { ...s.choices, [cfg.id]: cfg } })),
      toggle: () =>
        set((s) => {
          const theme = s.dark ? 'light' : 'dark'
          document.documentElement.dataset.theme = theme
          try {
            localStorage.setItem('forma-theme', theme)
          } catch {}
          return { dark: !s.dark }
        }),
      open: (overlay, focus = '') => set({ overlay, focus }),
      tell: (note) => {
        clearTimeout(timer)
        set({ note })
        timer = setTimeout(() => set({ note: '' }), 3000)
      },
      add: (cfg, qty = 1, open = true) => {
        const { lines, tell } = get(),
          key = keyOf(cfg),
          p = byId[cfg.id]
        if (lines.filter((l) => l.id === p.id).reduce((n, l) => n + l.qty, 0) + qty > p.stock) {
          tell('Only ' + p.stock + ' available, including pieces in your bag.')
          return false
        }
        const exists = lines.some((l) => keyOf(l) === key)
        set({
          lines: exists
            ? lines.map((l) => (keyOf(l) === key ? { ...l, qty: l.qty + qty } : l))
            : [...lines, { ...cfg, qty }],
          overlay: open ? 'bag' : null,
        })
        return true
      },
      quantity: (key, qty) => {
        const { lines, tell } = get(),
          item = lines.find((l) => keyOf(l) === key)
        if (!item) return
        const updated = lines.map((l) => (keyOf(l) === key ? { ...l, qty } : l)).filter((l) => l.qty > 0)
        if (updated.filter((l) => l.id === item.id).reduce((n, l) => n + l.qty, 0) > byId[item.id].stock)
          return tell('All available units are in your bag.')
        set({ lines: updated })
      },
      save: (id) => {
        const { saved, tell } = get()
        tell(saved.includes(id) ? 'Removed from wishlist' : byId[id].name + ' saved to wishlist')
        set({ saved: toggle(saved, id) })
      },
      versus: (id) => {
        const { compare, tell } = get()
        if (compare.length === 3 && !compare.includes(id))
          return tell('Remove a product from comparison to add another.')
        set({ compare: toggle(compare, id) })
        tell(compare.includes(id) ? 'Removed from comparison' : byId[id].name + ' added to comparison')
      },
    }),
    {
      name: 'forma-kit-v1',
      partialize: (s) => ({ lines: s.lines, saved: s.saved, compare: s.compare, choices: s.choices }),
    },
  ),
)
export const open = useShop.getState().open
export const close = () => open(null)
export const tell = useShop.getState().tell
export const api = async <T = Record<string, string>>(action: string, body?: unknown): Promise<T> => {
  const r = await fetch(
    '/api/' + action,
    body
      ? { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } }
      : undefined,
  )
  const data = await r.json().catch(() => ({ error: 'The studio is offline. Please try again.' }))
  if (!r.ok || data.error) throw Error(data.error || 'Please try again.')
  return data
}
