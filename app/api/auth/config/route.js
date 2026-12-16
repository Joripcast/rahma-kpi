import { jsonOk } from '../../../../src/lib/api-utils.js';
import { getRolloutConfig } from '../../../../src/lib/rollout-config.js';

export async function GET() {
  return jsonOk(
    getRolloutConfig(),
    200,
    { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' }
  );
}
