/**
 * Canonical GSI Role Matrix & Phase 4 Rollout Gate (RAHMA)
 */

export const CANONICAL_ROLES = [
  'SYSTEM_ADMIN',
  'EXECUTIVE_BOD',
  'HC_OFFICER',
  'DIVISION_MENTOR',
  'DIV_STAFF',
  'INTERN'
];

export const DIVISION_CODES = ['OPS', 'COM', 'FIN', 'HCGA', 'ITDT'];

export function getRahmaRolloutPhase() {
  const raw = process.env.RAHMA_ROLLOUT_PHASE ?? '1';
  const parsed = Number.parseInt(String(raw), 10);
  return Number.isFinite(parsed) ? parsed : 1;
}

export function isPhase4Enabled() {
  return getRahmaRolloutPhase() >= 4;
}

export function normalizeDivisionCode(divisionCode) {
  if (!divisionCode) return null;
  const upper = String(divisionCode).trim().toUpperCase();
  return DIVISION_CODES.includes(upper) ? upper : null;
}

/**
 * Map canonical_role + division_code -> RAHMA local role & department code
 */
export function mapCanonicalToRahmaRole(canonicalRole, divisionCode = null) {
  const div = normalizeDivisionCode(divisionCode);
  switch (canonicalRole) {
    case 'SYSTEM_ADMIN':
      return { role: 'CPMD_ADMIN', departmentCode: div };
    case 'EXECUTIVE_BOD':
      return { role: 'EXECUTIVE', departmentCode: div };
    case 'HC_OFFICER':
      return { role: 'DIV_LEADER', departmentCode: div || 'HCGA' };
    case 'DIVISION_MENTOR':
      return { role: 'DIV_LEADER', departmentCode: div || 'ITDT' };
    case 'DIV_STAFF':
      return { role: 'DIV_LEADER', departmentCode: div || 'OPS' };
    case 'INTERN':
      return { role: 'INTERN_READONLY', departmentCode: div };
    default:
      return { role: 'INTERN_READONLY', departmentCode: div };
  }
}

/**
 * Derive canonical_role from RAHMA local role
 */
export function mapRahmaRoleToCanonical(localRole, departmentCode = null) {
  const div = normalizeDivisionCode(departmentCode);
  if (localRole === 'CPMD_ADMIN') return 'SYSTEM_ADMIN';
  if (localRole === 'EXECUTIVE') return 'EXECUTIVE_BOD';
  if (localRole === 'INTERN_READONLY') return 'INTERN';
  if (localRole === 'DIV_LEADER') {
    if (div === 'HCGA') return 'HC_OFFICER';
    return 'DIV_STAFF';
  }
  return 'DIV_STAFF';
}

/**
 * Return local role labels across all 3 GSI Fleet apps for a canonicalRole
 */
export function getFleetRolesForCanonical(canonicalRole) {
  const rahma = mapCanonicalToRahmaRole(canonicalRole).role;
  const prestonMap = {
    SYSTEM_ADMIN: 'ADMIN',
    EXECUTIVE_BOD: 'HR_MANAGER',
    HC_OFFICER: 'HRD',
    DIVISION_MENTOR: 'MENTOR',
    DIV_STAFF: 'EMPLOYEE',
    INTERN: 'INTERN'
  };
  const derbyMap = {
    SYSTEM_ADMIN: 'SUPER_ADMIN',
    EXECUTIVE_BOD: 'HC_ADMIN',
    HC_OFFICER: 'HC_ADMIN',
    DIVISION_MENTOR: 'MENTOR',
    DIV_STAFF: 'DIV_STAFF',
    INTERN: 'INTERN'
  };
  return {
    RAHMA: rahma,
    PRESTON: prestonMap[canonicalRole] || 'INTERN',
    DERBY: derbyMap[canonicalRole] || 'INTERN'
  };
}
