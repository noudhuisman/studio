import scenarios from './predefined-scenarios.json';
import { GenerateMonthlyScenarioOutput } from '@/ai/flows/generate-monthly-scenario';

export const PREDEFINED_SCENARIOS: GenerateMonthlyScenarioOutput[] = scenarios;

export function getRandomScenario(excludeHistory: GenerateMonthlyScenarioOutput[]): GenerateMonthlyScenarioOutput {
    const availableScenarios = PREDEFINED_SCENARIOS.filter(s => !excludeHistory.some(h => h.eventDescription === s.eventDescription));
    
    if (availableScenarios.length === 0) {
        // If all scenarios have been used, just return a random one from the full list
        const randomIndex = Math.floor(Math.random() * PREDEFINED_SCENARIOS.length);
        return PREDEFINED_SCENARIOS[randomIndex];
    }

    const randomIndex = Math.floor(Math.random() * availableScenarios.length);
    return availableScenarios[randomIndex];
}
