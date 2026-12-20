import { Menu } from '@base-ui/react/menu'
import { Ellipsis, Pencil, Trash2 } from 'lucide-react'

function ReadingMenu({ label, onEdit, onDelete }) {
  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={'Actions for ' + label}
        className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground"
      >
        <Ellipsis size={18} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={4} className="z-40">
          <Menu.Popup className="w-36 rounded-xl border bg-popover p-1 text-sm font-medium text-popover-foreground shadow-lg">
            <Menu.Item onClick={onEdit} className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 outline-none data-highlighted:bg-muted">
              <Pencil size={15} /> Edit
            </Menu.Item>
            <Menu.Item onClick={onDelete} className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-destructive outline-none data-highlighted:bg-destructive/10">
              <Trash2 size={15} /> Delete
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}

export default ReadingMenu
