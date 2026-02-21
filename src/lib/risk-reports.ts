import reports from './predefined-risk-reports.json';

export function getRandomRiskReport(): string {
  const randomIndex = Math.floor(Math.random() * reports.length);
  return reports[randomIndex].report;
}
