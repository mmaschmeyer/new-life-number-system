import { cx } from '../lib/cx';
import { useStore } from '../state/store';
import { TABS, type TabId } from '../types';
import { HomeTabIcon, LearnTabIcon, PracticeTabIcon } from './icons';

function TabIcon({ id }: { id: TabId }) {
  if (id === 'home') return <HomeTabIcon />;
  if (id === 'learn') return <LearnTabIcon />;
  return <PracticeTabIcon />;
}

export function TabBar() {
  const { tab, setTab } = useStore();

  return (
    <nav className="z-30 shrink-0 border-t border-white/10 bg-ink pb-[env(safe-area-inset-bottom)] md:border-transparent md:bg-transparent md:px-4 md:pb-3">
      <div
        role="tablist"
        aria-label="Sections"
        className="mx-auto flex h-[58px] max-w-md md:rounded-full md:border md:border-white/10 md:bg-[#141210] md:shadow-[0_12px_40px_rgba(0,0,0,0.45)]"
      >
        {TABS.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`tab-${item.id}`}
              aria-selected={active}
              aria-controls={`panel-${item.id}`}
              data-testid={`tab-${item.id}`}
              onClick={() => setTab(item.id)}
              className={cx(
                'flex flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold tracking-[0.08em]',
                active ? 'text-amber' : 'text-dim',
              )}
            >
              <span className={cx('flex h-8 w-14 items-center justify-center rounded-full', active && 'bg-amber/15')}>
                <TabIcon id={item.id} />
              </span>
              {item.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
