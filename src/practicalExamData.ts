type Case = readonly [answer: string, evidence: string, explanation: string];
type PracticalTopic = { prompt: string; label: string; format: string; cases: readonly [Case, Case] };

export const practicalExamData: Readonly<Partial<Record<string, PracticalTopic>>> = {
  linux: {
    prompt: "Восстановите абсолютный путь к файлу после перехода.", label: "Абсолютный путь", format: "Введите путь от корня.",
    cases: [
      ["/srv/logs/today.log", "pwd → /srv/app\ncd ../logs\ncat ./today.log", "Один .. поднимает из /srv/app в /srv, потом оболочка выбирает logs."],
      ["/home/shared/notes.txt", "pwd → /home/lea/work\ncd ../../shared\ncat ./notes.txt", "Два перехода .. дают /home, откуда выбирается shared."],
    ],
  },
  rights: {
    prompt: "Вычислите восьмеричный режим по требованиям к обычному файлу.", label: "Режим файла", format: "Введите три восьмеричные цифры.",
    cases: [
      ["640", "Владелец: чтение, запись\nГруппа: чтение\nОстальные: без прав", "4 + 2 дают 6 для владельца, 4 для группы и 0 для остальных."],
      ["600", "Владелец: чтение, запись\nГруппа: без прав\nОстальные: без прав", "У владельца установлены биты чтения и записи. Две оставшиеся тройки пусты."],
    ],
  },
  json: {
    prompt: "Найдите запись, которая нарушает схему. Учитывайте типы и диапазон.", label: "ID некорректной записи", format: "Введите только ID.",
    cases: [
      ["J16", 'Схема: attempts — целое 0…6, active — boolean\n{"id":"J15","attempts":6,"active":false}\n{"id":"J16","attempts":2,"active":"true"}\n{"id":"J18","attempts":0,"active":true}', "В J16 значение active содержит строку. Кавычки имеют значение для типа."],
      ["J23", 'Схема: attempts — целое 0…6, active — boolean\n{"id":"J22","attempts":1,"active":true}\n{"id":"J23","attempts":7,"active":true}\n{"id":"J24","attempts":3,"active":false}', "В J23 число имеет нужный тип, но оно выходит за допустимую границу."],
    ],
  },
  events: {
    prompt: "Найдите ID запроса в зоне, для которой API вернул ошибку и обработчик записал тайм-аут.", label: "ID запроса", format: "Введите только ID.",
    cases: [
      ["Q82", "gateway zone=east id=Q81 status=504\ngateway zone=west id=Q82 status=504\nworker zone=west id=Q81 result=timeout\nworker zone=west id=Q82 result=timeout", "Совпадение ID в разных зонах недостаточно. Пара west и Q82 есть на обоих этапах."],
      ["Q90", "gateway zone=south id=Q90 status=504\ngateway zone=south id=Q91 status=200\nworker zone=south id=Q90 result=timeout\nworker zone=north id=Q91 result=timeout", "Совпадают зона south, ID Q90 и оба требуемых исхода."],
    ],
  },
  "def-detection": {
    prompt: "Вычислите recall детекта по результатам разметки.", label: "Recall в процентах", format: "Введите целое число без знака процента.",
    cases: [
      ["75", "В выборке 20 целевых событий. Правило подняло 18 сигналов. Из них 15 соответствуют целевым событиям.", "Recall = 15/20 × 100 = 75. Для precision знаменателем были бы 18 сигналов."],
      ["40", "В выборке 25 целевых событий. Правило подняло 12 сигналов. Из них 10 соответствуют целевым событиям.", "Recall = 10/25 × 100 = 40. Два лишних сигнала влияют на precision."],
    ],
  },
  "sys-restore": {
    prompt: "Посчитайте фактическую потерю изменений в минутах.", label: "Минуты потери", format: "Введите целое число.",
    cases: [
      ["22", "Сбой: 14:31\nПоследняя запись в восстановленных данных: 14:09\nСервис отвечает: 15:02", "Интервал потери — от отметки восстановленных данных до сбоя. 14:31 − 14:09 = 22."],
      ["53", "Сбой: 16:00\nПоследняя запись в восстановленных данных: 15:07\nСервис отвечает: 16:40", "16:00 − 15:07 = 53. Время готовности сервиса относится к другой метрике."],
    ],
  },
  "owasp-a08": {
    prompt: "Найдите ID файла, для которого совпадает проверенная контрольная сумма и подтверждено доверие к подписи.", label: "ID файла", format: "Введите только ID.",
    cases: [
      ["P32", "P31 digest=match signing_key=untrusted\nP32 digest=match signing_key=trusted signature=valid\nP33 digest=mismatch signing_key=trusted signature=valid", "Для P32 одновременно выполняются все условия. У P33 совпадения содержимого нет."],
      ["P42", "P40 digest=match signing_key=trusted signature=invalid\nP41 digest=mismatch signing_key=trusted signature=valid\nP42 digest=match signing_key=trusted signature=valid", "Только P42 совпадает с манифестом и имеет действительную подпись доверенного ключа."],
    ],
  },
  "owasp-a10": {
    prompt: "Найдите ID операции, у которой один повтор создал второй результат.", label: "ID операции", format: "Введите только ID.",
    cases: [
      ["O27", "O25 attempt=1 outcome=rowA\nO25 attempt=2 outcome=rowA\nO27 attempt=1 outcome=rowB\nO27 attempt=2 outcome=rowC", "Под одним ID O27 появились два разных результата. Для O25 повтор вернул исходную запись."],
      ["O36", "O34 attempt=1 outcome=rowY\nO34 attempt=2 outcome=rowY\nO36 attempt=1 outcome=rowA\nO36 attempt=2 outcome=rowZ", "O36 нарушает ожидаемое правило идемпотентности: повтор создал независимую запись."],
    ],
  },
  "dev-trust-ci": {
    prompt: "Найдите ID публикации, содержимое которой отличается от проверенного файла того же коммита.", label: "ID публикации", format: "Введите только ID.",
    cases: [
      ["B42", "CI commit=c12 digest=4acb\nCI commit=c18 digest=92ed\nB42 commit=c12 digest=71cc\nB43 commit=c18 digest=92ed", "У B42 совпал коммит c12, но публикация и проверка указывают на разные digest. Здесь показаны короткие учебные значения."],
      ["B53", "CI commit=c21 digest=314e\nCI commit=c22 digest=591d\nB52 commit=c21 digest=314e\nB53 commit=c22 digest=591f", "Для c22 номера сборок связаны, но digest расходятся. Реальную приёмку проводят по полному значению."],
    ],
  },
  "cv-privacy": {
    prompt: "Найдите ID записи, которая превысила срок хранения, но по-прежнему присутствует без исключения.", label: "ID записи", format: "Введите только ID.",
    cases: [
      ["D15", "Политика: удалить после 30 дней, если нет hold.\nD13 age=30 stored=yes hold=no\nD14 age=33 stored=yes hold=yes\nD15 age=31 stored=yes hold=no", "D15 старше порога и не имеет исключения. D14 удерживается по согласованному исключению."],
      ["D32", "Политика: удалить после 90 дней, если нет hold.\nD31 age=91 stored=no hold=no\nD32 age=94 stored=yes hold=no\nD33 age=90 stored=yes hold=no", "D32 осталось в хранилище после порога без исключения. D31 уже удалено."],
    ],
  },
  "attack-detect": {
    prompt: "Назовите ID целевого события, которое датчик доставил, но правило пропустило.", label: "ID события", format: "Введите только ID.",
    cases: [
      ["E22", "E20 label=benign collected=true alert=true\nE21 label=target collected=false alert=false\nE22 label=target collected=true alert=false", "E22 было доступно правилу и не вызвало сигнал. Для E21 сначала нужно восстановить телеметрию."],
      ["E38", "E36 label=target collected=true alert=true\nE37 label=benign collected=true alert=false\nE38 label=target collected=true alert=false", "E38 — пропуск целевого события при наличии данных. E37 является штатным отрицательным результатом."],
    ],
  },
};
