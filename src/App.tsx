import { BottomNav } from './components/BottomNav';
import { Header } from './components/Header';
import { OfflineIndicator } from './components/OfflineIndicator';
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
  const { onboarded, welcomePreview, activeTab, overlay } = usePagiku();

  if (!onboarded || welcomePreview) {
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
        <div className="animate-view-pop">
          <ActiveSessionView routineId={overlay.routineId} />
        </div>
        <ToastBanner />
      </>
    );
  }

  if (overlay.type === 'add-routine') {
    return (
      <>
        <div className="animate-view-pop">
          <RoutineFormView />
        </div>
        <ToastBanner />
      </>
    );
  }

  if (overlay.type === 'edit-routine') {
    return (
      <>
        <div className="animate-view-pop">
          <RoutineFormView routineId={overlay.routineId} />
        </div>
        <ToastBanner />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-[#D5E6FF] via-[#EAF3FF] to-[#F5F9FF] dark:from-[#0b1322] dark:via-[#111c30] dark:to-[#162238] text-on-surface dark:text-slate-100 transition-colors">
      <Header />
      <main key={activeTab} className="flex-1 w-full animate-view-pop">
        {activeTab === 'rutinitas' && <RoutinesView />}
        {activeTab === 'template' && <TemplatesView />}
        {activeTab === 'tren' && <TrendsView />}
        {activeTab === 'profil' && <ProfileView />}
      </main>
      <BottomNav />
      <OfflineIndicator />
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
