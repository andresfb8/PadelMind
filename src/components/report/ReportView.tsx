import type { Ref } from 'react';
import type { Report } from '../../domain/analytics/report';
import MomentumChart, { MarkShape } from './MomentumChart';
import {
  ClosingSection,
  EmotionsSection,
  PressureSection,
  ResilienceSection,
  Section,
  TechnicalSection,
  type NameOf,
} from './ReportSections';

type Props = {
  report: Report;
  title: string;
  subtitle: string;
  name: NameOf;
  ref?: Ref<HTMLDivElement>;
};

// El informe completo. `ref` apunta al elemento que se convierte en imagen al compartir.
export default function ReportView({ report, title, subtitle, name, ref }: Props) {
  return (
    <div ref={ref} className="bg-white p-4 text-ink">
      <div className="flex items-baseline justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold">{title}</p>
          <p className="text-xs text-muted">{subtitle}</p>
        </div>
        <p className="shrink-0 rounded-lg bg-board px-2.5 py-1 text-lg font-semibold text-ball tabular-nums">{report.setsText}</p>
      </div>

      {report.played.length === 0 ? (
        <p className="mt-8 text-center text-muted">Todavía no hay puntos registrados.</p>
      ) : (
        <>
          <Section title="1 · Momentum" help={<MomentumHelp />}>
            <MomentumChart momentum={report.momentum} />
          </Section>
          <Section title="2 · Resumen técnico">
            <TechnicalSection rows={report.technical} withoutDetail={report.withoutDetail} name={name} />
          </Section>
          <Section title="3 · Bajo presión">
            <PressureSection pressure={report.pressure} />
          </Section>
          <Section title="4 · Síndrome de cierre">
            <ClosingSection closing={report.closing} />
          </Section>
          <Section title="5 · Resiliencia">
            <ResilienceSection rows={report.resilience} name={name} />
          </Section>
          <Section title="6 · Efecto de las emociones">
            <EmotionsSection
              effects={report.emotions}
              summary={report.emotionSummary}
              pointsWon={report.pointsWon}
              name={name}
            />
          </Section>
        </>
      )}
    </div>
  );
}

function HelpMark({ kind }: { kind: Parameters<typeof MarkShape>[0]['kind'] }) {
  return (
    <svg width={16} height={16} viewBox="-8 -8 16 16" aria-hidden="true" className="inline-block shrink-0 align-[-3px]">
      <MarkShape kind={kind} cx={0} cy={0} />
    </svg>
  );
}

// Ayuda del gráfico de momentum: qué mide la línea y qué significa cada marca.
function MomentumHelp() {
  return (
    <>
      <p>
        La línea es la <b className="font-semibold">diferencia de puntos ganados</b> desde el inicio del partido: sube
        un paso cuando gana el punto tu pareja y baja un paso cuando lo gana el rival.
      </p>
      <ul className="list-disc space-y-1 pl-4">
        <li>
          <b className="font-semibold">La pendiente</b> dice quién manda en cada tramo: si sube, es vuestro; si baja,
          del rival.
        </li>
        <li>
          <b className="font-semibold">La altura</b> dice quién lleva más puntos ganados en total. Puede ir por debajo
          del centro aunque vayáis ganando en sets: pasa cuando se ganan los puntos importantes (breaks, cierres de set)
          y se pierden más de los otros.
        </li>
        <li>Las líneas verticales separan juegos; las más marcadas, sets.</li>
      </ul>
      <ul className="space-y-1">
        <li className="flex gap-2"><HelpMark kind="gold" /> Punto de oro jugado</li>
        <li className="flex gap-2"><HelpMark kind="break_us" /> Break conseguido por tu pareja</li>
        <li className="flex gap-2"><HelpMark kind="break_them" /> Break sufrido</li>
        <li className="flex gap-2"><HelpMark kind="emotion_pos" /> Emoción positiva anotada</li>
        <li className="flex gap-2"><HelpMark kind="emotion_neg" /> Emoción negativa anotada</li>
      </ul>
    </>
  );
}
