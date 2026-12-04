#!/usr/bin/env bash

if (( $# != 2 )); then
  printf 'Использование: bash tasks.sh <grep|permissions|processes> <файл.tsv>\n' >&2
  exit 2
fi

task=$1
input=$2
if [[ ! -f "$input" || ! -r "$input" ]]; then
  printf 'Не удалось прочитать файл: %s\n' "$input" >&2
  exit 2
fi

case "$task" in
  grep)
    # TSV: время, сервис, уровень, сообщение.
    # Выведите сервис и сообщение через TAB только для уровня ERROR.
    ;;
  permissions)
    # TSV: режим из трёх восьмеричных цифр и путь.
    # Выведите пути, для которых право записи есть у остальных пользователей.
    ;;
  processes)
    # TSV: PID, PPID, имя процесса. Выведите PID и имя прямых потомков PID 1.
    ;;
  *)
    printf 'Неизвестное задание: %s\n' "$task" >&2
    exit 2
    ;;
esac

printf 'Допишите выбранную ветку в tasks.sh.\n' >&2
exit 1
