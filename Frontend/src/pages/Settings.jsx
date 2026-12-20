import { useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { getInitials } from '@/lib/getInitials'
import { logout } from '@/service/auth.service'
import { LogOut } from 'lucide-react'
import ThemePicker from '@/components/settings/ThemePicker'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

function notifyOtherTabs() {
  try {
    localStorage.setItem('sweety:logout', Date.now().toString())
  } catch {
  
    console.warn('Could not notify other tabs about logout.')
  }
}

function Settings() {
  const { user, setUser } = useAuth()
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [error, setError] = useState('')

  async function handleLogout() {
    if (isLoggingOut) return

    setError('')
    setIsLoggingOut(true)

    try {
      await logout()
      notifyOtherTabs()
      setUser(null)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not sign out. Please try again.')
    } finally {
      setIsLoggingOut(false)
    }
  }

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b py-6 sm:py-7">
        <h1 className="text-3xl font-bold tracking-tight sm:text-[34px]">Settings</h1>
      </header>

      <section className="grid gap-5 border-b py-7 sm:py-9 md:grid-cols-[1fr_2fr] md:gap-10">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Profile</h2>
          <p className="mt-1 text-sm text-muted-foreground">Your personal details on Sweety.</p>
        </div>
        <div className="grid min-w-0 max-w-xl gap-5">
          <div className="flex items-center gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-full bg-foreground text-lg font-semibold text-background">{getInitials(user.name)}</span>
            <div>
              <p className="font-semibold wrap-anywhere">{user.name}</p>
              <p className="text-sm text-muted-foreground">Personal account</p>
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="name">Full name</Label>
            <Input id="name" name="name" autoComplete="name" value={user.name} readOnly className="h-11 px-3" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="email">Email address</Label>
            <Input id="email" name="email" type="email" autoComplete="email" value={user.email} readOnly className="h-11 px-3" />
          </div>
        </div>
      </section>

      <section className="grid gap-5 border-b py-7 sm:py-9 md:grid-cols-[1fr_2fr] md:gap-10">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Appearance</h2>
          <p className="mt-1 text-sm text-muted-foreground">Changes apply immediately in this browser.</p>
        </div>
        <ThemePicker />
      </section>

      <section className="grid gap-5 py-7 sm:py-9 md:grid-cols-[1fr_2fr] md:gap-10">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Session</h2>
          <p className="mt-1 text-sm text-muted-foreground">Sign out on this device.</p>
        </div>
        <div className="self-center">
          <Button
            variant="outline"
            className="h-10 px-4"
            onClick={handleLogout}
            disabled={isLoggingOut}
          >
            <LogOut /> {isLoggingOut ? 'Signing out…' : 'Sign out'}
          </Button>
          {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
        </div>
      </section>
    </>
  )
}

export default Settings
