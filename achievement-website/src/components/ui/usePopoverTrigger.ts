import { useDebounceFn, useMemoizedFn, useUnmount } from 'ahooks'
import {
  useEffect,
  useId,
  useRef,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react'

interface PopoverTriggerOptions {
  hover?: boolean
  disabled?: boolean
}

export function usePopoverTrigger(
  open: boolean,
  onOpenChange: (open: boolean) => void,
  { hover = false, disabled = false }: PopoverTriggerOptions = {},
) {
  const id = useId()
  const anchorRef = useRef<HTMLButtonElement>(null)
  const delayedOpen = useDebounceFn(
    () => {
      if (!disabled) onOpenChange(true)
    },
    { wait: 200 },
  )
  const delayedClose = useDebounceFn(() => onOpenChange(false), { wait: 300 })
  const cancelHover = useMemoizedFn(() => {
    delayedOpen.cancel()
    delayedClose.cancel()
  })
  const changeOpen = useMemoizedFn((nextOpen: boolean) => {
    cancelHover()
    if (!nextOpen || !disabled) onOpenChange(nextOpen)
  })
  useUnmount(cancelHover)
  useEffect(() => {
    cancelHover()
    if (disabled && open) changeOpen(false)
  }, [open, disabled, cancelHover, changeOpen])

  function contains(target: EventTarget | null) {
    return (
      target instanceof Node &&
      (anchorRef.current?.contains(target) || document.getElementById(id)?.contains(target))
    )
  }

  const interactionProps = {
    onPointerEnter(event: PointerEvent<HTMLElement>) {
      if (!hover || disabled || event.pointerType !== 'mouse') return
      cancelHover()
      if (!open) delayedOpen.run()
    },
    onPointerLeave(event: PointerEvent<HTMLElement>) {
      if (!hover || event.pointerType !== 'mouse') return
      cancelHover()
      if (!contains(event.relatedTarget) && !contains(document.activeElement) && open)
        delayedClose.run()
    },
    onBlur(event: FocusEvent<HTMLElement>) {
      // Pointer buttons deliberately blur themselves; native light-dismiss handles outside clicks.
      if (!event.relatedTarget && event.target instanceof HTMLButtonElement) return
      if (!contains(event.relatedTarget)) changeOpen(false)
    },
    onKeyDown(event: KeyboardEvent<HTMLElement>) {
      if (event.key !== 'Escape' || event.defaultPrevented || !open) return
      event.preventDefault()
      event.stopPropagation()
      changeOpen(false)
      anchorRef.current?.focus({ preventScroll: true })
    },
  }

  return {
    anchorRef,
    close: () => changeOpen(false),
    triggerProps: {
      ...interactionProps,
      ref: anchorRef,
      popoverTarget: id,
      'data-expanded': open,
      onClick(event: MouseEvent<HTMLButtonElement>) {
        if (event.defaultPrevented) return
        // The native invoker association prevents light-dismiss before this click.
        // React owns the toggle, so cancel the button's native toggle action.
        event.preventDefault()
        changeOpen(!open)
      },
    },
    popoverProps: {
      ...interactionProps,
      id,
      anchorRef,
      open: open && !disabled,
      onOpenChange: changeOpen,
    },
  }
}
