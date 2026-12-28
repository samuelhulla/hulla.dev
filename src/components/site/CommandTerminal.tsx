import { createSignal, type JSX, For, onMount, onCleanup, Show } from 'solid-js'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import '@/styles/terminal.css'

export type CommandResult = {
  output: string
  failed?: boolean
  clear?: boolean
  choices?: { label: string; command: string }[]
}
type Entry = CommandResult & { command: string }
function Tokens(props: { text: string }) {
  return (
    <For
      each={props.text.split(
        /((?<!\S)--?[\w-]+|\b(?:hulla|preview|bun)\b|<[^>\n]+>|\b(?:ui|add|list|remove|doctor|init|tree|clear|cat|help)\b|[\w/-]+\.tsx?x?|\b[\w-]+\.astro)/g
      )}>
      {(word) => (
        <span
          class={
            word.startsWith('-')
              ? 'term-flag'
              : /^(hulla|preview|bun)$/.test(word)
                ? 'term-bin'
                : /^(ui|add|list|remove|doctor|init|tree|clear|cat|help)$/.test(
                      word
                    )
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

export default function CommandTerminal(props: {
  name: string
  version: string
  label: string
  prompt?: string
  placeholder: string
  intro: string
  examples: string[]
  caption: string
  execute: (line: string) => CommandResult
  complete?: (line: string) => string[]
  reset?: () => void
  children?: JSX.Element
  demo?: string
}) {
  // Prefix only bare arguments. A pasted full command or shell utility
  // replaces it, so the prompt and the history always agree.
  const prefix = (value: string) => {
    const command = value.trimStart()
    const prompt = props.prompt
    if (
      !prompt ||
      command === 'clear' ||
      command === prompt ||
      command.startsWith(prompt + ' ')
    )
      return ''
    if (
      props.demo === 'cli' &&
      /^(?:tree|ls|npx|bunx|bun run|\$)(?:\s|$)/.test(command)
    )
      return ''
    return prompt + ' '
  }
  const short = (value: string) =>
    props.prompt && value.startsWith(props.prompt + ' ')
      ? value.slice(props.prompt.length + 1)
      : value
  const [history, remember] = createSignal<Entry[]>([])
  const [line, edit] = createSignal('')
  const [suggestions, suggest] = createSignal<string[]>([])
  const [shift, setShift] = createSignal(0)
  const [ready, setReady] = createSignal(false)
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

    const command = (prefix(value) + value.trimStart()).trim()
    if (!command) return
    const reply: CommandResult =
      command === 'clear' ? { clear: true, output: '' } : props.execute(command)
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
  const run = (command: string) => {
    submit(command)
    input.focus({ preventScroll: true })
  }
  const finish = () => {
    if (timer !== undefined) submit(props.intro)
  }
  onMount(() => {
    setReady(true)
    const host = root.closest<HTMLElement>('[data-terminal-host]') ?? root
    const receive = () => {
      const command = host.dataset.pendingCommand
      if (!command || props.demo !== 'cli') return false
      delete host.dataset.pendingCommand
      run(command)
      requestAnimationFrame(() => input.scrollIntoView({ block: 'nearest' }))
      return true
    }
    host.addEventListener('preview-command', receive)
    onCleanup(() => host.removeEventListener('preview-command', receive))
    if (receive()) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      submit(props.intro)
      return
    }
    let i = 0
    timer = window.setInterval(
      () => {
        if (i < short(props.intro).length)
          edit(short(props.intro).slice(0, ++i))
        else submit(props.intro)
      },
      Math.min(62, 740 / short(props.intro).length)
    )
  })
  onCleanup(cancel)
  return (
    <div
      ref={(el) => {
        root = el
      }}
      data-demo={props.demo}
      class="terminal">
      <div class="terminal-bar">
        <strong>
          <span aria-hidden="true">❯_</span> {props.name}
          <small>v{props.version}</small>
        </strong>
        <span>Browser sandbox</span>
        <Button
          size="sm"
          variant="ghost"
          disabled={!ready()}
          onClick={() => {
            props.reset?.()
            remember([])
            run(props.intro)
          }}>
          Reset
        </Button>
      </div>
      <div
        class="terminal-body"
        classList={{ 'term-solo': props.demo !== 'cli' }}>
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
                          <For each={choices()}>
                            {(choice) => (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => run(choice.command)}>
                                {choice.label}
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
            <Show when={prefix(line())}>
              <span class="term-prefix">{prefix(line()).trim()}</span>
            </Show>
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
                aria-label={props.label}
                autocomplete="off"
                autocapitalize="off"
                spellcheck={false}
                placeholder={props.placeholder}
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
                    edit(
                      index === history().length
                        ? draft
                        : short(history()[index]!.command)
                    )
                    suggest([])
                  }
                  if (
                    e.key === 'Tab' &&
                    !e.shiftKey &&
                    line() &&
                    !suggestions().length
                  ) {
                    const matches = (
                      props.complete?.(prefix(line()) + line()) ??
                      props.examples.filter((cmd) =>
                        cmd.startsWith(prefix(line()) + line())
                      )
                    ).map(short)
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

        {props.children}
      </div>
      <div class="terminal-tools">
        <strong>Try</strong>
        <For each={props.examples}>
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
      <div class="term-caption">{props.caption}</div>
    </div>
  )
}
