'use client';

import { useEffect, useRef, useState } from 'react';
import { Input } from '@/features/preinvoice/components/ui/input';
import { AmountInWords } from '../../components/amount-in-words';
import { formatGroupedInputValue, parseLocalizedNumber } from '../../utils/calculations';

interface GroupedNumberInputProps {
  value: number;
  onChange: (value: number) => void;
  label: string;
  placeholder?: string;
  amountCurrency?: 'ریال' | 'تومان';
  amountInWordsCurrency?: 'ریال' | 'تومان';
}

function relevantCharacters(value: string): number {
  return (value.match(/[0-9۰-۹٠-٩.]/g) ?? []).length;
}

function cursorForCharacterCount(value: string, count: number): number {
  if (count === 0) return 0;
  let found = 0;
  for (let index = 0; index < value.length; index += 1) {
    if (/[0-9۰-۹٠-٩.]/.test(value[index] ?? '')) found += 1;
    if (found >= count) return index + 1;
  }
  return value.length;
}

export function GroupedNumberInput({
  value,
  onChange,
  label,
  placeholder = '۰',
  amountCurrency,
  amountInWordsCurrency,
}: GroupedNumberInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const [displayValue, setDisplayValue] = useState(() => formatGroupedInputValue(value));

  useEffect(() => {
    if (!focused) setDisplayValue(formatGroupedInputValue(value));
  }, [focused, value]);

  const handleChange = (rawValue: string, cursor: number | null) => {
    const characterCount = relevantCharacters(rawValue.slice(0, cursor ?? rawValue.length));
    const formatted = formatGroupedInputValue(rawValue);
    setDisplayValue(formatted);
    onChange(parseLocalizedNumber(rawValue));

    requestAnimationFrame(() => {
      const input = inputRef.current;
      if (!input || document.activeElement !== input) return;
      const nextCursor = cursorForCharacterCount(formatted, characterCount);
      input.setSelectionRange(nextCursor, nextCursor);
    });
  };

  return (
    <>
      <Input
        ref={inputRef}
        value={displayValue}
        onChange={(event) => handleChange(event.target.value, event.target.selectionStart)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        inputMode="decimal"
        dir="ltr"
        aria-label={label}
        placeholder={placeholder}
      />
      {amountCurrency ? (
        <AmountInWords
          amount={
            amountCurrency === 'ریال' && amountInWordsCurrency === 'تومان' ? value / 10 : value
          }
          currency={amountInWordsCurrency ?? amountCurrency}
        />
      ) : null}
    </>
  );
}
