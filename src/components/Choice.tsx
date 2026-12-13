// Una pregunta con varias respuestas en un control segmentado (formato del partido, quién saca…).
export default function Choice<T extends string>(props: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-[13px] font-medium text-soft">{props.label}</p>
      <div className="flex rounded-xl bg-sunken p-1">
        {props.options.map((o) => (
          <button
            key={o.value}
            onClick={() => props.onChange(o.value)}
            className={`min-h-10 min-w-0 flex-1 truncate rounded-lg px-2 text-sm font-medium transition-colors ${
              props.value === o.value ? 'bg-card text-ink shadow-card' : 'text-soft'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
