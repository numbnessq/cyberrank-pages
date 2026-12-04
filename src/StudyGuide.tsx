import { ArrowDown, ArrowRight, BookOpen, CheckCircle2 } from "lucide-react";
import { findLessonStudy } from "./lessonStudy";
import { examplesFor } from "./studyExamples";
import { practicalStudyData } from "./practicalStudyData";
import type { Lesson } from "./course";
import { GlossaryText } from "./Glossary";
import "./study.css";

export function StudyGuide({ lesson }: { lesson: Lesson }) {
  const study = findLessonStudy(lesson.id);
  if (!study) {
    return (
      <>
        <p><GlossaryText text={lesson.intro} /></p>
        <blockquote><GlossaryText text={lesson.example} /></blockquote>
      </>
    );
  }
  const [fundamentals, mechanics, diagram, example, walkthrough, takeaway] = study;
  const examples = examplesFor(lesson.id);
  const workshop = practicalStudyData[lesson.id];

  return (
    <div className="study-guide">
      <section>
        <h2><BookOpen aria-hidden="true" /> Как это работает</h2>
        <p><GlossaryText text={fundamentals} /></p>
        <p><GlossaryText text={mechanics} /></p>
      </section>
      <figure className="study-figure">
        <figcaption>Схема для примера</figcaption>
        <ol className="study-steps">
          {diagram.map((part, index) => {
            const [label, detail] = part.split("|");
            return (
              <li key={index + ":" + label}>
                <span className="study-marker" aria-hidden="true">{index + 1}</span>
                <strong>{label}</strong>
                <span className="study-detail">{detail}</span>
                {index < diagram.length - 1 && (
                  <span className="study-arrow" aria-hidden="true">
                    <ArrowRight className="study-right" />
                    <ArrowDown className="study-down" />
                  </span>
                )}
              </li>
            );
          })}
        </ol>
        {lesson.id === "cidr" && (
          <div className="study-subnet">
            <p>Последний октет IPv4 при маске /26</p>
            <ul aria-label="Четыре блока адресов">
              <li>0–63</li>
              <li className="study-selected-block"><strong>64–127</strong><span>Здесь .77</span></li>
              <li>128–191</li>
              <li>192–255</li>
            </ul>
          </div>
        )}
      </figure>
      <section>
        <h2>Разбор на примере</h2>
        <p><GlossaryText text={example} /></p>
        <p><GlossaryText text={walkthrough} /></p>
      </section>
      {examples && (
        <section>
          <h2>Ещё два примера</h2>
          <h3>Базовый случай</h3>
          <p>{examples[0]}</p>
          <h3>Случай со звёздочкой</h3>
          <p>{examples[1]}</p>
          <h3>Типичные ошибки</h3>
          <ul className="study-pitfalls">
            {examples[2].map((pitfall) => <li key={pitfall}>{pitfall}</li>)}
          </ul>
        </section>
      )}
      {lesson.id === "dns" && <section>
        <h2>Диагностика по ответу резолвера</h2>
        <p>Проверьте сначала точное имя и тип записи. В Linux с установленными DNS-утилитами запустите <code>dig example.org A</code>. В Windows запросите IPv6-адрес командой <code>nslookup -type=AAAA example.org</code>. Это два примера обычных DNS-запросов. Для сравнения результатов используйте один тип записи и один резолвер.</p>
        <p>У <code>dig</code> смотрите отдельно <code>status</code>, секцию ответа и строку <code>SERVER</code>. NXDOMAIN означает отсутствие имени. NOERROR с пустой секцией ответа может означать отсутствие записи запрошенного типа. SERVFAIL означает, что сервер не смог обработать запрос. Тайм-аут означает, что ответ не получен за время ожидания.</p>
        <h3>Если захват показывает только числовые поля</h3>
        <p>У обычных кодов ответа DNS RCODE занимает четыре младших бита поля FLAGS. В <code>0x8585</code> младшая шестнадцатеричная цифра равна 5. Это код REFUSED. Для диагностики вы встретите также 0 (NOERROR), 2 (SERVFAIL) и 3 (NXDOMAIN).</p>
        <p>Пример посложнее. Для имени A-запись отсутствует, но тот же сервер вернул AAAA. Если ответ на A содержит NOERROR и отрицательное подтверждение зоны, отсутствие IPv4-записи совместимо с существованием имени. Запишите оба запроса и их коды. При SERVFAIL повторите тот же запрос и сравните с журналом разрешённого резолвера, прежде чем делать вывод о причине.</p>
        <p className="study-source"><a className="action-link" href="https://www.rfc-editor.org/rfc/rfc1035.html#section-4.1.1">RFC 1035 · поля заголовка</a>{" · "}<a className="action-link" href="https://www.rfc-editor.org/rfc/rfc2308.html#section-2">RFC 2308 · отрицательные ответы</a></p>
      </section>}
      {lesson.id === "http" && <section>
        <h2>Проверка настоящих HTTP-ответов</h2>
        <p>Скачайте учебный сервер. Откройте папку с файлом и запустите <code>py http_lab.py</code> в Windows или <code>python3 http_lab.py</code> в Linux. Сервер слушает только 127.0.0.1. Если порт занят, добавьте <code>--port 0</code> и возьмите адрес из вывода.</p>
        <p>В другом терминале выполните <code>curl -i http://127.0.0.1:8765/health</code>. В PowerShell используйте <code>curl.exe</code>. Строка статуса идёт первой, пустая строка отделяет заголовки от тела. Сравните с <code>curl -I</code> для того же адреса. Эта команда отправит HEAD и покажет заголовки без тела.</p>
        <p>Самостоятельно запросите <code>/jobs/request</code> и <code>/jobs/result</code>. Для каждого ответа выпишите статус, X-Trace и состояние из тела. Объясните, в какой записи видно принятие запроса, а в какой готовность результата. Проверьте незнакомый путь и определите, что подтверждает его статус. Для разбора в браузере откройте локальный адрес и посмотрите вкладку Network после обновления страницы.</p>
        <p>Если браузер показывает ошибку соединения, проверьте, запущен ли процесс и совпадает ли порт. HTTP 404 подтверждает, что сервер ответил. Чтобы остановить сервер, нажмите Ctrl+C в терминале запуска.</p>
        <p className="study-source"><a download className="action-link" href={import.meta.env.BASE_URL + "labs/http_lab.py"}>Скачать учебный HTTP-сервер</a>{" · "}<a className="action-link" href="https://www.rfc-editor.org/rfc/rfc9110.html">RFC 9110 · методы и статусы HTTP</a></p>
      </section>}
      {workshop && <section>
        <h2>Разбор перед самостоятельной проверкой</h2>
        <p>{workshop.example}</p>
        <h3>Попробуйте сами</h3>
        <p>{workshop.exercise}</p>
        <p><strong>Что проверить.</strong> {workshop.check}</p>
        {workshop.local && <a className="action-link" href="#local-practice">{workshop.local}</a>}
      </section>}
      <p className="study-takeaway">
        <CheckCircle2 aria-hidden="true" />
        <span><strong>Что запомнить</strong>{takeaway}</span>
      </p>
    </div>
  );
}
