import { cn } from '@/lib/utils';
import { X } from 'lucide-react';
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ChangeEvent,
  type InputHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';

const NON_CLEARABLE_TYPES = new Set([
  'button',
  'checkbox',
  'color',
  'file',
  'hidden',
  'image',
  'radio',
  'range',
  'reset',
  'submit',
]);

type InputProps = InputHTMLAttributes<HTMLInputElement> & { clearable?: boolean };

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    className,
    clearable = true,
    disabled = false,
    readOnly = false,
    type = 'text',
    dir,
    inputMode,
    value,
    defaultValue,
    onChange,
    ...props
  },
  forwardedRef
) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [hasValue, setHasValue] = useState(() => String(value ?? defaultValue ?? '').length > 0);

  useImperativeHandle(forwardedRef, () => inputRef.current as HTMLInputElement);

  useEffect(() => {
    if (value !== undefined) setHasValue(String(value).length > 0);
  }, [value]);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setHasValue(event.currentTarget.value.length > 0);
    onChange?.(event);
  };

  const clearValue = () => {
    const input = inputRef.current;
    if (!input || disabled || readOnly) return;

    const nativeValueSetter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value'
    )?.set;
    if (nativeValueSetter) nativeValueSetter.call(input, '');
    else input.value = '';

    input.dispatchEvent(new Event('input', { bubbles: true }));
    setHasValue(false);
    input.focus();
  };

  const showClear =
    clearable && hasValue && !disabled && !readOnly && !NON_CLEARABLE_TYPES.has(type);
  const hasNumericContent =
    dir === 'ltr' || inputMode === 'numeric' || inputMode === 'decimal' || inputMode === 'tel';
  // Reserve the same physical left gutter in every direction so the clear
  // button never overlaps text or digits. Content itself is always right-aligned.
  const inputSpacing = 'pl-10 pr-3.5 text-right';
  const clearPosition = 'left-2';

  return (
    <div className="relative w-full min-w-0">
      <input
        ref={inputRef}
        type={type}
        dir={dir}
        inputMode={inputMode}
        value={value}
        defaultValue={defaultValue}
        disabled={disabled}
        readOnly={readOnly}
        onChange={handleChange}
        className={cn(
          'ui-input file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 disabled:bg-input/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 border-input h-8 w-full min-w-0 rounded-lg border bg-transparent py-1 text-base transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:ring-3 md:text-sm',
          inputSpacing,
          hasNumericContent && 'fa-numerals',
          className,
          'text-right'
        )}
        {...props}
      />
      {showClear ? (
        <button
          type="button"
          onClick={clearValue}
          aria-label="پاک کردن مقدار ورودی"
          title="پاک کردن"
          className={`absolute ${clearPosition} focus-visible:ring-ring/50 top-1/2 z-10 inline-flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:ring-2 focus-visible:outline-none`}
        >
          <X size={14} strokeWidth={2.2} />
        </button>
      ) : null}
    </div>
  );
});

interface ClearableTextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  clearable?: boolean;
}

export function Textarea({
  className,
  clearable = true,
  disabled = false,
  readOnly = false,
  value,
  defaultValue,
  onChange,
  ...props
}: ClearableTextareaProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [hasValue, setHasValue] = useState(() => String(value ?? defaultValue ?? '').length > 0);

  useEffect(() => {
    if (value !== undefined) setHasValue(String(value).length > 0);
  }, [value]);

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setHasValue(event.currentTarget.value.length > 0);
    onChange?.(event);
  };

  const clearValue = () => {
    const textarea = textareaRef.current;
    if (!textarea || disabled || readOnly) return;

    const nativeValueSetter = Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      'value'
    )?.set;
    if (nativeValueSetter) nativeValueSetter.call(textarea, '');
    else textarea.value = '';

    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    setHasValue(false);
    textarea.focus();
  };

  return (
    <div className="relative w-full min-w-0">
      <textarea
        ref={textareaRef}
        value={value}
        defaultValue={defaultValue}
        disabled={disabled}
        readOnly={readOnly}
        onChange={handleChange}
        className={cn(
          'ui-input ui-textarea border-input bg-background text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/40 disabled:bg-muted disabled:text-muted-foreground min-h-24 w-full min-w-0 resize-y rounded-lg border py-2.5 text-right text-sm leading-7 transition-colors outline-none placeholder:text-xs focus-visible:ring-3 disabled:cursor-not-allowed',
          className,
          'text-right'
        )}
        {...props}
      />
      {clearable && hasValue && !disabled && !readOnly ? (
        <button
          type="button"
          onClick={clearValue}
          aria-label="پاک کردن مقدار ورودی"
          title="پاک کردن"
          className="focus-visible:ring-ring/50 absolute bottom-2 left-2 z-10 inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:ring-2 focus-visible:outline-none"
        >
          <X size={14} strokeWidth={2.2} />
        </button>
      ) : null}
    </div>
  );
}
