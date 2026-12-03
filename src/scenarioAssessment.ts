export type ScenarioGroup = readonly [
  question: string,
  options: readonly [string, string, string, string],
  cases: readonly [string, string, string],
];

export type AssessmentScenarios = readonly [diagnostic: ScenarioGroup, exam: ScenarioGroup];
export type ScenarioProbe = { prompt: string; choices: string[]; key: number; why: string };

export function scenarioProbes([question, options, cases]: ScenarioGroup): ScenarioProbe[] {
  return cases.map((detail, key) => ({
    prompt: detail + " " + question,
    choices: [...options],
    key,
    why: "Разбор этого случая: " + options[key] + ".",
  }));
}
