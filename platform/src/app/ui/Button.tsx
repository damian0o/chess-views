import { Button as AriaButton, type ButtonProps } from 'react-aria-components';

type Tone = 'primary' | 'secondary' | 'quiet' | 'danger' | 'good';
const TONE: Record<Tone, string> = {
  primary: 'bg-accent text-accent-ink shadow-card hover:brightness-110',
  secondary: 'bg-accent-2 text-accent-2-ink shadow-card hover:brightness-110',
  quiet: 'bg-card text-ink ring-2 ring-ink/15 hover:ring-ink/30',
  danger: 'bg-bad text-bad-ink shadow-card hover:brightness-110',
  good: 'bg-good text-good-ink shadow-card hover:brightness-110',
};

/** Side padding is a choice of its own: a px-* in className loses to the default one. 'icon' is for a lone icon or avatar. */
const PAD = { normal: 'px-5', snug: 'px-3', icon: 'min-w-12 px-1' } as const;

/** A big, friendly, accessible button. */
export function Button({ tone = 'primary', pad = 'normal', className = '', ...props }: ButtonProps & { tone?: Tone; pad?: keyof typeof PAD; className?: string }) {
  return (
    <AriaButton {...props}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-control py-2 text-base font-bold transition active:scale-95 disabled:cursor-default disabled:opacity-50 data-[pressed]:scale-95 ${PAD[pad]} ${TONE[tone]} ${className}`} />
  );
}
