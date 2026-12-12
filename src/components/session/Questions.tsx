"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CONFIDENCE_LEVELS, localize, type Item } from "@/content/itemRegister";
import { AbstractImage } from "@/content/images";
import { CardImage } from "@/content/cardPhotos";
import { useLanguage, useT } from "@/i18n/context";
import { useClock } from "./clock";

export interface Choice {
  value: string | null;
  response_time_ms: number | null;
  interrupted: boolean;
  /** Vignettes only: the least likely response, chosen without a time limit. */
  least?: string | null;
  least_response_time_ms?: number | null;
  /** Card exercise only. */
  sort?: { prefer: string[]; reject: string[] };
  /** Judgment tasks only: confidence in percent. */
  confidence?: number;
  confidence_response_time_ms?: number;
}

interface QuestionProps {
  order: string[];
  onChoice: (c: Choice) => void;
  /** Time limit in ms, or null for a session without time limits. */
  limitMs: number | null;
}

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function TimeBar({ limitMs, running }: { limitMs: number | null; running: boolean }) {
  const t = useT();
  if (limitMs === null) return null;
  return (
    <div className="time-bar" role="progressbar" aria-label={t("session.time")}>
      <i style={running ? { transition: `transform ${limitMs}ms linear`, transform: "scaleX(0)" } : undefined} />
    </div>
  );
}

/** Shared handling: clock, time-out and the first answer that counts. */
function useQuestion(limitMs: number | null, onChoice: (c: Choice) => void) {
  const onTimeOut = useCallback(
    (interrupted: boolean) => onChoice({ value: null, response_time_ms: null, interrupted }),
    [onChoice],
  );
  const { running, stop } = useClock(limitMs, onTimeOut);
  const choose = useCallback(
    (value: string) => {
      const r = stop();
      if (!r) return;
      onChoice({ value, response_time_ms: r.ms, interrupted: r.interrupted });
    },
    [stop, onChoice],
  );
  return { running, choose };
}

export function ImageChoice({
  word,
  images,
  limitMs,
  label,
  order,
  onChoice,
}: QuestionProps & { word: string; images: Record<string, string>; label: string }) {
  const t = useT();
  const { running, choose } = useQuestion(limitMs, onChoice);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") choose(order[0]);
      if (e.key === "ArrowRight") choose(order[1]);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [choose, order]);

  return (
    <section className="panel" aria-label={label}>
      <div className="word">{word}</div>
      <TimeBar limitMs={limitMs} running={running} />
      <div className="pair">
        {order.map((pool, i) => (
          <button
            key={pool}
            type="button"
            className="image"
            data-pool={pool}
            aria-label={t(i === 0 ? "session.imageChoice.left" : "session.imageChoice.right")}
            onClick={() => choose(pool)}
          >
            <AbstractImage name={images[pool]} />
          </button>
        ))}
      </div>
    </section>
  );
}

export function Statement({
  item,
  order,
  onChoice,
  current,
  onPrevious,
  onNext,
}: Omit<QuestionProps, "limitMs"> & {
  item: Item;
  /** Answer given earlier, visible when the participant comes back. */
  current: string | null;
  /** Absent on the first statement. */
  onPrevious?: () => void;
  onNext: () => void;
}) {
  const t = useT();
  const language = useLanguage();
  const { choose } = useQuestion(null, onChoice);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (order.includes(e.key)) choose(e.key);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [choose, order]);

  return (
    <section className="panel">
      <p className="question-text">{localize(item.text, language)}</p>
      <div className="scale" role="group" aria-label={t("session.statement.scale")}>
        {order.map((v) => (
          <button
            key={v}
            type="button"
            data-value={v}
            className={current === v ? "chosen" : undefined}
            aria-pressed={current === v}
            onClick={() => choose(v)}
          >
            {v}
          </button>
        ))}
      </div>
      <div className="scale-labels" aria-hidden="true">
        <span>{t("session.statement.low")}</span>
        <span>{t("session.statement.high")}</span>
      </div>
      {(onPrevious || current !== null) && (
        <div className="navigation">
          {onPrevious ? <button type="button" onClick={onPrevious}>{t("session.statement.previous")}</button> : <span />}
          {current !== null && <button type="button" onClick={onNext}>{t("session.statement.next")}</button>}
        </div>
      )}
    </section>
  );
}

export function Dilemma({ item, order, onChoice, limitMs }: QuestionProps & { item: Item }) {
  const language = useLanguage();
  const { running, choose } = useQuestion(limitMs, onChoice);
  const optionText = (k: string) => capitalise(localize((k === "a" ? item.option_a : item.option_b)?.text, language));
  return (
    <section className="panel">
      <p className="question-text"><b>{localize(item.question, language)}</b></p>
      <TimeBar limitMs={limitMs} running={running} />
      <div className="options">
        {order.map((k) => (
          <button key={k} type="button" className="option" data-option={k} onClick={() => choose(k)}>
            {optionText(k)}
          </button>
        ))}
      </div>
    </section>
  );
}

export function Vignette({ item, order, onChoice, limitMs }: QuestionProps & { item: Item }) {
  const t = useT();
  const language = useLanguage();
  // Step 1: most likely response, timed. Step 2: least likely, without a time limit.
  const [most, setMost] = useState<{ value: string; ms: number; interrupted: boolean } | null>(null);
  const between = useCallback((c: Choice) => {
    if (c.value === null) onChoice(c);
    else setMost({ value: c.value, ms: c.response_time_ms!, interrupted: c.interrupted });
  }, [onChoice]);
  const { running, choose } = useQuestion(limitMs, between);
  const secondStart = useRef(0);
  useEffect(() => {
    if (most) secondStart.current = performance.now();
  }, [most]);
  const option = (k: string) => localize(item.options?.[k], language);

  if (most) {
    return (
      <section className="panel">
        <span className="eyebrow">{t("session.vignette.leastLabel")}</span>
        <p className="question-text">{localize(item.text, language)}</p>
        <p className="muted">{t("session.vignette.leastQuestion")}</p>
        <div className="options">
          {order.filter((k) => k !== most.value).map((k) => (
            <button
              key={k}
              type="button"
              className="option"
              data-option={k}
              onClick={() =>
                onChoice({
                  value: most.value,
                  response_time_ms: most.ms,
                  interrupted: most.interrupted,
                  least: k,
                  least_response_time_ms: performance.now() - secondStart.current,
                })
              }
            >
              {option(k)}
            </button>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="panel">
      <span className="eyebrow">
        {limitMs === null
          ? t("session.vignette.metaNoTime", { options: order.length })
          : t("session.vignette.meta", { seconds: limitMs / 1000, options: order.length })}
      </span>
      <p className="question-text">{localize(item.text, language)}</p>
      <p className="muted">{t("session.vignette.mostQuestion")}</p>
      <TimeBar limitMs={limitMs} running={running} />
      <div className="options">
        {order.map((k) => (
          <button key={k} type="button" className="option" data-option={k} onClick={() => choose(k)}>
            {option(k)}
          </button>
        ))}
      </div>
    </section>
  );
}

/**
 * Judgment task (phase 4): a problem, or an AI summary next to its source. No time limit.
 * Step 1: the answer. Step 2: how sure the participant is of it. The answer cannot be changed after step 1.
 */
export function Judgment({ item, order, onChoice }: Omit<QuestionProps, "limitMs"> & { item: Item }) {
  const t = useT();
  const language = useLanguage();
  const [given, setGiven] = useState<{ value: string; ms: number; interrupted: boolean } | null>(null);
  const { choose } = useQuestion(null, useCallback((c: Choice) => {
    if (c.value !== null) setGiven({ value: c.value, ms: c.response_time_ms!, interrupted: c.interrupted });
  }, []));
  const secondStart = useRef(0);
  useEffect(() => {
    if (given) secondStart.current = performance.now();
  }, [given]);
  const option = (k: string) => localize(item.options?.[k], language);
  const problem = item.source ? (
    <>
      <div className="quote" data-part="source">
        <span className="eyebrow">{t("session.judgment.source")}</span>
        <p>{localize(item.source, language)}</p>
      </div>
      <div className="quote" data-part="summary">
        <span className="eyebrow">{t("session.judgment.summary")}</span>
        <p>{localize(item.text, language)}</p>
      </div>
    </>
  ) : (
    <p className="question-text">{localize(item.text, language)}</p>
  );

  if (given) {
    return (
      <section className="panel">
        <span className="eyebrow">{t("session.judgment.saved")}</span>
        <p className="question-text">{option(given.value)}</p>
        <p><b>{t("session.judgment.confidenceQuestion")}</b></p>
        <div className="options" role="group" aria-label={t("session.judgment.confidenceScale")}>
          {CONFIDENCE_LEVELS.map((level) => (
            <button
              key={level}
              type="button"
              className="option"
              data-confidence={level}
              onClick={() =>
                onChoice({
                  value: given.value,
                  response_time_ms: given.ms,
                  interrupted: given.interrupted,
                  confidence: level,
                  confidence_response_time_ms: performance.now() - secondStart.current,
                })
              }
            >
              {t(`session.judgment.confidence.${level}`)}
            </button>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="panel">
      {problem}
      <p><b>{localize(item.question, language)}</b></p>
      <div className="options">
        {order.map((k) => (
          <button key={k} type="button" className="option" data-option={k} onClick={() => choose(k)}>
            {option(k)}
          </button>
        ))}
      </div>
    </section>
  );
}

const BADGES = ["prefer1", "prefer2", "reject1", "reject2"] as const;

/**
 * Card exercise (phase 4, reflection): first and second preference, then first and second rejection.
 * No time limit; the participant can undo the last choice and confirms at the end.
 * Interpretation, not a measurement (hard rule 3).
 */
export function CardSort({ item, order, onChoice }: Omit<QuestionProps, "limitMs"> & { item: Item }) {
  const t = useT();
  const language = useLanguage();
  const [choices, setChoices] = useState<string[]>([]);
  const none = useCallback(() => {}, []);
  const { stop } = useClock(null, none);
  const card = (id: string) => item.cards!.find((c) => c.id === id)!;
  const done = choices.length === 4;
  const question = t(done ? "session.cards.step.done" : `session.cards.step.${choices.length}`);

  const confirm = () => {
    const r = stop();
    if (!r) return;
    onChoice({
      value: choices[0],
      response_time_ms: r.ms,
      interrupted: r.interrupted,
      sort: { prefer: choices.slice(0, 2), reject: choices.slice(2, 4) },
    });
  };

  return (
    <section className="panel">
      <span className="eyebrow">{t("session.cards.notMeasured")}</span>
      <p className="question-text" aria-live="polite">{question}</p>
      {!done && <p className="muted">{t("session.cards.progress", { number: choices.length + 1 })}</p>}
      <div className="cards">
        {order.map((id) => {
          const c = card(id);
          const name = localize(c.name, language);
          const inner = localize(c.inner, language);
          const outer = localize(c.outer, language);
          const at = choices.indexOf(id);
          const badge = at >= 0 ? BADGES[at] : null;
          return (
            <button
              key={id}
              type="button"
              className="card"
              data-card={id}
              data-choice={badge ?? undefined}
              aria-pressed={at >= 0}
              aria-disabled={at >= 0 || done}
              aria-label={`${name}: ${t("session.cards.inner")} ${inner}, ${t("session.cards.outer")} ${outer}${badge ? ` (${t(`session.cards.badge.${badge}`)})` : ""}`}
              onClick={() => { if (at < 0 && !done) setChoices((v) => [...v, id]); }}
            >
              {badge && <span className="card-badge" aria-hidden="true">{t(`session.cards.badge.${badge}`)}</span>}
              <span className="card-image"><CardImage image={c.image} description={localize(c.description, language)} /></span>
              <span className="card-name">{name}</span>
              <span className="card-quality"><span>{t("session.cards.inner")}</span> {inner}</span>
              <span className="card-quality"><span>{t("session.cards.outer")}</span> {outer}</span>
            </button>
          );
        })}
      </div>
      {choices.length > 0 && (
        <div className="navigation">
          <button type="button" onClick={() => setChoices((v) => v.slice(0, -1))}>{t("session.cards.undo")}</button>
          {done && <button type="button" className="primary" onClick={confirm}>{t("session.cards.confirm")}</button>}
        </div>
      )}
    </section>
  );
}
