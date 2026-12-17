import { Button } from '@/components/button'
import { createSignal, onCleanup, type ComponentProps } from 'solid-js'
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockBody,
  CodeBlockHeader,
  CodeBlockTitle,
} from '@/components/code'
import CodeMirrorSurface from './CodeMirrorSurface'
import FileIcon from './FileIcon'

export default function DemoEditor(
  props: ComponentProps<typeof CodeMirrorSurface> & { filename: string }
) {
  const [action, setAction] = createSignal('Copy')
  let timer: number | undefined
  onCleanup(() => clearTimeout(timer))
  async function copy() {
    try {
      await navigator.clipboard.writeText(props.value)
      setAction('Copied')
    } catch {
      setAction('Select to copy')
    }
    clearTimeout(timer)
    timer = window.setTimeout(() => setAction('Copy'), 1700)
  }
  return (
    <CodeBlock data-demo-editor>
      <CodeBlockHeader>
        <CodeBlockTitle class="flex items-center gap-2">
          <FileIcon filename={props.filename} language={props.language} />
          <span class="truncate">{props.filename}</span>
        </CodeBlockTitle>
        <CodeBlockActions>
          <span class="text-muted-foreground text-xs">
            {props.readOnly ? (
              ''
            ) : (
              <span class="edit-cue">
                <svg
                  viewBox="0 0 16 16"
                  width="13"
                  height="13"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.6"
                  stroke-linejoin="round">
                  <path d="m2 14 1-4 9-9 3 3-9 9-4 1Zm8-11 3 3" />
                </svg>
                Edit me
              </span>
            )}
          </span>
          <Button
            size="sm"
            variant="ghost"
            type="button"
            aria-label={'Copy ' + props.filename}
            onClick={copy}>
            {action()}
          </Button>
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockBody>
        <CodeMirrorSurface {...props} />
      </CodeBlockBody>
    </CodeBlock>
  )
}
