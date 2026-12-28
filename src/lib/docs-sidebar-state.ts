import { appSessionStorage } from '@/lib/session-storage'

export function connectDocsSidebarState(root: ParentNode = document) {
  const state = appSessionStorage.get('docsSidebar')
  const choices = new Map<string, Set<string>>()
  const visible = new WeakSet<Element>()
  const observers = new ResizeObserver((entries) => {
    for (const { target, contentRect } of entries) {
      if (!contentRect.height) {
        visible.delete(target)
        continue
      }
      if (visible.has(target)) continue
      visible.add(target)
      const current = target.querySelector<HTMLElement>('a[aria-current=page]')
      const rail = target.closest<HTMLElement>('[data-slot=sidebar-content]')
      if (!rail || !current?.getClientRects().length) continue
      const bounds = rail.getBoundingClientRect()
      const { top, bottom } = current.getBoundingClientRect()
      if (top < bounds.top + 54 || bottom > bounds.bottom - 16)
        rail.scrollTop += top - bounds.top - rail.clientHeight * 0.35
    }
  })
  const cleanup = new AbortController()
  const { signal } = cleanup
  const views: Array<{ scope: string; render: () => void }> = []
  for (const tree of root.querySelectorAll<HTMLElement>('[data-chapters]')) {
    const scope = tree.dataset.chapters!
    const rail = tree.closest<HTMLElement>('[data-slot=sidebar-content]')!
    const filter = tree.querySelector<HTMLInputElement>('input[type=search]')
    const toggle = tree.querySelector<HTMLButtonElement>('[data-toggle-all]')
    const toolbar = tree.querySelector<HTMLElement>('[data-chapter-actions]')
    const status = tree.querySelector<HTMLElement>('[role=status]')!
    const groups = Array.from(
      tree.querySelectorAll<HTMLDetailsElement>(
        'details[data-docs-sidebar-group]'
      ),
      (details) => ({
        details,
        key: details.dataset.docsSidebarGroup!,
        initial: details.open,
        title: details
          .querySelector('summary span')!
          .textContent!.toLowerCase(),
        rows: Array.from(details.querySelectorAll('li')),
        parent: details.closest<HTMLElement>('[data-slot=sidebar-group]')!,
      })
    )
    const overrides = choices.get(scope) ?? new Set(state[scope] ?? [])
    choices.set(scope, overrides)
    // Persist only explicit choices. Following links must not add another
    // permanently open chapter at each stop.
    const expected = new WeakMap<HTMLDetailsElement, boolean>()
    function render() {
      const terms =
        filter?.value.trim().toLowerCase().split(/\s+/).filter(Boolean) ?? []
      let count = 0
      for (const { details, key, initial, title, rows, parent } of groups) {
        let matches = 0
        for (const row of rows) {
          const text = title + ' ' + row.textContent?.toLowerCase()
          row.hidden = !terms.every((word) => text.includes(word))
          if (!row.hidden) matches++
        }
        count += matches
        parent.hidden = !matches
        const open = terms.length
          ? Boolean(matches)
          : overrides.has('+' + key) || (initial && !overrides.has('-' + key))
        expected.set(details, open)
        details.open = open
      }
      status.textContent =
        terms.length && !count ? 'No pages found in this tab.' : ''
      if (toggle) {
        toggle.disabled = Boolean(terms.length)
        toggle.textContent = groups.every((g) => g.details.open)
          ? 'Collapse all'
          : 'Expand all'
      }
    }
    function save() {
      state[scope] = [...overrides]
      appSessionStorage.set('docsSidebar', state)
      for (const view of views) if (view.scope === scope) view.render()
    }
    function set(key: string, open: boolean) {
      overrides.delete((open ? '-' : '+') + key)
      overrides.add((open ? '+' : '-') + key)
    }
    views.push({ scope, render })
    for (const { details, key } of groups) {
      if (details.dataset.docsSidebarActive) overrides.delete('-' + key)
      details.addEventListener(
        'toggle',
        () => {
          if (details.open === expected.get(details) || filter?.value.trim())
            return
          set(key, details.open)
          save()
        },
        { signal }
      )
    }
    toggle?.addEventListener(
      'click',
      () => {
        const open = !groups.every((g) => g.details.open)
        for (const { key } of groups) set(key, open)
        save()
        rail.scrollTop = 0
      },
      { signal }
    )
    filter?.addEventListener(
      'input',
      () => {
        render()
        rail.scrollTop = 0
      },
      { signal }
    )
    filter?.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape' && filter.value) {
          e.stopPropagation()
          e.preventDefault()
          filter.value = ''
          render()
        }
        if (e.key === 'Enter' && filter.value.trim())
          tree
            .querySelector<HTMLAnchorElement>(
              'details[open] li:not([hidden]) a'
            )
            ?.click()
      },
      { signal }
    )
    if (toolbar) toolbar.hidden = false
    render()
    // Observe the panel becoming visible, not the height of its contents.
    // Opening a different chapter should never pull the user back.
    const panel = tree.closest<HTMLElement>('[role=tabpanel]')!
    observers.observe(panel)
  }
  return {
    destroy() {
      cleanup.abort()
      observers.disconnect()
    },
  }
}
