import { z } from 'zod';

/**
 * Whole-number form field for `<input type="number">`.
 *
 * zod v4's `z.coerce.number()` has an `unknown` *input* type, which breaks
 * react-hook-form's type inference. This helper keeps the in/out type as
 * `number`: the input's onChange converts with `valueAsNumber` (empty ->
 * NaN, which fails validation with a friendly message).
 */
export function numberField(opts: { min: number; max: number; label: string }) {
  return z
    .custom<number>((v) => typeof v === 'number' && !Number.isNaN(v), `${opts.label}: enter a number.`)
    .refine((v) => Number.isInteger(v), `${opts.label}: must be a whole number.`)
    .refine((v) => v >= opts.min, `${opts.label}: minimum ${opts.min}.`)
    .refine((v) => v <= opts.max, `${opts.label}: maximum ${opts.max}.`);
}

/** onChange adapter for number inputs bound to a numberField. */
export function numberInputOnChange(
  onChange: (v: number) => void,
): (e: React.ChangeEvent<HTMLInputElement>) => void {
  return (e) => {
    onChange(e.target.value === '' ? NaN : e.target.valueAsNumber);
  };
}
