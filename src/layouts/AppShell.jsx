import { Component, useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Command, LogOut, Menu as MenuIcon, Search, X } from 'lucide-react'

import AlertBell from '../components/AlertBell'
import { useBadgeCount } from '../components/useBadgeCount'
import { selectSession } from '../app/selectors'
import Avatar from '../components/Avatar'
import BrandMark from '../components/BrandMark'
import CommandPalette from '../components/CommandPalette'
import LegalFooter from '../components/LegalFooter'
import PushSettings from '../features/pwa/PushSettings'
import InstallApp from '../features/pwa/InstallApp'
import ThemeToggle from '../components/ThemeToggle'
import Toaster from '../components/Toaster'
import { selectCurrentUser } from '../app/selectors'
import { signOut } from '../features/auth/authSlice'
import ProfileModal from '../features/auth/ProfileModal'
import { ROLE_LABELS } from '../utils/permissions'

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

function NavItem({ item, onNavigate }) {
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      className={({ isActive }) =>
        `group relative flex items-center gap-3 rounded-xl px-3 py-2 text-[14px] font-medium transition ${
          isActive
            ? 'bg-white/10 text-cream-50 before:absolute before:top-2 before:bottom-2 before:-left-3 before:w-0.5 before:rounded-full before:bg-roast-400'
            : 'text-cream-300/80 hover:bg-white/5 hover:text-cream-50'
        }`
      }
    >
      <item.icon className="size-[18px] transition-transform duration-200 group-hover:scale-110" strokeWidth={1.75} />
      <span className="flex-1">{item.label}</span>
      {item.badge > 0 && (
        <span className="tabular flex h-5 min-w-5 items-center justify-center rounded-full bg-roast-400 px-1.5 text-[11px] font-semibold text-espresso-950">
          {item.badge}
          {item.badgeLabel && <span className="sr-only"> {item.badgeLabel}</span>}
        </span>
      )}
      {item.locked && (
        <span className="rounded-full px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-cream-300 uppercase ring-1 ring-white/15">
          Gold
        </span>
      )}
    </NavLink>
  )
}

function SidebarContent({ navigation, header, onNavigate, onOpenPalette, minimalChrome }) {
  const user = useSelector(selectCurrentUser)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [profileOpen, setProfileOpen] = useState(false)

  return (
    <div className="flex h-full flex-col rounded-3xl bg-espresso-900 px-3 py-5">
      <div className="px-3">
        <BrandMark inverted />
      </div>
      {header && <div className="mt-6">{typeof header === 'function' ? header({ onNavigate }) : header}</div>}

      {!minimalChrome && <button
        type="button"
        onClick={onOpenPalette}
        className="mx-1 mt-4 flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-sm text-cream-300 ring-1 ring-white/10 transition hover:bg-white/10 hover:text-cream-50"
      >
        <Search className="size-4" />
        <span className="flex-1 text-left">Search</span>
        <kbd className="kbd">{isMac ? '⌘' : 'Ctrl'}</kbd>
        <kbd className="kbd">K</kbd>
      </button>}

      <nav className="mt-5 flex-1 space-y-5 overflow-y-auto">
        {navigation.map((section) => (
          <div key={section.title ?? 'main'}>
            {section.title && (
              <p className="mb-1.5 px-3 text-[10px] font-medium tracking-[0.16em] text-espresso-400 uppercase">{section.title}</p>
            )}
            <div className="space-y-0.5">
              {section.items.map((item) => (
                <NavItem key={item.to} item={item} onNavigate={onNavigate} />
              ))}
            </div>
          </div>
        ))}
        {user && user.role !== 'staff' && <PushSettings />}
        <InstallApp className="w-full rounded-xl px-3 text-cream-300 hover:bg-white/5 hover:text-cream-50" />
      </nav>

      <div className="mt-4 px-1">
        <p className="mb-1.5 text-[10px] font-medium tracking-[0.16em] text-espresso-400 uppercase">Appearance</p>
        <ThemeToggle variant="sidebar" className="w-full" />
      </div>

      <div className="mt-3 rounded-2xl bg-white/5 p-2 ring-1 ring-white/10">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            className="group flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-xl p-1 text-left transition hover:bg-white/10"
            aria-label={`My account: ${user?.name}`}
            title="My account"
          >
            <Avatar name={user?.name} src={user?.avatar} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-cream-50">{user?.name}</span>
              <span className="block text-xs text-cream-300">{ROLE_LABELS[user?.role]}</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              dispatch(signOut())
              navigate('/login')
            }}
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-cream-300 transition hover:bg-white/10 hover:text-cream-50"
            aria-label="Log out"
            title="Log out"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
      {profileOpen && <ProfileModal onClose={() => setProfileOpen(false)} />}
    </div>
  )
}

// Recover one route without losing the sidebar or a pending checkout journal.
class PageBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <section className="card space-y-3 p-6" role="alert">
        <h1 className="display-title text-3xl">This page couldn’t open</h1>
        <p className="text-sm">Try reloading or use the menu to open another page. If you were saving a bill, check the bill history before starting over.</p>
        <button className="font-medium underline" onClick={() => window.location.reload()}>Reload page</button>
      </section>
    )
  }
}

export default function AppShell({ workspace, navigation, header, mobileTabs, commands, searchPeople, peopleLabel, minimalChrome = false }) {
  const drawer = useRef(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const location = useLocation()
  const session = useSelector(selectSession)
  const alerts = ({ manager: '/alerts', platform_admin: '/admin/alerts' })[session?.role]
  const count = useBadgeCount(alerts && '/alerts/count', session?.userId, 'brewloop-alerts-changed')
  const bell = <AlertBell to={alerts} count={count} />

  useEffect(() => {
    if (!drawerOpen) return
    const desktop = window.matchMedia('(min-width: 64rem)')
    const dialog = drawer.current
    const close = () => dialog.close()
    dialog.showModal()
    desktop.addEventListener('change', close)
    return () => desktop.removeEventListener('change', close)
  }, [drawerOpen])

  useEffect(() => {
    const onKey = (event) => {
      if (document.querySelector('dialog[open]') && !drawer.current?.open) return
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        drawer.current?.close()
        setPaletteOpen((open) => !open)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="min-h-screen overflow-x-clip lg:pl-[17.5rem]">
      <aside className="fixed inset-y-3 left-3 z-30 hidden w-64 lg:block">
        <SidebarContent navigation={navigation} header={header} minimalChrome={minimalChrome} onOpenPalette={() => setPaletteOpen(true)} />
      </aside>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-espresso-900/5 bg-cream-100/80 px-4 backdrop-blur-xl dark:border-white/10 dark:bg-[#121110]/80 lg:hidden">
        <BrandMark />
        <div className="flex items-center gap-2">
          {!minimalChrome && (
            <>
              {bell}
              <ThemeToggle compact className="max-[440px]:hidden" />
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="flex size-9 items-center justify-center rounded-full text-espresso-800 hover:bg-cream-200 dark:text-cream-200 dark:hover:bg-white/10"
                aria-label="Search"
              >
                <Command className="size-4" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex size-9 items-center justify-center rounded-full bg-white text-espresso-900 shadow-card dark:bg-[#1e1b18] dark:text-cream-50"
            aria-label="Open menu"
            aria-expanded={drawerOpen}
            aria-haspopup="dialog"
          >
            <MenuIcon className="size-4" />
          </button>
        </div>
      </div>

      {drawerOpen && (
        <dialog
          ref={drawer}
          onClose={() => setDrawerOpen(false)}
          className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 backdrop:bg-espresso-950/50 backdrop:backdrop-blur-sm"
          aria-label="Menu"
          onClick={(event) => { if (event.target === drawer.current) drawer.current.close() }}
        >
          <div className="absolute inset-y-2 left-2 w-72 max-w-[calc(100%-1rem)] animate-pop-in">
            <SidebarContent
              navigation={navigation}
              header={header}
              minimalChrome={minimalChrome}
              onNavigate={() => drawer.current.close()}
              onOpenPalette={() => {
                drawer.current.close()
                setPaletteOpen(true)
              }}
            />
            <button
              type="button"
              onClick={() => drawer.current.close()}
              className="absolute top-4 right-3 flex size-9 items-center justify-center rounded-full bg-white/10 text-cream-50"
              aria-label="Close menu"
            >
              <X className="size-5" />
            </button>
          </div>
        </dialog>
      )}

      {/* Desktop top header with prominent Theme Switcher */}
      {!minimalChrome && (
        <div className="hidden lg:flex items-center justify-end gap-3 px-8 pt-5 pb-0">
          {bell}
          <div className="flex items-center gap-2.5 rounded-2xl bg-cream-200/50 p-1.5 ring-1 ring-espresso-900/5 dark:bg-[#1a1815] dark:ring-white/10">
            <span className="pl-2 text-[11px] font-semibold tracking-wider text-espresso-500 uppercase dark:text-cream-300/70">Theme</span>
            <ThemeToggle />
          </div>
        </div>
      )}

      <main key={location.pathname} className={`mx-auto max-w-7xl animate-pop-in px-4 pt-4 pb-32 sm:px-6 lg:px-8 lg:pb-12 ${minimalChrome ? 'lg:pt-3' : 'lg:pt-6'}`}>
        {workspace.failed && (
          <div role="alert" className="card mb-4 flex flex-wrap items-center justify-between gap-3 p-5 text-sm">
            <p>{workspace.ready ? 'Updates unavailable. Your data may be out of date.' : 'Couldn’t load your data. Check your connection and try again.'}</p>
            <button className="rounded-full px-4 py-2 font-semibold underline" onClick={workspace.retry}>Retry</button>
          </div>
        )}
        {workspace.ready ? <PageBoundary><Outlet /></PageBoundary> : !workspace.failed && <p role="status" className="p-6 text-center">Loading…</p>}
        <LegalFooter className="mt-10" />
      </main>

      {mobileTabs && (
        <nav
          aria-label="Quick navigation"
          className="fixed inset-x-3 bottom-3 z-20 flex items-center justify-around rounded-full bg-white/90 px-2 py-1.5 shadow-pop ring-1 ring-espresso-900/5 backdrop-blur-xl dark:bg-[#1a1815]/95 dark:ring-white/10 lg:hidden"
        >
          {mobileTabs.map((tab) =>
            tab.action === 'palette' ? (
              <button
                key="palette"
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="flex flex-col items-center gap-0.5 rounded-full px-3 py-1.5 text-[11px] font-medium text-espresso-500 dark:text-cream-300"
              >
                <tab.icon className="size-5" strokeWidth={1.75} />
                {tab.label}
              </button>
            ) : tab.primary ? (
              <NavLink
                key={tab.to}
                to={tab.to}
                aria-label={tab.label}
                className="flex size-12 items-center justify-center rounded-full bg-espresso-900 text-cream-50 shadow-soft transition active:scale-95 dark:bg-roast-600"
              >
                <tab.icon className="size-5" strokeWidth={2} />
              </NavLink>
            ) : (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.end}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-0.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition ${
                    isActive ? 'text-espresso-900 dark:text-cream-50' : 'text-espresso-500 dark:text-cream-300'
                  }`
                }
              >
                <tab.icon className="size-5" strokeWidth={1.75} />
                {tab.label}
              </NavLink>
            ),
          )}
        </nav>
      )}

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        commands={commands}
        searchPeople={searchPeople}
        peopleLabel={peopleLabel}
      />
      <Toaster />
    </div>
  )
}
