import { Check, Pipette } from 'lucide-react';

const COLOR_OPTIONS = [
  { name: 'آبی اصلی', value: '#779ED7' },
  { name: 'آبی تیره', value: '#2563EB' },
  { name: 'فیروزه‌ای', value: '#0F766E' },
  { name: 'سبز', value: '#39836B' },
  { name: 'بنفش', value: '#7C3AED' },
  { name: 'نارنجی', value: '#C56A2D' },
  { name: 'ذغالی', value: '#475569' },
];

interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;
}

export function ColorPicker({ value, onChange }: ColorPickerProps) {
  return (
    <div className="min-w-0 space-y-3">
      <div className="flex items-center gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
          <Pipette size={15} />
        </span>
        <div className="min-w-0">
          <h3 className="text-xs font-extrabold text-slate-800">رنگ قالب خروجی</h3>
          <p className="mt-0.5 text-[10px] leading-5 text-slate-500">
            یک رنگ هماهنگ با هویت سند انتخاب کن.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2 sm:grid-cols-7 lg:grid-cols-4 2xl:grid-cols-7">
        {COLOR_OPTIONS.map((color) => {
          const selected = value.toUpperCase() === color.value;
          return (
            <button
              key={color.value}
              type="button"
              onClick={() => onChange(color.value)}
              className={`group flex min-w-0 flex-col items-center gap-1.5 rounded-xl border px-1.5 py-2 text-center transition-all outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-1 ${selected ? 'border-slate-300 bg-white shadow-sm' : 'border-transparent bg-white/55 hover:border-slate-200 hover:bg-white'}`}
              aria-label={`انتخاب رنگ ${color.name}`}
              aria-pressed={selected}
              title={color.name}
            >
              <span
                className={`relative flex size-7 items-center justify-center rounded-full border border-black/10 shadow-sm transition-transform group-hover:scale-105 ${selected ? 'ring-2 ring-slate-800 ring-offset-2' : ''}`}
                style={{ backgroundColor: color.value }}
              >
                {selected ? (
                  <Check size={14} strokeWidth={3} className="text-white drop-shadow" />
                ) : null}
              </span>
              <span
                className={`w-full truncate text-[9px] font-semibold ${selected ? 'text-slate-900' : 'text-slate-500'}`}
              >
                {color.name}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.025)]">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="size-7 shrink-0 rounded-lg border border-black/10 shadow-inner"
            style={{ backgroundColor: value }}
          />
          <div className="min-w-0">
            <p className="text-[10px] font-bold text-slate-700">رنگ انتخاب‌شده</p>
            <p
              className="mt-0.5 truncate font-mono text-[10px] font-semibold tracking-wide text-slate-400"
              dir="ltr"
            >
              {value.toUpperCase()}
            </p>
          </div>
        </div>
        <label className="relative inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 overflow-hidden rounded-lg border border-slate-200 bg-slate-50 px-3 text-[10px] font-bold text-slate-600 transition hover:border-slate-300 hover:bg-slate-100">
          <Pipette size={13} />
          رنگ دلخواه
          <input
            type="color"
            value={value}
            onChange={(event) => onChange(event.target.value.toUpperCase())}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
            aria-label="انتخاب رنگ دلخواه"
            tabIndex={0}
          />
        </label>
      </div>
    </div>
  );
}
