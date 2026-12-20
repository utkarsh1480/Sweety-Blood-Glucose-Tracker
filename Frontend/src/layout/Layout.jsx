import { Outlet } from 'react-router-dom'
import Sidebar from '@/components/dashboard/Sidebar'

function Layout() {
  return (
    <div className="min-h-dvh text-foreground lg:flex">
      <Sidebar />
      <main className="mx-auto min-w-0 max-w-[1400px] flex-1 px-3 pb-12 sm:px-6 lg:px-9 xl:px-12">
        <Outlet />
      </main>
    </div>
  )
}

export default Layout
