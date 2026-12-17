import { splitProps, type JSX } from 'solid-js'
import { cn } from '@/lib/style'

export type CheckboxProps = Omit<JSX.IntrinsicElements['input'], 'type'>

export function Checkbox(props: CheckboxProps) {
  const [local, rest] = splitProps(props, ['class'])

  return (
    <input
      {...rest}
      type="checkbox"
      data-slot="checkbox"
      class={cn(
        "border-border bg-surface before:border-primary-foreground after:bg-primary-foreground enabled:checked:border-primary enabled:checked:bg-primary enabled:indeterminate:border-primary enabled:indeterminate:bg-primary enabled:not-aria-invalid:hover:border-foreground/40 enabled:checked:not-aria-invalid:hover:border-primary focus-visible:outline-focus-ring disabled:border-disabled-border disabled:bg-disabled-surface disabled:checked:border-disabled-foreground disabled:checked:bg-disabled-foreground disabled:indeterminate:border-disabled-foreground disabled:indeterminate:bg-disabled-foreground dark:enabled:bg-foreground/[0.1] enabled:dark:checked:bg-primary enabled:dark:indeterminate:bg-primary enabled:aria-invalid:border-danger enabled:aria-invalid:checked:bg-danger enabled:aria-invalid:indeterminate:bg-danger aria-invalid:focus-visible:outline-danger enabled:dark:aria-invalid:checked:bg-danger enabled:dark:aria-invalid:indeterminate:bg-danger relative inline-grid size-[1.125rem] shrink-0 appearance-none place-content-center rounded-[0.3125rem] border align-middle shadow-xs transition-[background-color,border-color,box-shadow] duration-90 ease-out before:h-2 before:w-[0.3125rem] before:-translate-y-px before:scale-75 before:rotate-45 before:border-r-2 before:border-b-2 before:opacity-0 before:transition-[opacity,scale] before:duration-75 before:ease-out before:content-[''] after:absolute after:top-1/2 after:left-1/2 after:h-0.5 after:w-2 after:-translate-x-1/2 after:-translate-y-1/2 after:rounded-full after:opacity-0 after:transition-opacity after:duration-75 after:ease-out after:content-[''] checked:before:scale-100 checked:before:opacity-100 indeterminate:before:scale-75 indeterminate:before:opacity-0 indeterminate:after:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 enabled:checked:not-aria-invalid:hover:bg-[color-mix(in_oklab,var(--color-primary)_84%,var(--color-foreground))] disabled:cursor-not-allowed disabled:shadow-none disabled:before:shadow-none motion-reduce:transition-none motion-reduce:before:transition-none motion-reduce:after:transition-none dark:enabled:checked:not-aria-invalid:hover:bg-[color-mix(in_oklab,var(--color-primary)_84%,var(--color-background))]",
        local.class
      )}
    />
  )
}
