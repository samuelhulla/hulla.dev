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
const commands = {
  'With port': 'storefront --port 8080 --open',
  Omitted: 'storefront',
  Invalid: 'storefront --port nope',
  Empty: 'storefront --port=',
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
  const [source, setSource] = createSignal(commands['With port'])
  const outcome = createMemo(() => previewArguments(source()))
  return (
    <div class="demo-workspace" data-demo="args">
      <Hint>
        Compare an omitted port with <code>--port=</code>. Both have no value.
        Only one should fall back to port 3000.
      </Hint>
      <Samples
        label="Port"
        options={commands}
        source={source()}
        choose={setSource}
      />
      <label class="grid gap-2 text-sm">
        <span>
          Arguments after <code>preview</code>
        </span>
        <Input
          controlSize="md"
          class="font-mono"
          aria-label="Preview command arguments"
          value={source()}
          maxLength={200}
          onInput={(event) => setSource(event.currentTarget.value)}
        />
      </label>
      <div class="demo-split mt-4">
        <DemoEditor
          compact
          filename="preview.ts"
          label="Argument definitions"
          readOnly
          height={410}
          value={
            workflow
              .slice(0, workflow.indexOf('export function deploymentConfig'))
              .replace(/^import .* from '@hulla\/control'\n/m, '') +
            workflow
              .slice(
                workflow.indexOf('const cli = parser'),
                workflow.indexOf('export function previewArguments')
              )
              .trim() +
            `\n\nconst { port, open, project } = cli.parse(\n  ${JSON.stringify(source().trim() ? source().trim().split(/\s+/) : [])}\n).arguments`
          }
        />
        <div role="status">
          <Show
            when={outcome().values}
            fallback={
              <>
                <h4 class="text-danger mb-2 text-base font-medium">
                  Preview not started
                </h4>
                <p class="text-sm leading-6">{outcome().error}</p>
                <p class="text-muted-foreground mt-2 text-sm">
                  Fix the argument before starting the server.
                </p>
              </>
            }>
            {(values) => (
              <>
                <h4 class="text-success mb-3 text-base font-medium">
                  Ready to start {values().project}
                </h4>
                <DemoEditor
                  compact
                  filename="Parsed arguments"
                  label="Parsed arguments"
                  readOnly
                  value={`project.value  // ${JSON.stringify(values().project)}
open.value     // ${String(values().open)}
port.raw       // ${JSON.stringify(outcome().metadata?.rawPort)}
port.detected  // ${String(outcome().metadata?.portDetected)}
port.value     // ${outcome().metadata?.portDetected ? values().port : 'undefined'}

const listenOn = port.value ?? 3000
// ${values().port}`}
                  height={240}
                />
                <p class="text-muted-foreground mt-4 text-sm leading-6">
                  {outcome().metadata?.portDetected
                    ? `The supplied port is a number. Original input: ${outcome().metadata?.rawPort}.`
                    : 'No port supplied. Your application chooses the 3000 fallback.'}
                </p>
              </>
            )}
          </Show>
        </div>
      </div>
      <p class="text-muted-foreground mt-5 text-sm leading-6">
        This example passes space-separated arguments to @hulla/args. It never
        starts a server.
      </p>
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
  const [decision, report] = createSignal('The cache is empty.')
  const current = createMemo(() => {
    try {
      return { options: templateOptions(source()) }
    } catch (e) {
      return { error: e instanceof Error ? e.message : 'Check the options.' }
    }
  })
  const [error, setError] = createSignal('')
  const newFolder = () => {
    let n = projects().length + 1
    while (projects().some((p) => p.directory === './project-' + n)) n++
    return './project-' + n
  }
  const copy = () => {
    try {
      const options = templateOptions(source())
      const fresh =
        !cached() ||
        options.update === 'always' ||
        (options.update === 'commit' && remote() !== cached())
      if (fresh) {
        report(
          !cached()
            ? 'First download'
            : options.update === 'always'
              ? 'Forced a download'
              : 'New commit found'
        )
        cache(remote())
        setDownloads((count) => count + 1)
      } else
        report(
          options.update === 'never'
            ? 'Reused the cache without checking the remote'
            : 'Same commit, no download'
        )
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
      setError('')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause))
    }
  }
  return (
    <div class="demo-workspace" data-demo="gittar">
      <Hint>
        Copy the template, then advance the remote branch. Change{' '}
        <code>update</code> and copy again to see which revision reaches each
        folder. This simulation stays in memory.
      </Hint>
      <div class="demo-toolbar">
        <Presets
          label="update"
          values={['never', 'commit', 'always']}
          value={current().options?.update}
          disabled={!current().options}
          choose={(update) =>
            setSource(templateCall({ ...current().options!, update }))
          }
        />
        <Button
          size="md"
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
          size="md"
          variant="ghost"
          onClick={() => {
            setSource(templateSource)
            setProjects([])
            advance(1)
            cache(0)
            setDownloads(0)
            setError('')
            report('The cache is empty.')
          }}>
          Reset
        </Button>
      </div>
      <div class="demo-split" data-layout="equal">
        <div class="grid content-start gap-2">
          <DemoEditor
            compact
            filename="copy.ts"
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
          <div class="text-muted-foreground text-sm">
            The starter has two folders. Set <code>subpath</code> to{' '}
            <code>web</code> or <code>api</code>. Both use the same cached
            archive.
          </div>
        </div>
        <div>
          <div class="revision-line">
            <strong>Remote · r{remote()}</strong>
            <span>→</span>
            <strong>Cache · {cached() ? 'r' + cached() : 'empty'}</strong>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <Button size="md" disabled={!current().options} onClick={copy}>
              Copy starter
            </Button>
            <Button
              size="md"
              variant="outline"
              onClick={() => advance((n) => n + 1)}>
              Advance remote
            </Button>
            <p class="text-muted-foreground text-sm" role="status">
              {decision()} · {downloads()}{' '}
              {downloads() === 1 ? 'download' : 'downloads'}
            </p>
          </div>
          <Show when={error()}>
            <p class="text-danger mt-3 text-sm" role="status">
              {error()}
            </p>
          </Show>
          <div class="mt-5 grid max-h-80 gap-4 overflow-auto">
            <Index
              each={projects()}
              fallback={
                <p class="text-muted-foreground text-sm leading-6">
                  Copy a starter, change its title, then use a new destination.
                  The next copy starts from the unchanged cache.
                </p>
              }>
              {(project, index) => (
                <label class="grid gap-2 text-sm">
                  <span class="font-mono">
                    {project().directory} · r{project().revision}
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
        Each folder starts with the title from its copy of the template. Copying
        into an existing folder replaces your local edits.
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
