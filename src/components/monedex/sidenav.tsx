import Link from 'next/link'
import AppLogo from '@/components/monedex/logo-app'
import NavLinks from '@/components/monedex/nav-links'

export default function SideNav() {
  return (
    <>
      <Link
        className="flex h-20 md:h-28 items-center justify-start  bg-monedex-foreground/80 px-4 md:mb-3 hover:bg-monedex-foreground transition-colors"
        href="/monedex/dashboard"
      >
        <div className="text-monedex-light">
          <AppLogo />
        </div>
      </Link>

      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-white/10 bg-monedex-primary/95 backdrop-blur px-2 py-1.5 md:static md:h-full md:flex md:flex-col md:border-t-0 md:bg-transparent md:backdrop-blur-none md:px-3 md:py-3">

        <div className="grid grid-cols-5 items-center gap-1 md:grid-cols-1 md:gap-3">
          <NavLinks />
        </div>
      </div>
    </>
  )
}
