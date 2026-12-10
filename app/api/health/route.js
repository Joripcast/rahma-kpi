import { NextResponse } from 'next/server';
import { getRahmaRolloutPhase } from '../../../src/lib/canonical-rbac.js';

export async function GET() {
  return NextResponse.json({
    ok: true,
    app: 'RAHMA',
    phase: getRahmaRolloutPhase(),
    timestamp: new Date().toISOString()
  });
}
