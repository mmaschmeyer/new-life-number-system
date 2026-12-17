import { useEffect, useRef, useState } from 'react';
import { asset } from '../lib/ui';
import { cx } from '../lib/cx';
import { useStore } from '../state/store';
import { TABS, type TabId } from '../types';
import { QuickSwitch } from './QuickSwitch';
import { CloseIcon, HomeTabIcon, LearnTabIcon, MenuIcon, PracticeTabIcon } from './icons';

function PageIcon({ id, active }: { id: TabId; active: boolean }) {
  const className = active ? 'text-[#24180a]' : 'text-amber';
  if (id === 'home') return <span className={className}><HomeTabIcon /></span>;
  if (id === 'learn') return <span className={className}><LearnTabIcon /></span>;
  return <span className={className}><PracticeTabIcon /></span>;
}

export function Header() {
  const { tab, setTab } = useStore();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  return (
    <header ref={rootRef} className="relative z-40 shrink-0 border-b border-white/10 bg-ink pt-[env(safe-area-inset-top)]">
      <div className="mx-auto w-full max-w-5xl">
        <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-4 md:px-8">
          <div className="min-w-0 flex-1">
            <img
              data-testid="logo"
              src={asset('nlc-logo.png')}
              alt="New Life Church"
              draggable={false}
              className="h-10 w-auto max-w-full object-contain object-left brightness-0 invert"
            />
            <div className="mt-1 text-[15px] font-medium tracking-[-0.02em] text-ivory">Number System</div>
          </div>
          <button
            type="button"
            data-testid="nav-menu"
            aria-expanded={open}
            aria-controls="nav-panel"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((current) => !current)}
            className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/10 bg-panel text-ivory"
          >
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
        {tab !== 'home' ? <QuickSwitch suspended={open} onOpen={() => setOpen(false)} /> : null}
      </div>
      {open ? (
        <div id="nav-panel" className="absolute inset-x-0 top-full z-50 px-5 pt-2 md:px-8">
          <nav
            data-testid="nav-panel"
            aria-label="Sections"
            className="animate-menu ml-auto w-full max-w-xs overflow-hidden rounded-[22px] border border-white/10 bg-[#14120f] p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.45)]"
          >
            {TABS.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  id={`tab-${item.id}`}
                  data-testid={`tab-${item.id}`}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => {
                    setTab(item.id);
                    setOpen(false);
                  }}
                  className={cx(
                    'flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 text-left',
                    active ? 'bg-amber text-[#24180a]' : 'text-ivory active:bg-white/5',
                  )}
                >
                  <PageIcon id={item.id} active={active} />
                  <span className="text-[15px] font-medium">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
