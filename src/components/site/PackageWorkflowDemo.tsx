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
  installPlan,
  installSource,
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
const installs = {
  Astro: installSource,
  React: 'hulla ui add --framework react button dialog',
  Solid: 'hulla ui add --framework solid button dialog',
  'React Native': 'hulla ui add --framework react-native button',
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
            value={workflow
              .slice(
                workflow.indexOf('const parsed = tcf'),
                workflow.indexOf("  steps.push('Validate")
              )
              .trim()
              .replaceAll('\n  ', '\n')}
          />
        </div>
        <section class="demo-output" aria-label="Deployment result">
          <div class="demo-output-heading">
            <h4>Deployment pipeline</h4>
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
        preview{' '}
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
          value={workflow
            .slice(
              workflow.indexOf('const cli = parser'),
              workflow.indexOf('export function previewArguments')
            )
            .trim()}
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
                  language="json"
                  readOnly
                  value={JSON.stringify(values(), null, 2)}
                  height={150}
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
      return templateOptions(source())
    } catch {
      return undefined
    }
  })
  const [error, setError] = createSignal('')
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
          value={current()?.update}
          choose={(update) => {
            setSource(
              JSON.stringify(
                { ...(current() ?? JSON.parse(templateSource)), update },
                null,
                2
              )
            )
            setError('')
          }}
        />
        <Button
          size="md"
          variant="outline"
          onClick={() => {
            try {
              setSource(
                JSON.stringify(
                  {
                    ...templateOptions(source()),
                    outDir: `./project-${projects().length + 1}`,
                  },
                  null,
                  2
                )
              )
            } catch {
              setSource(templateSource)
            }
          }}>
          Use a new destination
        </Button>
      </div>
      <div class="demo-split" data-layout="equal">
        <div class="grid content-start gap-2">
          <DemoEditor
            compact
            filename="download.options.json"
            label="Edit template options"
            language="json"
            value={source()}
            onChange={setSource}
            height={170}
          />
          <DemoEditor
            compact
            readOnly
            filename="copy.ts"
            label="Copy the template"
            value={
              "import gittar from '@hulla/gittar'\nimport options from './download.options.json'\n\nawait gittar({\n  url: 'acme/starters',\n  ...options,\n})"
            }
          />
        </div>
        <div>
          <div class="revision-line">
            <strong>Remote · r{remote()}</strong>
            <span>→</span>
            <strong>Cache · {cached() ? 'r' + cached() : 'empty'}</strong>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <Button size="md" onClick={copy}>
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

function CliDemo() {
  const [source, setSource] = createSignal(installSource)
  const plan = createMemo(() => {
    try {
      return { files: installPlan(source()) }
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) }
    }
  })
  return (
    <div class="demo-workspace" data-demo="cli">
      <Hint>
        Edit the component names or choose a framework. The preview reads the
        registry file list without writing to your project.
      </Hint>
      <Samples
        label="Framework"
        options={installs}
        source={source()}
        choose={setSource}
      />
      <div class="demo-split" data-layout="equal">
        <DemoEditor
          compact
          filename="Terminal"
          label="Edit install command"
          language="text"
          value={source()}
          onChange={setSource}
          height={90}
        />
        <div>
          <Show
            when={plan().files}
            fallback={
              <p class="text-danger text-sm leading-6" role="status">
                {plan().error}
              </p>
            }>
            {(files) => (
              <DemoEditor
                compact
                filename="Files to install"
                label="Files to install"
                language="text"
                value={files().join('\n')}
                readOnly
                height={200}
              />
            )}
          </Show>
        </div>
      </div>
      <p class="text-muted-foreground mt-5 text-sm leading-6">
        This preview lists the selected families at their default paths. The CLI
        may also install dependencies and support files. No command runs here.
      </p>
    </div>
  )
}

export default function PackageWorkflowDemo(props: {
  kind: 'control' | 'args' | 'gittar' | 'cli'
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
      <Match when={props.kind === 'cli'}>
        <CliDemo />
      </Match>
    </Switch>
  )
}
