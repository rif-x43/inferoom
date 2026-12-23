import * as React from 'react'
import { X } from 'lucide-react'
import { Dialog as SheetPrimitive } from 'radix-ui'
import { focusPanelOnOpen } from '@/lib/focus'
import { cn } from '@/lib/utils'

const Sheet = SheetPrimitive.Root
const SheetTrigger = SheetPrimitive.Trigger
const SheetClose = SheetPrimitive.Close

/**
 * A bottom sheet on phones and a right-hand panel from 768 px up. Same content, one
 * component: item details, member profiles, the classroom switcher on phones.
 */
function SheetContent({
  className,
  children,
  hideClose = false,
  onOpenAutoFocus,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & { hideClose?: boolean }) {
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Overlay
        className={cn(
          'fixed inset-0 z-50 bg-overlay',
          'duration-200 ease-standard data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0',
        )}
      />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        className={cn(
          'fixed z-50 flex flex-col gap-4 bg-popover text-popover-foreground shadow-overlay outline-none',
          // Phone: from the bottom, rounded top, safe area respected.
          'inset-x-0 bottom-0 max-h-[85dvh] rounded-t-2xl border-t px-page pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]',
          'data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom',
          // Tablet and desktop: from the right, full height.
          'md:inset-y-0 md:right-0 md:left-auto md:max-h-none md:w-96 md:rounded-none md:rounded-l-2xl md:border-t-0 md:border-l md:p-6',
          'md:data-[state=closed]:slide-out-to-right md:data-[state=open]:slide-in-from-right',
          'duration-200 ease-standard',
          className,
        )}
        onOpenAutoFocus={(event) => {
          focusPanelOnOpen(event, onOpenAutoFocus)
        }}
        {...props}
      >
        {/* Grab handle: tells phone users the sheet can be dismissed. */}
        <div
          className="absolute top-2 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-border-strong md:hidden"
          aria-hidden="true"
        />
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        {!hideClose && (
          <SheetPrimitive.Close className="absolute top-4 right-4 grid size-8 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-hover hover:text-foreground">
            <X className="size-4" />
            <span className="sr-only">Close</span>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('space-y-1 pr-8', className)} {...props} />
}

function SheetTitle({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return <SheetPrimitive.Title className={cn('text-xl font-semibold', className)} {...props} />
}

function SheetDescription({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      className={cn('text-sm text-muted-foreground', className)}
      {...props}
    />
  )
}

export { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger }
