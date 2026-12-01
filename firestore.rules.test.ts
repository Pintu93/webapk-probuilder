/**
 * Firestore Security Rules Specification Tests (Dirty Dozen Adversarial Suite)
 * Validates that every Dirty Dozen payload violates the rules in firestore.rules.
 */
export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  authUid: string | null;
  emailVerified: boolean;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated profile read',
    operation: 'get',
    path: '/users/user_alpha',
    authUid: null,
    emailVerified: false,
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-user PII profile read',
    operation: 'get',
    path: '/users/user_alpha',
    authUid: 'user_bravo',
    emailVerified: true,
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Identity spoofing uid mismatch on create',
    operation: 'create',
    path: '/users/user_alpha',
    authUid: 'user_alpha',
    emailVerified: true,
    payload: { uid: 'user_bravo', callsign: 'SPOOF' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Ghost field injection on create',
    operation: 'create',
    path: '/users/user_alpha',
    authUid: 'user_alpha',
    emailVerified: true,
    payload: { uid: 'user_alpha', callsign: 'ALPHA', isAdmin: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Ghost field injection on update',
    operation: 'update',
    path: '/users/user_alpha',
    authUid: 'user_alpha',
    emailVerified: true,
    payload: { isVerified: true, role: 'admin' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Document ID poisoning exceeding 128 chars',
    operation: 'create',
    path: `/users/user_alpha/chronicles/${'A'.repeat(160)}`,
    authUid: 'user_alpha',
    emailVerified: true,
    payload: { uid: 'user_alpha', headline: 'Bad ID' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Unverified email write attempt',
    operation: 'create',
    path: '/users/user_alpha',
    authUid: 'user_alpha',
    emailVerified: false,
    payload: { uid: 'user_alpha', callsign: 'UNVERIFIED' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Invalid hero enum poisoning',
    operation: 'update',
    path: '/users/user_alpha',
    authUid: 'user_alpha',
    emailVerified: true,
    payload: { selectedHero: 'invalid_hero_class' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client timestamp forgery on create',
    operation: 'create',
    path: '/users/user_alpha',
    authUid: 'user_alpha',
    emailVerified: true,
    payload: { uid: 'user_alpha', createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Immortal createdAt mutation on update',
    operation: 'update',
    path: '/users/user_alpha',
    authUid: 'user_alpha',
    emailVerified: true,
    payload: { createdAt: '2026-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Orphaned chronicle write without parent user doc',
    operation: 'create',
    path: '/users/user_orphan/chronicles/chron_1',
    authUid: 'user_orphan',
    emailVerified: true,
    payload: { uid: 'user_orphan', headline: 'Orphan' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Resource exhaustion body > 2000 chars',
    operation: 'create',
    path: '/users/user_alpha/chronicles/chron_big',
    authUid: 'user_alpha',
    emailVerified: true,
    payload: { uid: 'user_alpha', body: 'X'.repeat(2500) },
    expectedResult: 'PERMISSION_DENIED',
  },
];
