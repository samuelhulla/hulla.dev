import { splitProps, type JSX } from 'solid-js'
import { cn } from '@/lib/style'

export type ProgressProps = JSX.IntrinsicElements['progress']

export function Progress(props: ProgressProps) {
  const [local, rest] = splitProps(props, ['children', 'class'])

  return (
    <progress
      {...rest}
      data-slot="progress"
      class={cn(
        'bg-foreground/10 text-primary block h-1.5 w-full appearance-none overflow-hidden rounded-full border-0 indeterminate:animate-[progress-indeterminate_1.4s_ease-in-out_infinite] indeterminate:bg-[linear-gradient(90deg,color-mix(in_oklab,currentColor_12%,transparent)_0%,currentColor_50%,color-mix(in_oklab,currentColor_12%,transparent)_100%)] indeterminate:bg-[length:200%_100%] motion-reduce:transition-none motion-reduce:indeterminate:animate-none [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-current indeterminate:[&::-moz-progress-bar]:bg-transparent [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-transparent indeterminate:[&::-webkit-progress-bar]:bg-transparent [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-current [&::-webkit-progress-value]:transition-[inline-size] [&::-webkit-progress-value]:duration-300 motion-reduce:[&::-webkit-progress-value]:transition-none',
        local.class
      )}>
      {local.children}
    </progress>
  )
}
