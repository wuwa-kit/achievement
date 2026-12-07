import { useEffect, useLayoutEffect, useRef, type ComponentPropsWithoutRef } from 'react'
import { useOverlayPresence } from './useOverlayPresence'
import './WDialog.css'

export type WDialogProps = Omit<ComponentPropsWithoutRef<'dialog'>, 'open'> & {
  open: boolean
  onOpenChange: (open: boolean) => void
  closeOnBackdrop?: boolean
  onAfterClose?: () => void
}

export function WDialog({
  open,
  onOpenChange,
  closeOnBackdrop = false,
  onAfterClose,
  className = '',
  children,
  onCancel,
  onClose,
  ...props
}: WDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const { present, content } = useOverlayPresence(open, ref, children)
  const wasPresent = useRef(false)
  useEffect(() => {
    if (present) wasPresent.current = true
    else if (wasPresent.current) {
      wasPresent.current = false
      onAfterClose?.()
    }
  }, [present, onAfterClose])

  useLayoutEffect(() => {
    const dialog = ref.current
    const dialogContent = contentRef.current
    if (!dialog || !dialogContent) return
    dialog.setAttribute('closedby', closeOnBackdrop ? 'any' : 'closerequest')
    if (open && !dialog.open) {
      // Prevent showModal() from saving the active control for focus restoration.
      const focused = dialog.ownerDocument.activeElement
      if (focused instanceof HTMLElement || focused instanceof SVGElement) focused.blur()
      // Start keyboard navigation at the dialog, without auto-focusing any controls.
      dialogContent.inert = true
      dialog.showModal()
      dialogContent.inert = false
    }
    if (!open && dialog.open) dialog.close()
  }, [open, closeOnBackdrop])

  if (!present) return null
  return (
    <dialog
      {...props}
      ref={ref}
      className={`w-dialog fixed inset-0 m-auto max-h-[88dvh] max-w-[calc(100%-28px)] rounded-xl border border-(--color-border) bg-(--color-surface) p-[var(--dialog-padding,0px)] text-(--color-text) shadow-[0_28px_90px] shadow-(color:--color-shadow)/32 backdrop:bg-(--color-scrim) backdrop:backdrop-blur-xs ${className}`}
      data-state={open ? 'open' : 'closing'}
      onCancel={(event) => {
        onCancel?.(event)
        if (event.target !== event.currentTarget || event.defaultPrevented) return
        event.preventDefault()
        onOpenChange(false)
      }}
      onClose={(event) => {
        onClose?.(event)
        if (event.target === event.currentTarget && open && !event.currentTarget.open)
          onOpenChange(false)
      }}
    >
      <div ref={contentRef} className="contents">
        {content}
      </div>
    </dialog>
  )
}
