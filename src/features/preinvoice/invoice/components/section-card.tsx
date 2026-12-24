import { cn } from '@/lib/utils';
import type { PropsWithChildren, ReactNode } from 'react';

interface SectionCardProps extends PropsWithChildren {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
  contentClassName?: string;
  overflowVisible?: boolean;
  step?: string;
}

export function SectionCard({
  title,
  description,
  icon,
  action,
  className,
  contentClassName,
  overflowVisible = false,
  step,
  children,
}: SectionCardProps) {
  return (
    <section
      className={cn(
        overflowVisible
          ? 'ui-section-card relative z-30 overflow-visible'
          : 'ui-section-card overflow-hidden',
        className
      )}
    >
      <header className="ui-section-card__header flex flex-wrap items-center justify-between gap-3 rounded-t-xl px-4 py-4 sm:px-5 sm:py-[18px]">
        <div className="flex min-w-0 items-center gap-2.5">
          {step ? <span className="section-step">{step}</span> : null}
          {icon ? (
            <span className="border-border bg-muted text-foreground flex size-10 shrink-0 items-center justify-center rounded-lg border">
              {icon}
            </span>
          ) : null}
          <div className="min-w-0">
            <h2 className="text-sm font-bold tracking-tight text-slate-900">{title}</h2>
            {description ? (
              <p className="mt-1 text-xs leading-6 text-slate-500">{description}</p>
            ) : null}
          </div>
        </div>
        {action}
      </header>
      <div className={cn('p-4 sm:p-5 lg:p-5', contentClassName)}>{children}</div>
    </section>
  );
}
