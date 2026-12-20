import { useState } from 'react';

const tokens = 69_061_500;
const budget = 200;
const defaults = { gpus: '16', rate: '9.50', speed: '2000' };
const inputs = [
  ['gpus', 'B300 GPUs', 1],
  ['rate', 'USD per GPU-hour', 0.01],
  ['speed', 'Total tokens per second', 1],
] as const;
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const integer = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

export default function GpuCostCalculator() {
  const [values, setValues] = useState(defaults);
  const gpus = Number(values.gpus);
  const rate = Number(values.rate);
  const speed = Number(values.speed);
  const hours = tokens / speed / 3600;
  const cost = hours * gpus * rate;
  const target = (tokens * gpus * rate) / (budget * 3600);
  const scale = Math.max(budget, cost);
  const valid =
    Number.isSafeInteger(gpus) &&
    gpus > 0 &&
    rate >= 0.01 &&
    speed >= 1 &&
    Number.isFinite(cost) &&
    Number.isFinite(target) &&
    Number.isFinite(speed);

  return (
    <div className="space-y-4 text-sm leading-relaxed tabular-nums">
      <p>
        What if I rented GPUs to generate my 69,061,500 output tokens? Try changing the combined
        speed across all GPUs and concurrent requests.
      </p>
      <div className="grid gap-3 sm:grid-cols-3">
        {inputs.map(([name, label, min]) => (
          <label
            key={name}
            className="flex items-center justify-between gap-1 font-medium sm:block"
          >
            {label}
            <input
              className="glass-input w-28 rounded-md px-3 py-2 text-base sm:mt-1 sm:w-full"
              type="number"
              min={min}
              step={name === 'gpus' ? 1 : 'any'}
              required
              value={values[name]}
              onChange={(event) => setValues({ ...values, [name]: event.target.value })}
            />
          </label>
        ))}
      </div>
      <div aria-live="polite" aria-atomic="true">
        {valid ? (
          <>
            <div className="rounded-lg bg-[#201e19] p-4 text-[#fff0ce]">
              Estimated decoding cost
              <strong className="block text-3xl text-[#ffcb00]">{usd.format(cost)}</strong>
              {hours.toFixed(2)} equivalent hours on {integer.format(gpus)}{' '}
              {gpus === 1 ? 'GPU' : 'GPUs'}
              <div
                className="mt-1 mb-3 h-3 bg-[#ffcb00]"
                style={{ width: `${100 * (cost / scale)}%` }}
              />
              ${budget} monthly budget
              <div
                className="mt-1 h-3 bg-[#fff0ce]"
                style={{ width: `${(100 * budget) / scale}%` }}
              />
            </div>
            <p className="mt-3">
              To stay within ${budget}, I’d need about{' '}
              <strong>{integer.format(target)} tokens per second</strong> in total, or{' '}
              {integer.format(target / gpus)} per GPU.
            </p>
          </>
        ) : (
          <p role="alert">
            Enter a whole GPU count, at least $0.01 per GPU-hour and at least one token per second.
          </p>
        )}
      </div>
      <button
        type="button"
        className="cursor-pointer font-medium underline underline-offset-4"
        onClick={() => setValues(defaults)}
      >
        Reset assumptions
      </button>
      <p className="text-muted-foreground">
        This hypothetical estimate assumes fully shared GPUs and excludes prompt processing and idle
        time. Anthropic’s actual costs are unknown.
      </p>
    </div>
  );
}
