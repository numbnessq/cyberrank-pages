import { foundationScenarios } from "./scenarioFoundations.ts";
import { securityScenarios } from "./scenarioSecurity.ts";
import { careerScenarios } from "./scenarioCareers.ts";
import { attackScenarios } from "./scenarioAttack.ts";
import type { AssessmentScenarios } from "./scenarioAssessment.ts";

export const scenarioBanks: Readonly<Partial<Record<string, AssessmentScenarios>>> = {
  ...foundationScenarios,
  ...securityScenarios,
  ...careerScenarios,
  ...attackScenarios,
};
