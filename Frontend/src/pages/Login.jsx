import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { getDashboardPath } from '@/lib/getDashboardPath'
import { login } from '@/service/auth.service'
import { ArrowRight, LockKeyhole, Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader } from '@/components/ui/card'

function notifyOtherTabs() {
  try {
    localStorage.setItem('sweety:login', Date.now().toString())
  } catch {
    console.warn('Could not notify other tabs about login.')
  }
}

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const { setUser } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  async function handleLogin(event) {
    event.preventDefault()
    if (isSubmitting) return

    setError('')
    setIsSubmitting(true)

    try {
      const response = await login({ email: email.trim(), password })
      const user = response.data.user
      setUser(user)
      notifyOtherTabs()
      navigate(getDashboardPath(user.role), { replace: true })
    } catch (err) {
      setError(err.response?.data?.message || 'Could not sign in. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="relative grid min-h-dvh place-items-center bg-sidebar px-5 py-12">
      <img
        src="/trend.svg"
        alt=""
        className="dark:opacity-20 pointer-events-none absolute hidden w-full md:block"
      />

      <div className="relative w-full max-w-[408px]">
        <div className="mb-7 flex items-center justify-center gap-2">
          <img src="/sweety.svg" alt="" className="dark:invert h-8" />
          <span className="text-3xl font-bold tracking-tight">Sweety</span>
        </div>

        <Card className="gap-7 rounded-2xl pt-8 shadow-sm">
          <CardHeader className="gap-1.5 px-6 sm:px-8">
            <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
            <CardDescription>
              {location.state?.registered
                ? 'Account created. Sign in to continue.'
                : 'Sign in to your Sweety account.'}
            </CardDescription>
          </CardHeader>

          <CardContent className="px-6 sm:px-8">
            <form className="space-y-5" onSubmit={handleLogin}>
              <div className="space-y-2">
                <Label htmlFor="email">Email address</Label>
                <div className="relative">
                  <Mail aria-hidden="true" className="absolute top-3 left-3 size-4 text-muted-foreground" />
                  <Input
                    id="email"
                    name="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    className="h-10 pl-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <LockKeyhole aria-hidden="true" className="absolute top-3 left-3 size-4 text-muted-foreground" />
                  <Input
                    id="password"
                    name="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                    type="password"
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    className="h-10 pl-10"
                  />
                </div>
              </div>

              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

              <Button type="submit" disabled={isSubmitting} className="mt-1 h-10 w-full">
                {isSubmitting ? 'Signing in…' : 'Sign in'}
                {!isSubmitting && <ArrowRight aria-hidden="true" />}
              </Button>
            </form>
          </CardContent>

          <CardFooter className="justify-center gap-1 py-5">
            <span className="text-muted-foreground">New to Sweety?</span>
            <Link to="/signup" className="font-medium underline-offset-4 hover:underline">
              Create an account
            </Link>
          </CardFooter>
        </Card>
      </div>
    </main>
  )
}

export default Login
