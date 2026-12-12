"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { localize, type ItemRegister } from "@/content/itemRegister";
import { useLanguage, useT } from "@/i18n/context";
import { BrowserStore, MemoryStore, type SessionStore } from "@/storage";
import {
  buildSteps,
  complete,
  currentAnswer,
  makeAnswer,
  newSession,
  optionOrder,
  record,
  timeLimitMs,
  validAnswers,
  type Session as SessionData,
  type Step,
} from "@/engine";
import { sampleSession } from "@/sample";
import { Report } from "@/components/report/Report";
import { Wordmark } from "@/components/Wordmark";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { CardSort, Dilemma, ImageChoice, Judgment, Statement, Vignette, type Choice } from "./Questions";

function makeStore(): SessionStore {
  try {
    return new BrowserStore(window.localStorage);
  } catch {
    return new MemoryStore();
  }
}

function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `session-${Date.now()}-${Math.floor(Math.random() * 1e9)}`;
}

function newSeed(): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0];
}

const isStatement = (s: Step | undefined) => s?.kind === "item" && s.item.format === "likert";

export function Session({ register }: { register: ItemRegister }) {
  const t = useT();
  const language = useLanguage();
  const store = useRef<SessionStore | null>(null);
  const [session, setSession] = useState<SessionData | null>(null);
  // The order of the statements depends on the session's seed (mixed, reproducible).
  const seed = session?.seed ?? 0;
  const steps = useMemo(() => buildSteps(register, seed), [register, seed]);
  const totalItems = useMemo(() => steps.filter((s) => s.kind === "item").length, [steps]);
  // The texts name the image-choice time limit from the register, so they cannot drift apart.
  const seconds = register.items.find((i) => i.format === "image_choice")?.time_limit_s ?? 0;
  const [index, setIndex] = useState(-1); // -1 = welcome screen
  const [showData, setShowData] = useState(false);
  const [noTime, setNoTime] = useState(false);
  /** Report on screen: of the participant's own session, or the sample with made-up answers. */
  const [report, setReport] = useState<{ session: SessionData; sample: boolean } | null>(null);

  useEffect(() => {
    store.current = makeStore();
  }, []);

  const step: Step | null = index >= 0 ? steps[index] : null;

  const next = useCallback(() => setIndex((i) => Math.min(i + 1, steps.length - 1)), [steps.length]);
  // Going back is only possible within the block of statements; never to a timed question or an intro.
  const previous = useCallback(() => setIndex((i) => (isStatement(steps[i - 1]) ? i - 1 : i)), [steps]);

  const start = () => {
    const s = newSession(register, {
      id: newId(),
      seed: newSeed(),
      now: new Date().toISOString(),
      timeLimits: !noTime,
      language,
    });
    setSession(s);
    setShowData(false);
    void store.current?.save(s);
    setIndex(0);
  };

  const answer = useCallback(
    (choice: Choice) => {
      if (!session || step?.kind !== "item") return;
      const item = step.item;
      const a = makeAnswer(session, item, {
        value: choice.value,
        response_time_ms: choice.response_time_ms,
        order: optionOrder(item, session.seed),
        now: new Date().toISOString(),
        interrupted: choice.interrupted,
        least: choice.least,
        least_response_time_ms: choice.least_response_time_ms,
        sort: choice.sort,
        confidence: choice.confidence,
        confidence_response_time_ms: choice.confidence_response_time_ms,
      });
      let updated = record(session, a);
      // After the last item comes the end screen: the session is completed straight away.
      if (steps[index + 1]?.kind === "end") updated = complete(updated, new Date().toISOString());
      setSession(updated);
      void store.current?.save(updated);
      // Short pause so the choice is visible; on a time-out move on at once.
      setTimeout(next, choice.value === null ? 0 : 120);
    },
    [session, step, next, steps, index],
  );

  const valid = session ? validAnswers(session) : [];
  const percent = Math.round((valid.length / totalItems) * 100);
  const withoutTime = session ? !session.time_limits : noTime;

  const header = (label: string) => (
    <>
      <div className="progress" aria-hidden="true"><i style={{ width: `${percent}%` }} /></div>
      <div className="question-head"><span>{label}</span><span>{t("session.progress", { percent })}</span></div>
    </>
  );

  if (report) {
    return (
      <Report
        session={report.session}
        register={register}
        sample={report.sample}
        onBack={() => {
          setReport(null);
          if (typeof window !== "undefined") window.scrollTo(0, 0);
        }}
      />
    );
  }

  if (!step) {
    return (
      <div className="stack">
        <LanguageSwitch />
        <h1>{t("session.welcome.title")}</h1>
        <p className="publisher">{t("app.publisher", { owner: "" })}<Wordmark /></p>
        <p className="muted">{t("session.welcome.text")}</p>
        <section className="panel">
          <ol className="phases">
            <li>{t(withoutTime ? "session.welcome.phase1NoTime" : "session.welcome.phase1", { seconds })}</li>
            <li>{t("session.welcome.phase2")}</li>
            <li>{t(withoutTime ? "session.welcome.phase3NoTime" : "session.welcome.phase3")}</li>
            <li>{t("session.welcome.phase4")}</li>
            <li>{t("session.welcome.phase5")}</li>
          </ol>
        </section>
        <label className="switch" htmlFor="noTime">
          <input id="noTime" type="checkbox" checked={noTime} onChange={(e) => setNoTime(e.target.checked)} />
          <span>
            <b>{t("session.welcome.noTime")}</b>
            <br />
            <span className="muted">{t("session.welcome.noTimeNote")}</span>
          </span>
        </label>
        <p className="muted">{t("session.welcome.privacy")}</p>
        <div className="row">
          <button type="button" className="primary" onClick={start}>{t("session.welcome.start")}</button>
          <button type="button" onClick={() => { setReport({ session: sampleSession(register, { language }), sample: true }); window.scrollTo(0, 0); }}>
            {t("session.welcome.sample")}
          </button>
        </div>
      </div>
    );
  }

  switch (step.kind) {
    case "intro": {
      const p = `session.intro.${step.phase}`;
      const extra = t(`${p}.extra`);
      return (
        <div className="stack">
          {header(t(`${p}.label`))}
          <section className="panel">
            <span className="eyebrow">{t(`${p}.label`)}</span>
            <h2>{t(`${p}.title`)}</h2>
            <p>{t(withoutTime ? `${p}.textNoTime` : `${p}.text`, { seconds })}</p>
            {extra && <p className="muted">{extra}</p>}
            <div><button type="button" className="primary" onClick={next}>{t(`${p}.button`)}</button></div>
          </section>
        </div>
      );
    }
    case "practice":
      return (
        <div className="stack">
          {header(t("session.practice.label"))}
          <ImageChoice
            key="practice"
            label={t("session.practice.label")}
            word={t("session.practice.word")}
            images={{ agentic: "circle", communal: "square" }}
            limitMs={withoutTime ? null : 2000}
            order={["agentic", "communal"]}
            onChoice={() => next()}
          />
        </div>
      );
    case "item": {
      const s = session!;
      const item = step.item;
      const order = optionOrder(item, s.seed);
      const sameFormat = steps.filter((x) => x.kind === "item" && x.item.format === item.format);
      const number = sameFormat.findIndex((x) => x.kind === "item" && x.item.id === item.id) + 1;
      const key = `${item.id}@${item.version}`;
      const props = { order, onChoice: answer, limitMs: timeLimitMs(s, item) };
      if (item.format === "image_choice") {
        const label = t("session.imageChoice.label", { number, total: sameFormat.length });
        return (
          <div className="stack">
            {header(label)}
            <ImageChoice
              {...props}
              key={key}
              label={label}
              word={localize(item.word, language)}
              images={{ agentic: item.image_agentic!, communal: item.image_communal! }}
            />
          </div>
        );
      }
      if (item.format === "likert")
        return (
          <div className="stack">
            {header(t("session.statement.label", { number, total: sameFormat.length }))}
            <Statement
              key={key}
              item={item}
              order={order}
              onChoice={answer}
              current={currentAnswer(s, item)?.value ?? null}
              onPrevious={isStatement(steps[index - 1]) ? previous : undefined}
              onNext={next}
            />
          </div>
        );
      if (item.format === "dilemma")
        return <div className="stack">{header(t("session.dilemma.label", { number, total: sameFormat.length }))}<Dilemma {...props} key={key} item={item} /></div>;
      if (item.format === "judgment")
        return <div className="stack">{header(t("session.judgment.label", { number, total: sameFormat.length }))}<Judgment key={key} item={item} order={order} onChoice={answer} /></div>;
      if (item.format === "card_sort")
        return <div className="stack">{header(t("session.cards.label"))}<CardSort key={key} item={item} order={order} onChoice={answer} /></div>;
      return (
        <div className="stack">
          {header(t("session.vignette.label", { level: item.pressure_level ?? 0, total: sameFormat.length }))}
          <Vignette {...props} key={key} item={item} />
        </div>
      );
    }
    case "end": {
      const s = session!;
      return (
        <div className="stack">
          {header(t("session.end.title"))}
          <section className="panel">
            <h2>{t("session.end.title")}</h2>
            <p>{t("session.end.text")}</p>
            {!s.time_limits && <p className="notice">{t("session.end.noTime")}</p>}
            <dl className="key-figures" data-testid="key-figures">
              <div><dt>{t("session.end.answers")}</dt><dd data-testid="count">{valid.length}</dd></div>
              <div><dt>{t("session.end.revised")}</dt><dd data-testid="revised">{valid.filter((x) => x.attempt > 1).length}</dd></div>
              <div><dt>{t("session.end.timeouts")}</dt><dd>{valid.filter((x) => x.timed_out).length}</dd></div>
              <div><dt>{t("session.end.interrupted")}</dt><dd>{valid.filter((x) => x.interrupted).length}</dd></div>
              <div><dt>{t("session.end.itemset")}</dt><dd className="mono">{s.itemset_version}</dd></div>
            </dl>
            <div className="row">
              <button type="button" className="primary" onClick={() => { setReport({ session: s, sample: false }); window.scrollTo(0, 0); }}>
                {t("session.end.report")}
              </button>
              <button type="button" onClick={() => setShowData((v) => !v)} aria-expanded={showData}>{t("session.end.showData")}</button>
              <button type="button" onClick={start}>{t("session.end.again")}</button>
              <button type="button" onClick={() => { void store.current?.delete(s.id); setSession(null); setIndex(-1); }}>{t("session.end.delete")}</button>
            </div>
            {showData && <pre className="data" data-testid="data">{JSON.stringify(s, null, 2)}</pre>}
          </section>
        </div>
      );
    }
  }
}
