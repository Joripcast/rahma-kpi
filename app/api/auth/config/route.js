import { jsonOk } from '../../../../src/lib/api-utils.js';

export async function GET() {
  const isProduction = process.env.NODE_ENV === 'production';
  const allowPublicSignup = !isProduction || process.env.RAHMA_ALLOW_PUBLIC_SIGNUP === 'true';
  const showDemoCredentials = !isProduction && process.env.RAHMA_HIDE_DEMO_LOGIN !== 'true';

  return jsonOk({
    isProduction,
    allowPublicSignup,
    showDemoCredentials
  });
}
