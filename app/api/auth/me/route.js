import { getAuthenticatedUser } from '../../../../src/lib/auth.js';
import { jsonOk, handleRouteError } from '../../../../src/lib/api-utils.js';

export async function GET(req) {
  try {
    const currentUser = await getAuthenticatedUser(req);
    if (!currentUser) {
      return jsonOk({ authenticated: false, user: null });
    }
    return jsonOk({ authenticated: true, user: currentUser });
  } catch (err) {
    return handleRouteError(err);
  }
}
