export function getRolloutConfig() {
  const isProduction = process.env.NODE_ENV === 'production';
  const allowPublicSignup = !isProduction || process.env.RAHMA_ALLOW_PUBLIC_SIGNUP === 'true';
  const showDemoCredentials = !isProduction && process.env.RAHMA_HIDE_DEMO_LOGIN !== 'true';

  const parsedPhase = Number.parseInt(process.env.RAHMA_ROLLOUT_PHASE || '1', 10);
  const rolloutPhase = Number.isInteger(parsedPhase)
    ? Math.min(3, Math.max(1, parsedPhase))
    : 1;

  const features = {
    executiveDashboard: rolloutPhase >= 1,
    smartExcel: rolloutPhase >= 1,
    kpiCatalog: rolloutPhase >= 1,
    pdfExport: rolloutPhase >= 1,
    multiDivisionOnboarding: rolloutPhase >= 2,
    carryOverTracker: rolloutPhase >= 2,
    divisionComparison: rolloutPhase >= 2,
    bodSupportHub: rolloutPhase >= 3,
    periodLock: rolloutPhase >= 3,
    hexAttributeStudio: rolloutPhase >= 3,
    jsonBackup: rolloutPhase >= 3
  };

  return {
    isProduction,
    allowPublicSignup,
    showDemoCredentials,
    rolloutPhase,
    features
  };
}
