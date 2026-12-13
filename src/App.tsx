import { useEffect, useState } from 'react'
import { useStore } from './lib/store'
import { Aurora } from './components/Aurora'
import { CommandPalette } from './components/CommandPalette'
import { Shortcuts } from './components/Shortcuts'
import { Toasts } from './components/Toasts'
import { UpdateBanner } from './components/UpdateBanner'
import { AppearanceView } from './views/AppearanceView'
import { ArmorView } from './views/ArmorView'
import { AutomationsView } from './views/AutomationsView'
import { ProjectsView } from './views/ProjectsView'
import { LoginView } from './views/LoginView'
import { NewBuildView } from './views/NewBuildView'
import { RegistryView } from './views/RegistryView'
import { SettingsView } from './views/SettingsView'
import { Rail, ThreadList } from './views/Sidebar'
import { ThreadDetailView } from './views/ThreadDetailView'

export function App() {
  const ready = useStore((state) => state.ready)
  const auth = useStore((state) => state.auth)
  const view = useStore((state) => state.view)
  const settings = useStore((state) => state.settings)
  const boot = useStore((state) => state.boot)
  const setPalette = useStore((state) => state.setPalette)
  const setView = useStore((state) => state.setView)
  const refreshThreads = useStore((state) => state.refreshThreads)
  const [shortcuts, setShortcuts] = useState(false)

  useEffect(() => {
    void boot()
  }, [boot])

  useEffect(() => {
    document.documentElement.dataset.density = settings.density
  }, [settings.density])

  useEffect(() => {
    if (!auth?.authenticated) return undefined
    const timer = setInterval(() => void refreshThreads(true), 30_000)
    return () => clearInterval(timer)
  }, [auth?.authenticated, refreshThreads])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && ['INPUT', 'TEXTAREA'].includes(event.target.tagName)
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPalette(true)
      }
      if (event.key === 'Escape') {
        setPalette(false)
        setShortcuts(false)
      }
      if (event.key === '?' && !typing) {
        event.preventDefault()
        setShortcuts((current) => !current)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setPalette])

  useEffect(() => {
    const open = () => setShortcuts(true)
    window.addEventListener('capy:shortcuts', open)
    return () => window.removeEventListener('capy:shortcuts', open)
  }, [])

  useEffect(() => {
    const openThread = useStore.getState().openThread
    const dispose = window.capy?.app.onOpenThread((threadId) => void openThread(threadId))
    return () => dispose?.()
  }, [])

  useEffect(() => {
    const dispose = window.capy?.app.onCommand((command) => {
      if (command === 'new-build') setView('new')
      else if (command === 'command-palette') setPalette(true)
      else if (command.startsWith('view:')) setView(command.slice(5) as never)
    })
    return () => dispose?.()
  }, [setPalette, setView])

  if (!ready) {
    return (
      <>
        <Aurora />
        <div className="splash">
          <span className="brand-mark">⌘</span>
          <p className="muted">Starting Capy Build…</p>
        </div>
      </>
    )
  }

  if (!auth?.authenticated) {
    return (
      <>
        <Aurora />
        <LoginView />
        <Toasts />
      </>
    )
  }

  return (
    <>
      <Aurora />
      <div className="app">
        <Rail />
        {view === 'threads' ? <ThreadList /> : null}
        <main className="main">
          {view === 'threads' ? <ThreadDetailView /> : null}
          {view === 'new' ? <NewBuildView /> : null}
          {view === 'projects' ? <ProjectsView /> : null}
          {view === 'automations' ? <AutomationsView /> : null}
          {view === 'registry' ? <RegistryView /> : null}
          {view === 'armor' ? <ArmorView /> : null}
          {view === 'appearance' ? <AppearanceView /> : null}
          {view === 'settings' ? <SettingsView /> : null}
        </main>
      </div>
      <CommandPalette />
      <Shortcuts open={shortcuts} onClose={() => setShortcuts(false)} />
      <UpdateBanner />
      <Toasts />
    </>
  )
}
