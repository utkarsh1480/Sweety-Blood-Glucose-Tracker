import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { register } from '@/service/auth.service'
import { ArrowRight, LockKeyhole, Mail, User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader } from '@/components/ui/card'

function Register() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const navigate = useNavigate()

  async function handleRegister(event) {
    event.preventDefault()
    if (isSubmitting) return

    if (!name.trim()) {
      setError('Enter your name.')
      return
    }

    if (!password.trim()) {
      setError('Enter a password.')
      return
    }

    setError('')
    setIsSubmitting(true)

    try {
      await register({ name: name.trim(), email: email.trim(), password })
      navigate('/login', { replace: true, state: { registered: true } })
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create your account. Please try again.')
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
            <h1 className="text-2xl font-semibold tracking-tight">Create your account</h1>
            <CardDescription>Start tracking your glucose readings.</CardDescription>
          </CardHeader>

          <CardContent className="px-6 sm:px-8">
            <form className="space-y-5" onSubmit={handleRegister}>
              <div className="space-y-2">
                <Label htmlFor="name">Full name</Label>
                <div className="relative">
                  <User aria-hidden="true" className="absolute top-3 left-3 size-4 text-muted-foreground" />
                  <Input
                    id="name"
                    name="name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    maxLength={100}
                    required
                    type="text"
                    autoComplete="name"
                    placeholder="Enter your full name"
                    className="h-10 pl-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email address</Label>
                <div className="relative">
                  <Mail aria-hidden="true" className="absolute top-3 left-3 size-4 text-muted-foreground" />
                  <Input
                    id="email"
                    name="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    maxLength={255}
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
                    minLength={8}
                    required
                    type="password"
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    className="h-10 pl-10"
                  />
                </div>
              </div>

              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

              <Button type="submit" disabled={isSubmitting} className="mt-1 h-10 w-full">
                {isSubmitting ? 'Creating account…' : 'Create account'}
                {!isSubmitting && <ArrowRight aria-hidden="true" />}
              </Button>
            </form>
          </CardContent>

          <CardFooter className="justify-center gap-1 py-5">
            <span className="text-muted-foreground">Already have an account?</span>
            <Link to="/login" className="font-medium underline-offset-4 hover:underline">
              Sign in
            </Link>
          </CardFooter>
        </Card>
      </div>
    </main>
  )
}

export default Register
