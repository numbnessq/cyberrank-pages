import { ArrowDown, ArrowRight, BookOpen, CheckCircle2 } from "lucide-react";
import { findLessonStudy } from "./lessonStudy";
import { examplesFor } from "./studyExamples";
import type { Lesson } from "./course";
import "./study.css";

export function StudyGuide({ lesson }: { lesson: Lesson }) {
  const study = findLessonStudy(lesson.id);
  if (!study) {
    return (
      <>
        <p>{lesson.intro}</p>
        <blockquote>{lesson.example}</blockquote>
      </>
    );
  }
  const [fundamentals, mechanics, diagram, example, walkthrough, takeaway] = study;
  const examples = examplesFor(lesson.id);

  return (
    <div className="study-guide">
      <section>
        <h2><BookOpen aria-hidden="true" /> Как это работает</h2>
        <p>{fundamentals}</p>
        <p>{mechanics}</p>
      </section>
      <figure className="study-figure">
        <figcaption>Схема для примера</figcaption>
        <ol className="study-steps">
          {diagram.map((part, index) => {
            const [label, detail] = part.split("|");
            return (
              <li key={label}>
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
        <p>{example}</p>
        <p>{walkthrough}</p>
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
      <p className="study-takeaway">
        <CheckCircle2 aria-hidden="true" />
        <span><strong>Что запомнить</strong>{takeaway}</span>
      </p>
    </div>
  );
}
