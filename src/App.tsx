import { useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { cx } from './lib/cx';
import { useStore } from './state/store';
import { HomeTab } from './tabs/HomeTab';
import { LearnTab } from './tabs/LearnTab';
import { PracticeTab } from './tabs/PracticeTab';

export default function App() {
  const { tab } = useStore();
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    mainRef.current?.scrollTo(0, 0);
  }, [tab]);

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] text-ivory">
      <Header />
      <main
        ref={mainRef}
        id={`panel-${tab}`}
        className={cx(
          'mx-auto flex w-full max-w-5xl min-h-0 flex-1 flex-col',
          tab === 'practice' ? 'overflow-hidden' : 'overflow-y-auto',
        )}
      >
        {/* A Notes page mounts here when TABS gains `{ id: 'notes', label: 'Notes' }`. */}
        <div key={tab} className={cx('animate-rise', tab === 'practice' && 'flex min-h-0 flex-1 flex-col')}>
          {tab === 'home' ? <HomeTab /> : null}
          {tab === 'learn' ? <LearnTab /> : null}
          {tab === 'practice' ? <PracticeTab /> : null}
        </div>
      </main>
    </div>
  );
}
