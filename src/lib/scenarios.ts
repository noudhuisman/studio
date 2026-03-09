
import scenarios from './predefined-scenarios.json';
import { GenerateMonthlyScenarioOutput } from '@/ai/flows/generate-monthly-scenario';
import { StoredMonthlyReport } from './types';

export const PREDEFINED_SCENARIOS: GenerateMonthlyScenarioOutput[] = scenarios;

/**
 * Selects a random scenario from the predefined list, with support for
 * prioritizing AFM or DNB questions based on performance.
 * Ensures no repeats by checking history and avoids picking the same 
 * scenario twice in a row if the pool resets.
 */
export function getRandomScenario(
    excludeHistory: StoredMonthlyReport[],
    preference: 'AFM' | 'DNB' | 'NONE' = 'NONE'
): GenerateMonthlyScenarioOutput {
    // 1. Filter out scenarios already used in this session
    const availableScenarios = PREDEFINED_SCENARIOS.filter(s => 
        !excludeHistory.some(h => h.eventDescription === s.eventDescription)
    );
    
    // If all unique scenarios are used, pick from the full list but exclude the very last one
    let pool = availableScenarios;
    if (pool.length === 0) {
        const lastUsedDesc = excludeHistory.length > 0 ? excludeHistory[excludeHistory.length - 1].eventDescription : null;
        pool = PREDEFINED_SCENARIOS.filter(s => s.eventDescription !== lastUsedDesc);
    }

    // 2. Try to satisfy preference if it's a question
    if (preference === 'AFM') {
        const afmQs = pool.filter(s => s.afmFeedback?.includes('?'));
        if (afmQs.length > 0) return afmQs[Math.floor(Math.random() * afmQs.length)];
    } else if (preference === 'DNB') {
        const dnbQs = pool.filter(s => s.dnbFeedback?.includes('?'));
        if (dnbQs.length > 0) return dnbQs[Math.floor(Math.random() * dnbQs.length)];
    } else if (preference === 'NONE') {
        // Prefer scenarios WITHOUT questions if we are doing fine
        const noQs = pool.filter(s => !s.afmFeedback?.includes('?') && !s.dnbFeedback?.includes('?'));
        if (noQs.length > 0) return noQs[Math.floor(Math.random() * noQs.length)];
    }

    // Fallback: simple random from current pool
    const randomIndex = Math.floor(Math.random() * pool.length);
    return pool[randomIndex];
}
