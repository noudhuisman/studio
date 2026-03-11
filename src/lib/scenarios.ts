
import scenarios from './predefined-scenarios.json';
import { GenerateMonthlyScenarioOutput } from '@/ai/flows/generate-monthly-scenario';
import { StoredMonthlyReport } from './types';

export const PREDEFINED_SCENARIOS: GenerateMonthlyScenarioOutput[] = scenarios;

/**
 * Selects a random scenario from the predefined list, with support for
 * prioritizing AFM or DNB questions based on performance and quotas.
 * Ensures no repeats by checking history and respects the max 2 questions per body limit.
 */
export function getRandomScenario(
    excludeHistory: StoredMonthlyReport[],
    preference: 'AFM' | 'DNB' | 'NONE' | 'STRICT_NO_QUESTIONS' = 'NONE'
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

    // 2. Filter pool based on question quotas (max 2 per regulator)
    const afmCount = excludeHistory.filter(h => h.afmFeedback?.includes('?')).length;
    const dnbCount = excludeHistory.filter(h => h.dnbFeedback?.includes('?')).length;

    // 3. Handle STRICT_NO_QUESTIONS (voor rondes 1, 2 en 3)
    if (preference === 'STRICT_NO_QUESTIONS') {
        const noQs = pool.filter(s => !s.afmFeedback?.includes('?') && !s.dnbFeedback?.includes('?'));
        if (noQs.length > 0) return noQs[Math.floor(Math.random() * noQs.length)];
        return pool[Math.floor(Math.random() * pool.length)]; // Fallback
    }

    // Filter out scenarios that would exceed the quota
    const validPool = pool.filter(s => {
        if (s.afmFeedback?.includes('?') && afmCount >= 2) return false;
        if (s.dnbFeedback?.includes('?') && dnbCount >= 2) return false;
        return true;
    });

    const selectionPool = validPool.length > 0 ? validPool : pool;

    // 4. Try to satisfy preference if it's a question
    if (preference === 'AFM' && afmCount < 2) {
        const afmQs = selectionPool.filter(s => s.afmFeedback?.includes('?'));
        if (afmQs.length > 0) return afmQs[Math.floor(Math.random() * afmQs.length)];
    } else if (preference === 'DNB' && dnbCount < 2) {
        const dnbQs = selectionPool.filter(s => s.dnbFeedback?.includes('?'));
        if (dnbQs.length > 0) return dnbQs[Math.floor(Math.random() * dnbQs.length)];
    } else if (preference === 'NONE') {
        // Prefer scenarios WITHOUT questions if we are doing fine
        const noQs = selectionPool.filter(s => !s.afmFeedback?.includes('?') && !s.dnbFeedback?.includes('?'));
        if (noQs.length > 0) return noQs[Math.floor(Math.random() * noQs.length)];
    }

    // Fallback: simple random from selection pool
    const randomIndex = Math.floor(Math.random() * selectionPool.length);
    return selectionPool[randomIndex];
}
