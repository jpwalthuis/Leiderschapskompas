"use client";

/**
 * Charts for the report. Plain SVG and CSS, colours from the tokens (--series-1, --series-2), text in text tokens.
 * Every value is also shown as a number or word, so colour is never the only carrier.
 */
import { useLanguage, useT } from "@/i18n/context";
import { translateText, type Block, type CompassPart, type Text } from "@/report";
import type { Style } from "@/scoring";

type B<K extends Block["kind"]> = Extract<Block, { kind: K }>;

function useText() {
  const language = useLanguage();
  return (x: Text) => translateText(x, language);
}

/** Agency (vertical) against communion (horizontal), with the balance band around the diagonal. */
export function Position({ block }: { block: B<"position"> }) {
  const t = useT();
  const { agency, communion, margin } = block;
  const L = 40, T = 12, S = 200; // left margin, top margin, side of the plane
  const x = (v: number) => L + (v / 100) * S;
  const y = (v: number) => T + S - (v / 100) * S;
  const band = [
    [0, margin], [100 - margin, 100], [100, 100], [100, 100 - margin], [margin, 0], [0, 0],
  ].map(([c, a]) => `${x(c)},${y(a)}`).join(" ");
  const label = t("report.ui.position.note");
  const values = `${t("report.ui.position.y")} ${agency ?? "–"}, ${t("report.ui.position.x")} ${communion ?? "–"}`;
  return (
    <figure className="chart chart-position">
      <svg viewBox="0 0 252 252" role="img" aria-label={`${label} ${values}`}>
        <rect x={L} y={T} width={S} height={S} className="plane" />
        <polygon points={band} className="balance-band" />
        <line x1={x(50)} y1={T} x2={x(50)} y2={T + S} className="grid" />
        <line x1={L} y1={y(50)} x2={L + S} y2={y(50)} className="grid" />
        <line x1={x(0)} y1={y(0)} x2={x(100)} y2={y(100)} className="diagonal" />
        <text x={L - 6} y={T + 4} className="axis-number" textAnchor="end" dominantBaseline="hanging">100</text>
        <text x={L - 6} y={T + S} className="axis-number" textAnchor="end">0</text>
        <text x={L + S} y={T + S + 14} className="axis-number" textAnchor="end">100</text>
        <text x={L + S / 2} y={T + S + 30} className="axis-label" textAnchor="middle">{t("report.ui.position.x")} →</text>
        <text transform={`translate(12 ${T + S / 2}) rotate(-90)`} className="axis-label" textAnchor="middle">{t("report.ui.position.y")} →</text>
        <text x={x(70)} y={y(64)} className="band-label" textAnchor="middle" transform={`rotate(-45 ${x(70)} ${y(64)})`}>{t("report.ui.position.balance")}</text>
        {agency !== null && communion !== null && (
          <g>
            <circle cx={x(communion)} cy={y(agency)} r={9} className="dot-ring" />
            <circle cx={x(communion)} cy={y(agency)} r={7} className="dot" />
            <text x={x(communion) + 12} y={y(agency) - 10} className="dot-label">{t("report.ui.position.you")}</text>
          </g>
        )}
      </svg>
      <figcaption className="muted">{values}</figcaption>
    </figure>
  );
}

/** One scale between two poles. */
export function Axis({ block }: { block: B<"axis"> }) {
  const t = useT();
  const text = useText();
  const label = text(block.label);
  return (
    <figure className="chart chart-axis">
      <div className="axis-head">
        <span>{label}</span>
        <span className="bar-value">{block.value ?? t("report.ui.noValue")}</span>
      </div>
      <div className="axis-line" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={block.value ?? undefined}>
        <span className="axis-middle" />
        {block.value !== null && <span className="axis-marker" style={{ left: `${block.value}%` }} />}
      </div>
      <div className="axis-poles">
        <span>← {text(block.left)}</span>
        <span>{text(block.right)} →</span>
      </div>
    </figure>
  );
}

/** Per row: frustrated to the left, satisfied to the right, from a shared centre line. */
export function Balance({ block }: { block: B<"balance"> }) {
  const t = useT();
  const text = useText();
  return (
    <figure className="chart chart-balance">
      <div className="legend" aria-hidden="true">
        <span><i className="swatch" data-series="frustrated" />{t("report.ui.balance.frustrated")}</span>
        <span><i className="swatch" data-series="satisfied" />{t("report.ui.balance.satisfied")}</span>
      </div>
      {block.rows.map((r, i) => {
        const name = text(r.label);
        return (
          <div className="balance-row" key={i} role="group" aria-label={`${name}: ${t("report.ui.balance.satisfied")} ${r.satisfied ?? "–"}, ${t("report.ui.balance.frustrated")} ${r.frustrated ?? "–"}`}>
            <div className="balance-name">{name}</div>
            <div className="balance-bars" aria-hidden="true">
              <span className="balance-number left">{r.frustrated ?? "–"}</span>
              <div className="balance-half left"><i style={{ width: `${r.frustrated ?? 0}%` }} /></div>
              <div className="balance-half right"><i style={{ width: `${r.satisfied ?? 0}%` }} /></div>
              <span className="balance-number right">{r.satisfied ?? "–"}</span>
            </div>
          </div>
        );
      })}
    </figure>
  );
}

const ANGLE: Record<CompassPart, number> = { ratio: -90, intuition: 0, feeling: 90, realism: 180 };
const JUDGING: CompassPart[] = ["ratio", "feeling"];

/** Circle with four parts: the radius of each part is the score, rings at 25, 50, 75 and 100. */
export function Compass({ block }: { block: B<"compass"> }) {
  const t = useT();
  const text = useText();
  const C = 170, R = 100;
  const point = (angle: number, r: number) => [C + r * Math.cos((angle * Math.PI) / 180), C + r * Math.sin((angle * Math.PI) / 180)];
  const wedge = (middle: number, r: number) => {
    const [x1, y1] = point(middle - 44, r);
    const [x2, y2] = point(middle + 44, r);
    return `M ${C} ${C} L ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2} Z`;
  };
  const description = block.parts.map((d) => `${text(d.label)} ${d.value ?? "–"}`).join(", ");
  return (
    <figure className="chart chart-compass">
      <svg viewBox="0 0 340 340" role="img" aria-label={`${t("report.ui.compass.note")} ${description}`}>
        {[25, 50, 75, 100].map((v) => <circle key={v} cx={C} cy={C} r={(v / 100) * R} className="grid" />)}
        <line x1={C} y1={C - R} x2={C} y2={C + R} className="grid" />
        <line x1={C - R} y1={C} x2={C + R} y2={C} className="grid" />
        {block.parts.map((d) =>
          d.value === null || d.value === 0 ? null : (
            <path key={d.part} d={wedge(ANGLE[d.part], (d.value / 100) * R)} className="compass-part" data-axis={JUDGING.includes(d.part) ? "judging" : "perceiving"} />
          ),
        )}
        {block.parts.map((d) => {
          const [x, y] = point(ANGLE[d.part], R + (ANGLE[d.part] % 180 === 0 ? 40 : 28));
          return (
            <text key={d.part} x={x} y={y} textAnchor="middle" dominantBaseline="middle" className="compass-label">
              <tspan x={x} dy="-0.5em">{text(d.label)}</tspan>
              <tspan x={x} dy="1.2em" className="compass-number">{d.value ?? "–"}</tspan>
            </text>
          );
        })}
      </svg>
      <figcaption className="legend">
        <span>{t("report.ui.compass.rings")}</span>
        <span><i className="swatch" data-axis="judging" />{t("report.ui.compass.judging")}</span>
        <span><i className="swatch" data-axis="perceiving" />{t("report.ui.compass.perceiving")}</span>
      </figcaption>
    </figure>
  );
}

/** Value circle: four quadrants with the place in the person's own rank order (rule 7: no strength). */
export function ValueCircle({ block }: { block: B<"valueCircle"> }) {
  const t = useT();
  const text = useText();
  return (
    <figure className="chart chart-values">
      <div className="value-circle" role="list" aria-label={t("report.ui.valueCircle.note")}>
        {block.values.map((w) => (
          <div key={w.code} role="listitem" className="value-cell" data-code={w.code} data-first={w.place === 1 || undefined}>
            <span className="value-place">{w.place === null ? "–" : t("report.ui.valueCircle.place", { place: w.place })}</span>
            <span className="value-name">{text(w.label)}</span>
          </div>
        ))}
      </div>
      <figcaption className="muted small">{t("report.ui.valueCircle.note")}</figcaption>
    </figure>
  );
}

/** Choice per pressure level: filled = first response, open = least likely, dash = no longer an option. */
export function PressureCourse({ block }: { block: B<"pressureCourse"> }) {
  const t = useT();
  const text = useText();
  const cell = (c: B<"pressureCourse">["columns"][number], s: Style) => {
    if (!c.options.includes(s)) return <span className="pressure-gone" title={t("report.ui.pressureCourse.gone")}>–</span>;
    if (c.most === s) return <span className="pressure-dot most" aria-label={t("report.ui.pressureCourse.most")} />;
    if (c.least === s) return <span className="pressure-dot least" aria-label={t("report.ui.pressureCourse.least")} />;
    return <span className="pressure-dot empty" aria-hidden="true" />;
  };
  return (
    <figure className="chart chart-pressure">
      <table className="pressure-course">
        <caption className="sr-only">{t("report.ui.pressureCourse.note")}</caption>
        <thead>
          <tr>
            <th scope="col" />
            {block.columns.map((c, i) => <th key={i} scope="col">{text(c.label)}</th>)}
          </tr>
        </thead>
        <tbody>
          {block.styles.map((s) => (
            <tr key={s.style}>
              <th scope="row">{text(s.label)}</th>
              {block.columns.map((c, i) => <td key={i}>{cell(c, s.style)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption className="legend">
        <span><span className="pressure-dot most" aria-hidden="true" />{t("report.ui.pressureCourse.most")}</span>
        <span><span className="pressure-dot least" aria-hidden="true" />{t("report.ui.pressureCourse.least")}</span>
        <span><span className="pressure-gone" aria-hidden="true">–</span>{t("report.ui.pressureCourse.gone")}</span>
      </figcaption>
    </figure>
  );
}
