import { config } from 'dotenv';
config();

import '@/ai/flows/generate-initial-fund-setup-report.ts';
import '@/ai/flows/generate-monthly-scenario.ts';
import '@/ai/flows/handle-regulatory-interaction.ts';