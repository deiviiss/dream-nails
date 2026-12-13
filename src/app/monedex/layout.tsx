import { type Metadata } from 'next'
import { redirect } from 'next/navigation'
import type { JSX } from 'react'
import { FaArrowUp } from 'react-icons/fa'
import { getUserSessionServer } from '@/actions'
import { ButtonScrollTop } from '@/components/monedex/button-scroll-top'
import SideNav from '@/components/monedex/sidenav'

export const metadata: Metadata = {
  title: {
    template: '%s | Monedex',
    default: 'Monedex'
  }
}

export default async function RootLayout({
  children
}: {
  children: React.ReactNode
}): Promise<JSX.Element> {
  const user = await getUserSessionServer()

  if (!user) {
    redirect('/auth/login?redirectTo=/monedex/dashboard')
  }

  if (user.role !== 'admin' && user.role !== 'stylist') {
    redirect('/')
  }

  return (
    <>
      <main className="flex flex-col md:flex-row md:overflow-hidden bg-monedex-primary text-monedex-primary min-h-screen">

        <div className="w-full flex-none md:w-64">
          <SideNav />
        </div>

        <div className="w-full flex-1 max-w-7xl mx-auto px-3 pt-4 pb-28 md:overflow-y-auto md:p-12">
          {children}
        </div>

        <div className="fixed bottom-20 right-3 md:hidden z-20">
          <ButtonScrollTop
            className="h-10 w-10 rounded-full bg-monedex-tertiary/90 text-monedex-light shadow-md hover:bg-monedex-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 print:hidden"
            icon={<FaArrowUp className="w-3.5 h-3.5" />}
          />
        </div>

      </main>

    </>
  )
}
