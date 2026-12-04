import { quickQuestions, quickRecommendation, type QuickRoute } from "./quickRoute";

export function QuickRouteView({ state, answer, skip }: {
  state?: QuickRoute; answer: (i: number, value: string | null) => Promise<void>;
  skip: () => Promise<void>;
}) {
  const index = state?.answers.length ?? 0;
  const q = quickQuestions[index];
  const next = quickRecommendation(state);
  return <article className="assessment entry-mission">
    <a className="back" href="#home">← На главную</a>
    <h1>Короткий тест уровня</h1>
    {q ? <>
      <p aria-live="polite">Вопрос {index + 1} из {quickQuestions.length}</p>
      <progress max={quickQuestions.length} value={index} aria-label="Ход короткого теста" />
      <h2>{q.prompt}</h2><pre className="mission-log">{q.evidence}</pre>
      {q.kind === "choice" ? <div className="options">
        {[...q.options.slice((index + 1) % q.options.length), ...q.options.slice(0, (index + 1) % q.options.length)]
          .map(({ id, text }) => <button key={id} onClick={() => void answer(index, id)}>{text}</button>)}
      </div> : <form key={q.id} className="mission-answer" onSubmit={(event) => {
        event.preventDefault();
        const value = new FormData(event.currentTarget).get("answer");
        if (typeof value === "string" && value.trim()) void answer(index, value);
      }}><label>Ответ<input name="answer" maxLength={70} required autoComplete="off" /></label>
        <button className="primary">Проверить ответ</button>
      </form>}
      <div className="archive-actions">
        <button onClick={() => void answer(index, null)}>Пока не знаю</button>
        <button onClick={() => void skip()}>Пропустить</button>
      </div>
    </> : next && <>
      <h2>Начните с темы «{next.title}»</h2>
      <p>{next.note}</p>
      <a className="action-link" href={"#knowledge/" + next.id}>Открыть тему в базе знаний</a>
      <p><a className="action-link" href={"#tree/" + next.id}>Показать тему на карте</a></p>
    </>}
  </article>;
}
