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

export const DIVISION_CODES = ['DS', 'FAT', 'HCGA', 'MKT', 'MS', 'PS', 'SCS'];
const LEGACY_DIVISION_CODES = ['OPS', 'COM', 'FIN', 'ITDT'];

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
  if (DIVISION_CODES.includes(upper) || LEGACY_DIVISION_CODES.includes(upper)) {
    return upper;
  }
  return null;
}

/**
 * Map canonical_role + division_code -> RAHMA local role & department code
 */
export function mapCanonicalToRahmaRole(canonicalRole, divisionCode = null) {
  const div = normalizeDivisionCode(divisionCode);
  switch (canonicalRole) {
    case 'SYSTEM_ADMIN':
      return { role: 'SUPER_ADMIN', departmentCode: div };
    case 'EXECUTIVE_BOD':
      return { role: 'EXECUTIVE', departmentCode: div };
    case 'HC_OFFICER':
      return { role: 'DIV_LEADER', departmentCode: div || 'HCGA' };
    case 'DIVISION_MENTOR':
      return { role: 'MENTOR', departmentCode: div || 'DS' };
    case 'DIV_STAFF':
      return { role: 'DIV_STAFF', departmentCode: div || 'DS' };
    case 'INTERN':
      return { role: 'INTERN_READONLY', departmentCode: div };
    default:
      return { role: 'INTERN_READONLY', departmentCode: div };
  }
}

/**
 * Derive canonical_role from RAHMA local role
 */
export function mapRahmaRoleToCanonical(localRole) {
  if (localRole === 'SUPER_ADMIN') return 'SYSTEM_ADMIN';
  if (localRole === 'CPMD_ADMIN') return 'HC_OFFICER';
  if (localRole === 'EXECUTIVE') return 'EXECUTIVE_BOD';
  if (localRole === 'DIV_LEADER') return 'HC_OFFICER';
  if (localRole === 'MENTOR') return 'DIVISION_MENTOR';
  if (localRole === 'DIV_STAFF') return 'DIV_STAFF';
  if (localRole === 'INTERN_READONLY') return 'INTERN';
  return 'DIV_STAFF';
}

/**
 * Return local role labels across all 3 GSI Fleet apps for a canonicalRole
 */
export function getFleetRolesForCanonical(canonicalRole) {
  const rahma = mapCanonicalToRahmaRole(canonicalRole).role;
  const prestonMap = {
    SYSTEM_ADMIN: 'ADMIN',
    EXECUTIVE_BOD: 'BOD',
    HC_OFFICER: 'HR_MANAGER',
    DIVISION_MENTOR: 'MENTOR',
    DIV_STAFF: 'EMPLOYEE',
    INTERN: 'INTERN'
  };
  const derbyMap = {
    SYSTEM_ADMIN: 'SUPER_ADMIN',
    EXECUTIVE_BOD: 'BOD',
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
