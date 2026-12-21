import { useEffect, useState } from 'react'
import { Dialog } from '@base-ui/react/dialog'
import { BookOpen, ChartColumn, Inbox, LayoutGrid, Menu, Settings, Stethoscope, Users, X } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { getDashboardPath } from '@/lib/getDashboardPath'
import { getInitials } from '@/lib/getInitials'

const patientPages = [
  { label: 'Overview', path: '/dashboard', icon: LayoutGrid },
  { label: 'Logbook', path: '/logbook', icon: BookOpen },
  { label: 'Reports', path: '/reports', icon: ChartColumn },
  { label: 'Doctors', path: '/doctors', icon: Stethoscope },
  { label: 'Settings', path: '/settings', icon: Settings },
]

const doctorPages = [
  { label: 'Overview', path: '/doctor/dashboard', icon: LayoutGrid },
  { label: 'My Patients', path: '/doctor/patients', icon: Users },
  { label: 'Requests', path: '/doctor/requests', icon: Inbox },
  { label: 'Settings', path: '/settings', icon: Settings },
]

function SidebarContent({ onClose }) {
  const { user } = useAuth()
  const pages = user.role === 'DOCTOR' ? doctorPages : patientPages

  return (
    <>
      <div className="flex items-center justify-between">
        <Link to={getDashboardPath(user.role)} onClick={onClose} className="flex items-center gap-2 px-3 text-3xl font-bold tracking-tight">
          <img src="/sweety.svg" alt="" className="dark:invert h-8" />
          Sweety
        </Link>
        {onClose && (
          <Dialog.Close aria-label="Close navigation" className="grid size-10 cursor-pointer place-items-center rounded-lg hover:bg-border">
            <X size={20} />
          </Dialog.Close>
        )}
      </div>

      <nav aria-label="Main" className="mt-10 flex grow flex-col gap-1 font-medium">
        {pages.map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            onClick={onClose}
            className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-foreground/85 last:mt-auto hover:bg-muted focus-visible:outline-2 focus-visible:outline-blue-600 aria-[current=page]:bg-foreground/10 aria-[current=page]:font-semibold aria-[current=page]:text-foreground"
          >
            <Icon size={19} aria-hidden="true" /> {label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-4 flex items-center gap-3 border-t px-3 pt-5">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-foreground text-xs font-semibold text-background">{getInitials(user.name)}</span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium" title={user.name}>{user.name}</p>
          <p className="truncate text-xs text-muted-foreground" title={user.email}>{user.email}</p>
        </div>
      </div>
    </>
  )
}

function Sidebar() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)

  // Close the drawer if the window becomes wide enough for the full sidebar.
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 64rem)')
    function closeDrawer() {
      if (desktop.matches) setOpen(false)
    }
    desktop.addEventListener('change', closeDrawer)
    return () => desktop.removeEventListener('change', closeDrawer)
  }, [])

  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-[clamp(220px,17vw,280px)] shrink-0 flex-col overflow-y-auto border-r bg-sidebar px-4 py-6 lg:flex">
        <SidebarContent />
      </aside>

      <Dialog.Root open={open} onOpenChange={setOpen}>
        <div className="flex items-center gap-3 border-b px-3 py-2 sm:px-6 lg:hidden">
          <Dialog.Trigger aria-label="Open navigation" className="grid size-11 cursor-pointer place-items-center rounded-lg hover:bg-muted">
            <Menu size={23} />
          </Dialog.Trigger>
          <Link to={getDashboardPath(user.role)} className="flex items-center gap-2 text-xl font-bold tracking-tight">
            <img src="/sweety.svg" alt="" className="dark:invert h-6" /> Sweety
          </Link>
        </div>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/30 transition-opacity duration-200 data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:transition-none" />
          <Dialog.Popup className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[88vw] flex-col overflow-y-auto bg-sidebar px-4 py-5 shadow-xl transition-transform duration-200 ease-out data-starting-style:-translate-x-full data-ending-style:-translate-x-full motion-reduce:transition-none">
            <Dialog.Title className="sr-only">Navigation</Dialog.Title>
            <SidebarContent onClose={() => setOpen(false)} />
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  )
}

export default Sidebar
