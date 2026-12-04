export async function downloadReference(id: string) {
  const { default: source } = await import("./ctf-reference.py?raw");
  const text = source.replaceAll("\r\n", "\n");
  const functions = text.match(/^def \w+\([^\n]*[\s\S]*?(?=^def |^TASKS =)/gm) ?? [];
  const fn = id.replaceAll("-", "_");
  const helpers: Record<string, string[]> = {
    delivery_evidence: ["dns_inventory"], identity_triage: ["process_chain", "timeline"],
  };
  const selected = [...(helpers[fn] ?? []), fn].map((name) =>
    functions.find((candidate) => candidate.startsWith("def " + name + "(")));
  if (selected.some((body) => !body)) return;
  const runner = text.slice(text.indexOf('if __name__ == "__main__":'));
  const file = [text.slice(0, text.indexOf("\ndef ")), ...selected,
    `TASKS = {${JSON.stringify(id)}: ${fn}}\n`, runner].join("\n\n");
  const url = URL.createObjectURL(new Blob([file], { type: "text/x-python;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "reference.py";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
