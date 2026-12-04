#!/usr/bin/env bash
set -eu

folder=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT

verify() {
  local name=$1
  local input=$2
  local expected=$3
  if ! bash "$folder/summarize.sh" "$input" > "$scratch/actual"; then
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

verify 'учебный журнал' "$folder/auth.tsv" $'iris\t2\nmax\t1\n'

printf 'T\tzoya\tdenied\nT\tana\tdenied\nT\tzoya\tdenied\nT\tana\tdenied\tлишнее\n' > "$scratch/new data.tsv"
verify 'новый журнал и путь с пробелом' "$scratch/new data.tsv" $'ana\t1\nzoya\t2\n'

printf 'T\tana\tok\nT\tzoya\tdenied_review\n' > "$scratch/clean.tsv"
verify 'журнал без отказов' "$scratch/clean.tsv" ''
