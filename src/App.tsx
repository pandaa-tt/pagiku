import { BottomNav } from './components/BottomNav';
import { Header } from './components/Header';
import { ProfileView } from './components/ProfileView';
import { RoutineFormView } from './components/RoutineFormView';
import { RoutinesView } from './components/RoutinesView';
import { TemplatesView } from './components/TemplatesView';
import { ToastBanner } from './components/ToastBanner';
import { TrendsView } from './components/TrendsView';
import { WelcomeScreen } from './components/WelcomeScreen';
import { ActiveSessionView } from './components/ActiveSessionView';
import { PagikuProvider, usePagiku } from './context/PagikuContext';

function PagikuShell() {
  const { onboarded, activeTab, overlay } = usePagiku();

  if (!onboarded) {
    return (
      <>
        <WelcomeScreen />
        <ToastBanner />
      </>
    );
  }

  if (overlay.type === 'active-session') {
    return (
      <>
        <ActiveSessionView routineId={overlay.routineId} />
        <ToastBanner />
      </>
    );
  }

  if (overlay.type === 'add-routine') {
    return (
      <>
        <RoutineFormView />
        <ToastBanner />
      </>
    );
  }

  if (overlay.type === 'edit-routine') {
    return (
      <>
        <RoutineFormView routineId={overlay.routineId} />
        <ToastBanner />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-[#D5E6FF] via-[#EAF3FF] to-[#F5F9FF] dark:from-[#0b1322] dark:via-[#111c30] dark:to-[#162238] text-on-surface dark:text-slate-100 transition-colors">
      <Header />
      <main className="flex-1 w-full">
        {activeTab === 'rutinitas' && <RoutinesView />}
        {activeTab === 'template' && <TemplatesView />}
        {activeTab === 'tren' && <TrendsView />}
        {activeTab === 'profil' && <ProfileView />}
      </main>
      <BottomNav />
      <ToastBanner />
    </div>
  );
}

export default function App() {
  return (
    <PagikuProvider>
      <PagikuShell />
    </PagikuProvider>
  );
}
