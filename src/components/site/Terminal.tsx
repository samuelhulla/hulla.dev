import { createSignal, createMemo, For, Show } from 'solid-js'
import { Button } from '@/components/button'
import {
  complete,
  execute,
  emptyProject,
  filesFor,
  type Manual,
} from '@/lib/demos/terminal'
import { versions } from '@/data/versions'

import CommandTerminal from './CommandTerminal'
const shortcuts = [
  'hulla ui list card',
  'hulla ui add date-picker',
  'hulla ui add',
  'hulla doctor',
]
export default function Terminal(props: { manual: Manual }) {
  const [project, setProject] = createSignal(emptyProject())
  const [detail, expand] = createSignal('')
  const examples = createMemo(() =>
    project().installed.length
      ? [
          ...shortcuts.slice(0, 2),
          'tree',
          'hulla ui remove ' + project().installed[0],
        ]
      : shortcuts
  )

  return (
    <CommandTerminal
      name="hulla"
      demo="cli"
      prompt="hulla"
      label="Hulla command"
      version={versions.cli}
      intro="hulla --help"
      placeholder="ui add button"
      examples={examples()}
      caption="Type after hulla or paste a full command. Tab completes names. ↑ and ↓ recall commands. Changes stay in this tab."
      complete={(line) => complete(line, project(), props.manual)}
      reset={() => {
        setProject(emptyProject())
        expand('')
      }}
      execute={(command) => {
        const reply = execute(command, project(), props.manual)
        if (reply.project !== project()) {
          const changed = reply.project.installed.find(
            (n) => !project().installed.includes(n)
          )
          expand(changed ?? reply.project.installed[0] ?? '')
          setProject(reply.project)
        }

        return {
          ...reply,
          choices: reply.choices?.names.map((name) => ({
            label: name,
            command:
              'hulla ui add ' + name + ' --framework ' + reply.choices!.target,
          })),
        }
      }}>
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
                Run a command below to add a component and see what it imports.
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
    </CommandTerminal>
  )
}
