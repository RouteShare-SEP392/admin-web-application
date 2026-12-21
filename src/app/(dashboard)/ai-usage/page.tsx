import { Suspense } from 'react';
import { connection } from 'next/server';
import { Card, TableSkeleton } from '@/components/ui/misc';
import { AiUsageView } from './view';

async function AiUsageWithExchangeRate() {
  await connection();
  const rate = Number(process.env.AI_USAGE_USD_TO_VND);
  return <AiUsageView usdToVnd={Number.isFinite(rate) && rate > 0 ? rate : null} />;
}

export default function AiUsagePage() {
  return <Suspense fallback={<Card><TableSkeleton /></Card>}><AiUsageWithExchangeRate /></Suspense>;
}
