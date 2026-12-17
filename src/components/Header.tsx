import { asset } from '../lib/ui';
import { useStore } from '../state/store';
import { QuickSwitch } from './QuickSwitch';

export function Header() {
  const { tab } = useStore();

  return (
    <header className="z-40 shrink-0 border-b border-white/10 bg-ink pt-[env(safe-area-inset-top)]">
      <div className="mx-auto w-full max-w-5xl">
        <div className="flex items-start justify-between gap-3 px-4 pb-2 pt-2.5">
          <div className="min-w-0">
            <img
              data-testid="logo"
              src={asset('nlc-logo.png')}
              alt="New Life Church"
              draggable={false}
              className="h-10 w-auto max-w-[230px] object-contain object-left brightness-0 invert"
            />
            <div className="mt-1 text-[15px] font-medium tracking-[-0.02em] text-ivory">Number System</div>
          </div>
          {tab !== 'home' ? (
            <div className="pt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-dim">
              {tab === 'learn' ? 'Learn' : 'Practice'}
            </div>
          ) : null}
        </div>
        {tab !== 'home' ? <QuickSwitch /> : null}
      </div>
    </header>
  );
}
