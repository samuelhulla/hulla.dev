import CommandTerminal, { type CommandResult } from './CommandTerminal'
import { versions } from '@/data/versions'
import { Hint, Presets } from './ExampleControls'
import workflow from '@/lib/demos/input-workflows.ts?raw'
import {
  createMemo,
  createSignal,
  For,
  Index,
  Match,
  Show,
  Switch,
} from 'solid-js'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { deploymentConfig, previewArguments } from '@/lib/demos/input-workflows'
import {
  templateCall,
  templateOptions,
  templateSource,
} from '@/lib/demos/workflow-models'
import DemoEditor from './DemoEditor'

const configs = {
  Valid: JSON.stringify({ replicas: 3 }, null, 2),
  'Invalid JSON': '{ "replicas": }',
  'Zero replicas': JSON.stringify({ replicas: 0 }, null, 2),
}
function Samples(props: {
  label: string
  options: Record<string, string>
  source: string
  choose: (source: string) => void
}) {
  const options = () => Object.keys(props.options)
  return (
    <div class="lab-actions">
      <Presets
        label={props.label}
        showLabel
        values={options()}
        value={options().find((key) => props.options[key] === props.source)}
        choose={(key) => props.choose(props.options[key]!)}
      />
    </div>
  )
}
function ControlDemo() {
  const [source, setSource] = createSignal(configs.Valid)
  const outcome = createMemo(() => deploymentConfig(source()))
  return (
    <div class="demo-workspace" data-demo="control">
      <Hint>
        Compare a thrown <code>SyntaxError</code> with a validation failure.
        Both return <code>Err</code>, but only one reaches the replica check.
      </Hint>
      <Samples
        label="Config"
        options={configs}
        source={source()}
        choose={setSource}
      />
      <div class="demo-split">
        <div class="grid min-w-0 content-start gap-2">
          <DemoEditor
            compact
            filename="deploy.json"
            label="Edit deployment config"
            language="json"
            value={source()}
            onChange={setSource}
            height={170}
          />
          <DemoEditor
            compact
            filename="parse.ts"
            readOnly
            label="Capture a JSON error"
            height={320}
            value={workflow
              .slice(0, workflow.indexOf('const cli = parser'))
              .replace(/^import .* from '@hulla\/args'\n/m, '')
              .trim()}
          />
        </div>
        <section class="demo-output" aria-label="Deployment result">
          <div class="demo-output-heading">
            <h4>Which checks ran?</h4>
          </div>
          <ol class="m-0 grid list-none gap-3 p-0 text-sm">
            <For
              each={['Parse JSON', 'Validate config', 'Build deployment plan']}>
              {(step, index) => (
                <li class="flex justify-between gap-4">
                  <span>
                    {index() + 1}. {step}
                  </span>
                  <span class="text-muted-foreground">
                    {outcome().steps.includes(step)
                      ? outcome().result.isErr() &&
                        outcome().steps.at(-1) === step
                        ? 'Err · handled'
                        : 'Ok'
                      : 'Not reached'}
                  </span>
                </li>
              )}
            </For>
          </ol>
          <p
            class={
              outcome().result.isOk()
                ? 'text-success mt-5 text-base'
                : 'text-danger mt-5 text-base'
            }
            role="status">
            {outcome().result.match(
              (value) => value,
              (error) => error.message
            )}
          </p>
          <DemoEditor
            compact
            readOnly
            filename="caller.ts"
            label="Handle the result"
            value={`const { result: plan } = deploymentConfig(source)
plan.match(
  message => showPlan(message),
  error => showProblem(error.message)
)
// ${outcome().result.match(
              (v) => 'showPlan(' + JSON.stringify(v) + ')',
              (e) => 'showProblem(' + JSON.stringify(e.message) + ')'
            )}`}
          />
        </section>
      </div>
      <p class="text-muted-foreground mt-5 text-sm leading-6">
        Runs @hulla/control locally. Thrown syntax errors and explicit
        validation failures both become results. Nothing is deployed.
      </p>
    </div>
  )
}

function ArgsDemo() {
  const initial = 'storefront --port 8080 --open'
  const [args, setArgs] = createSignal(initial)
  const definition =
    workflow
      .slice(0, workflow.indexOf('export function deploymentConfig'))
      .replace(/^import .* from '@hulla\/control'\n/m, '') +
    workflow
      .slice(
        workflow.indexOf('const cli = parser'),
        workflow.indexOf('export function previewArguments')
      )
      .trim()
  function parse(command: string): CommandResult {
    const source = command.replace(/^preview(?:\s+|$)/, '')
    if (source === '--help' || source === '-h')
      return {
        output:
          'preview <project> [--port <number>] [--open]\n\n  project   Lowercase project slug\n  --port    1 to 65535 (default 3000)\n  --open    Open the preview in a browser',
      }
    setArgs(source)
    const { values, error, metadata } = previewArguments(source)
    if (!values) return { failed: true, output: error ?? 'Check the command.' }
    const port = metadata?.portDetected
    return {
      output: [
        '  project   ' + JSON.stringify(values.project),
        '  open      ' + String(values.open),
        '  port.raw       ' +
          (JSON.stringify(metadata?.rawPort) ?? 'undefined'),
        '  port.detected  ' + String(port),
        '  port.value     ' + (port ? values.port + '  (number)' : 'undefined'),
        '',
        port
          ? 'listenOn → ' + values.port
          : 'No --port supplied. The fallback is 3000.',
      ].join('\n'),
    }
  }
  return (
    <div data-demo="args" class="demo-workspace">
      <div class="demo-split" data-layout="equal">
        <CommandTerminal
          name="@hulla/args"
          prompt="preview"
          label="Preview command arguments"
          version={versions.args}
          placeholder="storefront --port 8080"
          intro={'preview ' + initial}
          examples={[
            'storefront',
            'storefront --port=',
            'storefront --port 80',
            '--help',
          ]}
          complete={(line) => {
            const prefix = line.slice(0, line.lastIndexOf(' ') + 1)
            return ['storefront', '--port', '--open', '--help']
              .map((s) => prefix + s)
              .filter((s) => s.startsWith(line))
          }}
          caption="Try a project name with and without --port. ↑ recalls a command. Tab completes a flag. The parser runs in this tab without starting a server."
          execute={parse}
        />
        <DemoEditor
          compact
          filename="preview.ts"
          label="Argument definitions"
          readOnly
          height={630}
          value={
            definition +
            `\n\nconst argv = ${JSON.stringify(args().trim() ? args().trim().split(/\s+/) : [])}
const { port } = cli.parse(argv).arguments
if (port.detected && port.value === undefined)
  throw new Error('Supply a value for --port')
const listenOn = port.value ?? 3000`
          }
        />
      </div>
    </div>
  )
}

function GittarDemo() {
  const [source, setSource] = createSignal(templateSource)
  const [projects, setProjects] = createSignal<
    { directory: string; title: string; revision: number }[]
  >([])
  const [downloads, setDownloads] = createSignal(0)
  const [remote, advance] = createSignal(1)
  const [cached, cache] = createSignal(0)
  const current = createMemo(() => {
    try {
      return { options: templateOptions(source()) }
    } catch (e) {
      return { error: e instanceof Error ? e.message : 'Check the options.' }
    }
  })
  const newFolder = () => {
    let n = projects().length + 1
    while (projects().some((p) => p.directory === './project-' + n)) n++
    return './project-' + n
  }
  const run = (command: string): CommandResult => {
    if (command === 'help')
      return {
        output:
          '  bun copy.ts   Run the code in the editor\n  tree          List project folders and titles\n  clear         Clear the terminal',
      }
    if (command === 'tree' || command === 'ls')
      return {
        output:
          projects()
            .map(
              (p) =>
                p.directory +
                '  r' +
                p.revision +
                '\n  └─ title.txt   ' +
                p.title
            )
            .join('\n') || 'No copies yet. Run bun copy.ts.',
      }
    if (!/^bun\s+(?:run\s+)?(?:\.\/)?copy\.ts$/.test(command))
      return {
        failed: true,
        output: 'Run bun copy.ts to copy a starter, or type help.',
      }
    try {
      const options = templateOptions(source())
      const fresh =
        !cached() ||
        options.update === 'always' ||
        (options.update === 'commit' && remote() !== cached())
      const reason = !cached()
        ? 'First download'
        : options.update === 'always'
          ? 'Forced download'
          : fresh
            ? 'New commit found'
            : options.update === 'never'
              ? 'Reused archive without checking remote'
              : 'Same commit, no download'
      if (fresh) {
        cache(remote())
        setDownloads((n) => n + 1)
      }
      const project = {
        directory: options.outDir,
        revision: cached(),
        title: `${options.subpath} starter`,
      }
      setProjects((items) =>
        items.some((item) => item.directory === project.directory)
          ? items.map((item) =>
              item.directory === project.directory ? project : item
            )
          : [...items, project]
      )
      return {
        output: [
          '  cache     ' + reason,
          '  source    acme/starters/' + options.subpath + ' @ r' + cached(),
          '  copied    ' + project.directory + '/title.txt',
        ].join('\n'),
      }
    } catch (cause) {
      return {
        failed: true,
        output: cause instanceof Error ? cause.message : 'Check the options.',
      }
    }
  }
  return (
    <div class="demo-workspace" data-demo="gittar">
      <div class="demo-split" data-layout="equal">
        <div class="grid content-start gap-3">
          <DemoEditor
            compact
            filename="@hulla/gittar"
            label="Edit the gittar call"
            value={source()}
            onChange={setSource}
            height={300}
          />
          <Show when={current().error}>
            {(message) => (
              <span role="alert" class="lab-error">
                {message()}
              </span>
            )}
          </Show>
          <Presets
            label="update"
            showLabel
            values={['never', 'commit', 'always']}
            value={current().options?.update}
            disabled={!current().options}
            choose={(update) =>
              setSource(templateCall({ ...current().options!, update }))
            }
          />
          <div class="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={!current().options}
              onClick={() =>
                setSource(
                  templateCall({ ...current().options!, outDir: newFolder() })
                )
              }>
              Use a new destination
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => advance((n) => n + 1)}>
              Advance remote
            </Button>
          </div>
          <div class="revision-line">
            <strong>Remote · r{remote()}</strong>
            <span>→</span>
            <strong>Cache · {cached() ? 'r' + cached() : 'empty'}</strong>
            <span>
              {downloads()} {downloads() === 1 ? 'download' : 'downloads'}
            </span>
          </div>
          <p class="text-muted-foreground text-sm">
            Advance the remote and run <code>bun copy.ts</code> again. With{' '}
            <code>never</code>, Gittar reuses the cached revision. With{' '}
            <code>commit</code>, it checks for changes first.
          </p>
        </div>
        <div class="min-w-0">
          <CommandTerminal
            name="@hulla/gittar"
            label="Gittar sandbox command"
            version={versions.gittar}
            placeholder="bun copy.ts"
            intro="bun copy.ts"
            examples={['bun copy.ts', 'tree', 'clear']}
            caption="Simulated repository and files. Edit copy.ts to switch between web and api. Both folders share one archive."
            execute={run}
            reset={() => {
              setSource(templateSource)
              setProjects([])
              advance(1)
              cache(0)
              setDownloads(0)
            }}
          />
          <div class="mt-5 grid max-h-80 gap-4 overflow-auto">
            <Index
              each={projects()}
              fallback={
                <p class="text-muted-foreground text-sm leading-6">
                  Run bun copy.ts to create your first project.
                </p>
              }>
              {(project, index) => (
                <label class="grid gap-2 text-sm">
                  <span class="font-mono">
                    {project().directory}/title.txt · r{project().revision}
                  </span>
                  <Input
                    controlSize="md"
                    aria-label={`Project ${index + 1} title`}
                    value={project().title}
                    maxLength={60}
                    onInput={(event) => {
                      const title = event.currentTarget.value
                      setProjects((items) =>
                        items.map((item, i) =>
                          i === index ? { ...item, title } : item
                        )
                      )
                    }}
                  />
                </label>
              )}
            </Index>
          </div>
        </div>
      </div>
      <p class="text-muted-foreground mt-5 text-sm leading-6">
        Edit a title, then copy to a new destination. Reusing the same directory
        overwrites its title.
      </p>
    </div>
  )
}

export default function PackageWorkflowDemo(props: {
  kind: 'control' | 'args' | 'gittar'
}) {
  return (
    <Switch>
      <Match when={props.kind === 'control'}>
        <ControlDemo />
      </Match>
      <Match when={props.kind === 'args'}>
        <ArgsDemo />
      </Match>
      <Match when={props.kind === 'gittar'}>
        <GittarDemo />
      </Match>
    </Switch>
  )
}
