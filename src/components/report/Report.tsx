"use client";

import { useMemo, useRef, useState } from "react";
import { printReport } from "./print";
import { localize, type ItemRegister } from "@/content/itemRegister";
import { CardImage } from "@/content/cardPhotos";
import { useLanguage, useT } from "@/i18n/context";
import { makeReport, translateText, type Bar, type Block, type Cell, type Section } from "@/report";
import { score, type CardInfo } from "@/scoring";
import type { Session } from "@/engine";
import { Axis, Balance, Compass, Position, PressureCourse, ValueCircle } from "./Charts";

type Side = "participant" | "coach";

/** Translates a report text or a cell in the reader's language. */
function useText() {
  const language = useLanguage();
  return (c: Cell): string =>
    c === null ? "–" : typeof c !== "object" ? String(c) : "literal" in c ? c.literal[language] : translateText(c, language);
}

/** Report for participant and coach. Both are visible in this demo; from build phase 4 the role decides what is visible. */
export function Report({
  session,
  register,
  sample = false,
  onBack,
}: {
  session: Session;
  register: ItemRegister;
  sample?: boolean;
  onBack?: () => void;
}) {
  const t = useT();
  const report = useMemo(() => makeReport(score(session, register), register), [session, register]);
  const [side, setSide] = useState<Side>("participant");
  const root = useRef<HTMLDivElement>(null);
  const [saving, setSaving] = useState<"idle" | "busy" | "failed">("idle");

  async function save() {
    if (!root.current || saving === "busy") return;
    setSaving("busy");
    try {
      await printReport(root.current, `leadership-compass-report-${side}.pdf`);
      setSaving("idle");
    } catch {
      setSaving("failed");
    }
  }

  return (
    <div className="stack report" ref={root}>
      {sample && <span className="sample-label">{t("report.ui.sample")}</span>}
      <div className="stack-tight" data-pdf-head>
        <span className="eyebrow">{t("report.ui.label")}</span>
        <h1>{t("report.ui.title")}</h1>
      </div>
      <div className="tabs no-print" role="tablist" aria-label={t("report.ui.label")}>
        {(["participant", "coach"] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            id={`tab-${k}`}
            aria-selected={side === k}
            aria-controls="report-panel"
            onClick={() => setSide(k)}
          >
            {t(`report.ui.tabs.${k}`)}
          </button>
        ))}
      </div>
      <p className="muted small no-print">{t("report.ui.tabsNote")}</p>
      <div className="stack" role="tabpanel" id="report-panel" aria-labelledby={`tab-${side}`}>
        {report[side].map((s) => (
          <SectionView key={s.id} section={s} />
        ))}
      </div>
      <div className="row no-print">
        {onBack && <button type="button" onClick={onBack}>{t("report.ui.back")}</button>}
        <button type="button" onClick={save} disabled={saving === "busy"} aria-busy={saving === "busy"}>
          {t(saving === "busy" ? "report.ui.saving" : "report.ui.print")}
        </button>
      </div>
      {saving === "failed" && <p className="notice no-print" role="alert">{t("report.ui.saveFailed")}</p>}
    </div>
  );
}

function SectionView({ section }: { section: Section }) {
  const t = useT();
  const text = useText();
  const headingId = `section-${section.id}`;
  return (
    <section className="panel report-section" data-section={section.id} data-kind={section.kind} aria-labelledby={headingId}>
      {section.label && <span className="eyebrow">{text(section.label)}</span>}
      <h2 id={headingId}>{text(section.title)}</h2>
      {section.blocks.map((b, i) => (
        <BlockView key={i} block={b} />
      ))}
      {section.explanation && (
        <details className="explanation">
          <summary>{t("report.ui.explanation")}</summary>
          {text(section.explanation).split("\n\n").map((paragraph, i) => <p key={i}>{paragraph}</p>)}
        </details>
      )}
    </section>
  );
}

function BlockView({ block }: { block: Block }) {
  const t = useT();
  const text = useText();
  switch (block.kind) {
    case "text":
      return <p className={block.tone === "muted" ? "muted" : undefined}>{text(block.text)}</p>;
    case "bars":
      return <Bars bars={block.bars} />;
    case "position":
      return <Position block={block} />;
    case "axis":
      return <Axis block={block} />;
    case "balance":
      return <Balance block={block} />;
    case "compass":
      return <Compass block={block} />;
    case "valueCircle":
      return <ValueCircle block={block} />;
    case "pressureCourse":
      return <PressureCourse block={block} />;
    case "meaning":
      return (
        <aside className="meaning">
          <h3>{t("report.ui.meaning")}</h3>
          {block.paragraphs.map((a, i) => <p key={i}>{text(a)}</p>)}
          {block.question && (
            <p className="meaning-question">
              <span className="eyebrow">{t("report.ui.question")}</span>
              <br />
              {text(block.question)}
            </p>
          )}
        </aside>
      );
    case "ranking":
      return (
        <ol className="ranking">
          {block.items.map((r, i) => (
            <li key={i}>
              <span className="ranking-place" aria-label={t("report.coach.values.place")}>{t("report.ui.place", { place: r.place })}</span>
              <span>
                <b>{text(r.label)}</b>
                <br />
                <span className="muted">{text(r.note)}</span>
              </span>
            </li>
          ))}
        </ol>
      );
    case "list":
      return (
        <ul className="list">
          {block.items.map((x, i) => <li key={i}>{text(x)}</li>)}
        </ul>
      );
    case "notice":
      return (
        <div className="notice-block" data-tone={block.tone}>
          <ul className="list">
            {block.items.map((x, i) => <li key={i}>{text(x)}</li>)}
          </ul>
        </div>
      );
    case "keyFigures":
      return (
        <dl className="key-figures">
          {block.items.map((x, i) => (
            <div key={i}>
              <dt>{text(x.label)}</dt>
              <dd>{text(x.value)}</dd>
            </div>
          ))}
        </dl>
      );
    case "table":
      return (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>{block.head.map((k, i) => <th key={i} scope="col">{text(k)}</th>)}</tr>
            </thead>
            <tbody>
              {block.rows.map((r, i) => (
                <tr key={i}>
                  {r.map((c, j) => (
                    <td key={j} data-label={text(block.head[j])} className={typeof c === "number" || c === null ? "number" : undefined}>{text(c)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "cards":
      return (
        <div className="card-choice">
          <CardGroup title={t("report.ui.cards.prefer")} cards={block.prefer} kind="prefer" />
          <CardGroup title={t("report.ui.cards.reject")} cards={block.reject} kind="reject" />
        </div>
      );
    case "evidence":
      return (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {(["component", "construct", "method", "item", "count", "use"] as const).map((k) => (
                  <th key={k} scope="col">{t(`report.ui.evidence.${k}`)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((r, i) => (
                <tr key={i} data-use={r.use}>
                  <td data-label={t("report.ui.evidence.component")}>{text(r.component)}</td>
                  {(["construct", "method", "item"] as const).map((k) => (
                    <td key={k} data-label={t(`report.ui.evidence.${k}`)}>
                      <span className="level" data-level={r[k]}>{t(`report.ui.level.${r[k]}`)}</span>
                    </td>
                  ))}
                  <td data-label={t("report.ui.evidence.count")} className="number">{r.count}</td>
                  <td data-label={t("report.ui.evidence.use")}>{t(`report.ui.use.${r.use}`)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

/**
 * Horizontal bars: one row per scale, label and number above a thin bar.
 * The value is always shown as a number (no tooltip needed); colour only carries the series, with a legend for two series.
 */
function Bars({ bars }: { bars: Bar[] }) {
  const t = useT();
  const text = useText();
  const series = [...new Set(bars.map((b) => b.series))];
  return (
    <div className="bars">
      {series.length > 1 && (
        <div className="legend" aria-hidden="true">
          {series.map((r) => (
            <span key={r}><i className="swatch" data-series={r} />{t(`report.ui.series.${r}`)}</span>
          ))}
        </div>
      )}
      {bars.map((b, i) => {
        const label = text(b.label);
        const value = b.value === null ? t("report.ui.noValue") : String(b.value);
        return (
          <div className="bar" key={i} data-series={b.series}>
            <div className="bar-head">
              <span>{label}{b.experimental && <span className="muted"> · {t("report.ui.level.experimental")}</span>}</span>
              <span className="bar-value">{value}</span>
            </div>
            <div
              className="bar-track"
              role="meter"
              aria-label={b.experimental ? `${label}, ${t("report.ui.level.experimental")}` : label}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={b.value ?? undefined}
              aria-valuetext={value}
            >
              {b.value !== null && <i style={{ width: `${b.value}%` }} />}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CardGroup({ title, cards, kind }: { title: string; cards: CardInfo[]; kind: "prefer" | "reject" }) {
  const t = useT();
  const language = useLanguage();
  return (
    <div className="card-group">
      <h3>{title}</h3>
      <ol className="card-row" data-kind={kind}>
        {cards.map((c) => (
          <li key={c.id} className="mini-card" data-card={c.id}>
            <span className="mini-card-image"><CardImage image={c.image} description={localize(c.description, language)} /></span>
            <span>
              <b className="card-name">{localize(c.name, language)}</b>
              <br />
              <span className="card-quality"><span>{t("report.ui.cards.inner")}</span> {localize(c.inner, language)}</span>
              <span className="card-quality"><span>{t("report.ui.cards.outer")}</span> {localize(c.outer, language)}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
