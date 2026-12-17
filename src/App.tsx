import { useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { TabBar } from './components/TabBar';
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
    <div className="flex h-dvh flex-col overflow-hidden text-ivory">
      <Header />
      <main
        ref={mainRef}
        id={`panel-${tab}`}
        role="tabpanel"
        aria-labelledby={`tab-${tab}`}
        className={cx(
          'mx-auto flex w-full max-w-5xl min-h-0 flex-1 flex-col',
          tab === 'practice' ? 'overflow-hidden' : 'overflow-y-auto',
        )}
      >
        <div key={tab} className={cx('animate-rise', tab === 'practice' && 'flex min-h-0 flex-1 flex-col')}>
          {tab === 'home' ? <HomeTab /> : null}
          {tab === 'learn' ? <LearnTab /> : null}
          {tab === 'practice' ? <PracticeTab /> : null}
        </div>
      </main>
      <TabBar />
    </div>
  );
}
