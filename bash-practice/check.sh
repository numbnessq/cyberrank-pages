#!/usr/bin/env bash
set -eu

folder=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
task=${1:-summary}
case "$task" in
  summary)
    command=(bash "$folder/summarize.sh")
    review='Разбор: проверяйте число TSV-полей и точное значение третьего поля. Считайте по полному имени, включая пробелы, и сортируйте в LC_ALL=C.'
    ;;
  grep)
    command=(bash "$folder/tasks.sh" "$task")
    review='Разбор: grep по слову ERROR годится для предварительного отбора. awk должен проверить ровно четыре поля и значение третьего поля. Сохраняйте сообщение целиком.'
    ;;
  permissions)
    command=(bash "$folder/tasks.sh" "$task")
    review='Разбор: последняя восьмеричная цифра описывает права остальных. Бит записи присутствует в 2, 3, 6 и 7. Сначала проверьте формат режима и выведите весь путь.'
    ;;
  processes)
    command=(bash "$folder/tasks.sh" "$task")
    review='Разбор: прямого потомка определяет точное значение PPID во втором поле. Совпадение с PID в другом поле и родство через промежуточный процесс не подходят.'
    ;;
  *)
    printf 'Использование: bash check.sh [summary|grep|permissions|processes]\n' >&2
    exit 2
    ;;
esac

scratch=$(mktemp -d)
finish() {
  local result=$?
  printf '%s\n' "$review"
  rm -f -- "$scratch/actual" "$scratch/expected" "$scratch/new data.tsv" "$scratch/clean.tsv" "$scratch/generated.tsv"
  rmdir -- "$scratch"
  return "$result"
}
trap finish EXIT

verify() {
  local name=$1
  local input=$2
  local expected=$3
  if ! "${command[@]}" "$input" > "$scratch/actual"; then
    printf 'Ошибка запуска — %s\n' "$name" >&2
    return 1
  fi
  printf '%s' "$expected" > "$scratch/expected"
  if ! diff -u "$scratch/expected" "$scratch/actual"; then
    printf 'Вывод отличается — %s\n' "$name" >&2
    return 1
  fi
  printf 'Готово — %s\n' "$name"
}

token=${RANDOM}_${RANDOM}
sample="$scratch/new data.tsv"
generated="$scratch/generated.tsv"
case "$task" in
  summary)
    verify 'учебный журнал' "$folder/auth.tsv" $'iris\t2\nmax\t1\n'
    printf 'T\tzoya\tdenied\nT\tana\tdenied\nT\tzoya\tdenied\nT\tana\tdenied\tлишнее\n' > "$sample"
    verify 'новый журнал и путь с пробелом' "$sample" $'ana\t1\nzoya\t2\n'
    printf 'T\tana\tok\nT\tzoya\tdenied_review\n' > "$scratch/clean.tsv"
    verify 'журнал без отказов' "$scratch/clean.tsv" ''
    for (( round = 1; round <= 3; round++ )); do
      account="ops team [юг] \\$token-$round"
      count=$((2 + RANDOM % 5))
      printf 'T\t-batch\tdenied\nT\t%s\tok\n' "$account" > "$generated"
      for (( index = 0; index < count; index++ )); do
        printf 'T\t%s\tdenied\n' "$account" >> "$generated"
      done
      verify "сгенерированный набор $round со спецсимволами" "$generated" "$(printf '%s\t1\n%s\t%d' '-batch' "$account" "$count")"$'\n'
    done
    ;;
  grep)
    printf 'T\tapi\tERROR\ttimeout\nT\tapi\tINFO\tERROR mentioned\nT\tjob\tERROR_REVIEW\tpending\n' > "$sample"
    verify 'точное совпадение уровня' "$sample" $'api\ttimeout\n'
    message="строка [журнал] \\$token"
    printf 'T\tworker\tERROR\t%s\nT\tapi\tERROR\tbad\textra\n' "$message" > "$generated"
    verify 'сгенерированное сообщение и лишнее поле' "$generated" "$(printf 'worker\t%s' "$message")"$'\n'
    ;;
  permissions)
    printf '644\tprotected.txt\n643\tshared name.txt\n7777\tbad mode\n689\tinvalid\n' > "$sample"
    verify 'восьмеричные права и строгий формат' "$sample" $'shared name.txt\n'
    target="папка/[file] \\$token"
    printf '602\t%s\n660\tgroup only\n607\t-second\n' "$target" > "$generated"
    verify 'сгенерированные имена путей' "$generated" "$target"$'\n-second\n'
    ;;
  processes)
    printf '21\t1\tworker one\n30\t21\tgrandchild\n66\t10\tother\n' > "$sample"
    verify 'прямой потомок и похожий PPID' "$sample" $'21\tworker one\n'
    pid=$((100 + RANDOM))
    process="обработчик [A] \\$token"
    printf '%s\t1\t%s\n%s\t%s\tnested\ninvalid\t1\tbad PID\n' "$pid" "$process" "$((pid + 1))" "$pid" > "$generated"
    verify 'сгенерированные PID и имя процесса' "$generated" "$(printf '%s\t%s' "$pid" "$process")"$'\n'
    ;;
esac
