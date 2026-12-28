import { Download, ExternalLink, Terminal } from "lucide-react";

/** Optional real HTTP practice; no network request until the learner opens their own localhost. */
export function HttpLocalPractice() {
  return (
    <aside className="rx-local-practice" aria-label="Реальная HTTP-практика">
      <div className="rx-local-heading"><Terminal size={20} aria-hidden="true"/><div>
        <p>Практика на компьютере · 10–15 минут</p>
        <h3>От модели к настоящему HTTP</h3>
      </div></div>
      <p>Запусти локальный сервис и самостоятельно свяжи три живых ответа: приём заявки, временный сбой и чтение результата. У новой попытки другие идентификаторы; проверка требует фактические заголовки и тело, а не запомненный текст.</p>
      <ol>
        <li><a href={import.meta.env.BASE_URL + "labs/http_lab.py"} download><Download size={16} aria-hidden="true"/> Скачать http_lab.py</a>. Нужен Python 3.10+.</li>
        <li>В терминале из папки загрузки: <code>python3 http_lab.py</code> (macOS/Linux) или <code>py http_lab.py</code> (Windows).</li>
        <li><a href="http://127.0.0.1:8765/training" target="_blank" rel="noopener noreferrer">Открыть свой локальный стенд <ExternalLink size={15} aria-hidden="true"/></a>. Если порт занят, добавь <code>--port 0</code> и открой адрес из терминала.</li>
      </ol>
      <p className="rx-local-note">Вкладка Network / Сеть или curl покажет реальные методы, статусы и заголовки. Только 127.0.0.1, вымышленные заявки, без передачи данных и OVR. Остановка сервера: Ctrl+C. На телефоне доступна обычная разминка выше.</p>
    </aside>
  );
}
