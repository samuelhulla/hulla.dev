import {
  createSignal,
  createMemo,
  For,
  onMount,
  onCleanup,
  Show,
} from 'solid-js'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import {
  complete,
  execute,
  emptyProject,
  filesFor,
  type Manual,
  type Reply,
} from '@/lib/demos/terminal'
import { versions } from '@/data/versions'
import '@/styles/terminal.css'

type Entry = Pick<Reply, 'output' | 'failed' | 'choices'> & { command: string }
const help = 'hulla --help'
const shortcuts = [
  'hulla ui list card',
  'hulla ui add date-picker',
  'hulla ui add',
  'hulla doctor',
]
function Tokens(props: { text: string }) {
  return (
    <For
      each={props.text.split(
        /((?<!\S)--?[\w-]+|\bhulla\b|<[^>\n]+>|\b(?:ui|add|list|remove|doctor|init|tree|clear)\b|[\w/-]+\.tsx?x?|\b[\w-]+\.astro)/g
      )}>
      {(word) => (
        <span
          class={
            word.startsWith('-')
              ? 'term-flag'
              : word === 'hulla'
                ? 'term-bin'
                : /^(ui|add|list|remove|doctor|init|tree|clear)$/.test(word)
                  ? 'term-verb'
                  : word.startsWith('<') || /\.(astro|tsx?)$/.test(word)
                    ? 'term-path'
                    : ''
          }>
          {word}
        </span>
      )}
    </For>
  )
}
export default function Terminal(props: { manual: Manual }) {
  const [project, setProject] = createSignal(emptyProject())
  const [history, remember] = createSignal<Entry[]>([])
  const [line, edit] = createSignal('')
  const [suggestions, suggest] = createSignal<string[]>([])
  const [shift, setShift] = createSignal(0)
  const [ready, setReady] = createSignal(false)
  const [detail, expand] = createSignal('')
  let root!: HTMLDivElement
  let screen!: HTMLDivElement
  let input!: HTMLInputElement
  let index = 0,
    draft = ''
  let timer: number | undefined
  const cancel = () => {
    clearInterval(timer)
    timer = undefined
  }
  const submit = (value: string) => {
    cancel()
    const command = value.trim()
    if (!command) return
    const reply = execute(command, project(), props.manual)
    if (reply.project !== project()) {
      const changed = reply.project.installed.find(
        (n) => !project().installed.includes(n)
      )
      expand(changed ?? reply.project.installed[0] ?? '')
      setProject(reply.project)
    }
    const items = reply.clear
      ? []
      : [
          ...history(),
          {
            command,
            output: reply.output,
            failed: reply.failed,
            choices: reply.choices,
          },
        ].slice(-30)
    remember(items)
    index = items.length
    edit('')
    draft = ''
    suggest([])
    requestAnimationFrame(() => {
      const latest = screen.lastElementChild as HTMLElement | null
      if (latest) screen.scrollTop = Math.max(0, latest.offsetTop - 16)
    })
  }
  const examples = createMemo(() =>
    project().installed.length
      ? [
          ...shortcuts.slice(0, 2),
          'tree',
          'hulla ui remove ' + project().installed[0],
        ]
      : shortcuts
  )
  const run = (command: string) => {
    submit(command)
    input.focus({ preventScroll: true })
  }
  const finish = () => {
    if (timer !== undefined) submit(help)
  }
  onMount(() => {
    setReady(true)
    const host = root.closest<HTMLElement>('[data-terminal-host]') ?? root
    const receive = () => {
      const command = host.dataset.pendingCommand
      if (!command) return false
      delete host.dataset.pendingCommand
      run(command)
      requestAnimationFrame(() => input.scrollIntoView({ block: 'nearest' }))
      return true
    }
    host.addEventListener('preview-command', receive)
    onCleanup(() => host.removeEventListener('preview-command', receive))
    if (receive()) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      submit(help)
      return
    }
    let i = 0
    timer = window.setInterval(() => {
      if (i < help.length) edit(help.slice(0, ++i))
      else submit(help)
    }, 62)
  })
  onCleanup(cancel)
  return (
    <div
      ref={(el) => {
        root = el
      }}
      data-demo="cli"
      class="terminal">
      <div class="terminal-bar">
        <strong>
          <span aria-hidden="true">❯_</span> hulla{' '}
          <small>v{versions.cli}</small>
        </strong>
        <span>Browser sandbox</span>
        <Button
          size="sm"
          variant="ghost"
          disabled={!ready()}
          onClick={() => {
            setProject(emptyProject())
            expand('')
            remember([])
            run(help)
          }}>
          Reset
        </Button>
      </div>
      <div class="terminal-body">
        <div class="terminal-left">
          <div
            class="terminal-log"
            ref={(el) => {
              screen = el
            }}
            role="log"
            aria-label="Terminal output"
            tabindex="0">
            <For each={history()}>
              {(entry) => (
                <div class="terminal-entry">
                  <div class="terminal-line">
                    <span aria-hidden="true">❯ </span>
                    <Tokens text={entry.command} />
                  </div>
                  <div
                    class="terminal-output"
                    classList={{ 'term-failed': entry.failed }}>
                    <For each={entry.output.split('\n')}>
                      {(row) => {
                        const columns = row.match(/^ {2}(.+?)\s{2,}(.+)$/)
                        return columns ? (
                          <div class="term-columns">
                            <span>{columns[1]}</span>
                            <span>{columns[2]}</span>
                          </div>
                        ) : (
                          <div>
                            <Tokens text={row || ' '} />
                          </div>
                        )
                      }}
                    </For>
                    <Show when={entry.choices}>
                      {(choices) => (
                        <div class="term-choices">
                          <For each={choices().names}>
                            {(name) => (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  run(
                                    'hulla ui add ' +
                                      name +
                                      ' --framework ' +
                                      choices().target
                                  )
                                }>
                                {name}
                              </Button>
                            )}
                          </For>
                        </div>
                      )}
                    </Show>
                  </div>
                </div>
              )}
            </For>
          </div>
          <Show when={suggestions().length}>
            <div class="term-suggestions">
              <For each={suggestions().slice(0, 8)}>
                {(s) => (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      edit(s + ' ')
                      suggest([])
                      input.focus()
                    }}>
                    {s.split(' ').pop()}
                  </Button>
                )}
              </For>
            </div>
          </Show>
          <form
            class="terminal-prompt"
            onSubmit={(e) => {
              e.preventDefault()
              run(line())
            }}>
            <span aria-hidden="true">❯</span>
            <div class="term-edit">
              <div aria-hidden="true" class="term-ink">
                <div style={{ transform: 'translateX(-' + shift() + 'px)' }}>
                  <Tokens text={line()} />
                </div>
              </div>
              <Input
                onScroll={(e) => setShift(e.currentTarget.scrollLeft)}
                ref={(el) => {
                  input = el
                }}
                variant="underline"
                aria-label="Hulla command"
                autocomplete="off"
                autocapitalize="off"
                spellcheck={false}
                placeholder="Type a command…"
                disabled={!ready()}
                value={line()}
                maxLength={300}
                onFocus={finish}
                onInput={(e) => {
                  cancel()
                  edit(e.currentTarget.value)
                  suggest([])
                  index = history().length
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                    e.preventDefault()
                    if (index === history().length) draft = line()
                    index = Math.max(
                      0,
                      Math.min(
                        history().length,
                        index + (e.key === 'ArrowUp' ? -1 : 1)
                      )
                    )
                    edit(history()[index]?.command ?? draft)
                    suggest([])
                  }
                  if (
                    e.key === 'Tab' &&
                    !e.shiftKey &&
                    line() &&
                    !suggestions().length
                  ) {
                    const matches = complete(line(), project(), props.manual)
                    if (!matches.length) return
                    e.preventDefault()
                    if (matches.length === 1) edit(matches[0] + ' ')
                    else suggest(matches)
                  }
                  if (e.key === 'Escape') suggest([])
                }}
              />
            </div>
            <Button
              size="sm"
              type="submit"
              disabled={!ready() || !line().trim()}>
              Run ↵
            </Button>
          </form>
        </div>
        <aside class="term-project" aria-label="Preview project">
          <div class="flex items-center justify-between gap-2">
            <strong>Project files</strong>
            <code>{project().target}</code>
          </div>
          <small>src/components/</small>
          <Show
            when={project().installed.length}
            fallback={
              <div class="term-empty">
                <strong>No components yet</strong>
                <p>
                  Run a command below to add a component and see what it
                  imports.
                </p>
              </div>
            }>
            <For each={project().installed}>
              {(family) => (
                <div class="term-folder">
                  <Button
                    class="w-full justify-start"
                    variant="ghost"
                    size="sm"
                    aria-expanded={detail() === family}
                    onClick={() => expand(detail() === family ? '' : family)}>
                    {detail() === family ? '▾' : '▸'} {family}/
                  </Button>
                  <Show when={detail() === family}>
                    <For each={filesFor(project(), [family])}>
                      {(file) => (
                        <a
                          target="_blank"
                          rel="noreferrer"
                          href={
                            'https://github.com/hulladev/ui/blob/v' +
                            versions.ui +
                            '/generated/' +
                            project().target +
                            '/' +
                            file.slice('src/components/'.length)
                          }>
                          {file.split('/').pop()} ↗
                        </a>
                      )}
                    </For>
                    <a class="term-doc" href={'/docs/ui/components/' + family}>
                      View component →
                    </a>
                  </Show>
                </div>
              )}
            </For>
          </Show>
        </aside>
      </div>
      <div class="terminal-tools">
        <strong>Try</strong>
        <For each={examples()}>
          {(cmd) => (
            <Button
              variant="outline"
              size="sm"
              disabled={!ready()}
              onClick={() => run(cmd)}>
              {cmd}
            </Button>
          )}
        </For>
      </div>
      <div class="term-caption">
        Tab completes commands. ↑ and ↓ recall them. This preview uses the
        published help and UI registry. Changes stay in memory.
      </div>
    </div>
  )
}
