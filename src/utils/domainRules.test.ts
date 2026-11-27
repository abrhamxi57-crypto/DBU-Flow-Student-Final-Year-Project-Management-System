import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAdvisorWorkload,
  computeWeightedEvaluationScore,
  evaluatePlagiarismStatus,
  sanitizeDefenseForRole,
  validateDefenseSchedule,
  validateDocumentUpload,
  validateStatusTransition,
  validateSupervisionMeeting,
  validateTeamSize,
} from './domainRules';

test('BR-01: enforces team size strictly between 3 and 4 unique students', () => {
  assert.equal(validateTeamSize([1, 2]).valid, false);
  assert.equal(validateTeamSize([1, 2, 3]).valid, true);
  assert.equal(validateTeamSize([1, 2, 3, 4]).valid, true);
  assert.equal(validateTeamSize([1, 2, 3, 4, 5]).valid, false);
  assert.equal(validateTeamSize([1, 2, 2]).valid, false);
});

test('BR-04: calculates configurable advisor workload from teaching hours and supervised teams', () => {
  const nominal = calculateAdvisorWorkload(9, 2, 4);
  assert.equal(nominal.supervisionCreditHours, 3);
  assert.equal(nominal.totalCreditHours, 12);
  assert.equal(nominal.isOverloaded, false);
  assert.equal(nominal.remainingTeamSlots, 2);

  const overloaded = calculateAdvisorWorkload(12, 3, 4);
  assert.equal(overloaded.totalCreditHours, 16.5);
  assert.equal(overloaded.isOverloaded, true);
});

test('BR-05: restricts supervision meetings to Monday–Friday with configurable 30-min guidance', () => {
  // 2026-11-25 is Wednesday
  const wed30 = validateSupervisionMeeting('2026-11-25', 30);
  assert.equal(wed30.valid, true);
  assert.equal(wed30.warning, undefined);

  // Non-30 min allowed with warning unless strict policy enabled
  const wed45 = validateSupervisionMeeting('2026-11-25', 45, false);
  assert.equal(wed45.valid, true);
  assert.ok(wed45.warning);

  const wed45Strict = validateSupervisionMeeting('2026-11-25', 45, true);
  assert.equal(wed45Strict.valid, false);

  // 2026-11-28 is Saturday
  const sat = validateSupervisionMeeting('2026-11-28', 30);
  assert.equal(sat.valid, false);
});

test('BR-06: strips examiner identities for STUDENT viewers prior to defense', () => {
  const defense = {
    id: 10,
    projectId: 1,
    defenseDate: '2026-12-10',
    startTime: '10:00',
    endTime: '11:00',
    mode: 'IN_PERSON' as const,
    roomCode: 'ENG-301',
    building: 'Engineering Hall',
    status: 'SCHEDULED',
    examiners: [
      { examinerId: 5, fullName: 'Dr. Amara Okafor', email: 'examiner.okafor@meridian.edu' },
    ],
  };

  const forStudent = sanitizeDefenseForRole(defense, 'STUDENT', false);
  assert.deepEqual(forStudent.examiners, []);
  assert.ok(forStudent.examinerVisibilityNotice?.includes('BR-06'));

  const forHead = sanitizeDefenseForRole(defense, 'DEPARTMENT_HEAD', false);
  assert.equal(forHead.examiners?.length, 1);
  assert.equal(forHead.examiners?.[0].fullName, 'Dr. Amara Okafor');
});

test('BR-08, BR-10 & Section 18: detects room and examiner scheduling conflicts and enforces qualification', () => {
  const existing = [
    {
      id: 1,
      projectId: 101,
      defenseDate: '2026-12-12',
      startTime: '10:00',
      endTime: '11:00',
      mode: 'IN_PERSON' as const,
      roomId: 1,
      examinerIds: [7],
      status: 'SCHEDULED',
    },
  ];

  // Room conflict: Room 1 overlapping 10:30–11:30
  const roomConflict = validateDefenseSchedule(
    {
      projectId: 102,
      defenseDate: '2026-12-12',
      startTime: '10:30',
      endTime: '11:30',
      mode: 'IN_PERSON',
      roomId: 1,
      examinerIds: [8],
    },
    existing,
    'QUALIFIED'
  );
  assert.equal(roomConflict.valid, false);
  assert.ok(roomConflict.conflicts.some((c) => c.includes('Room scheduling conflict')));

  // Examiner conflict across online defense at overlapping time
  const examinerConflict = validateDefenseSchedule(
    {
      projectId: 103,
      defenseDate: '2026-12-12',
      startTime: '10:15',
      endTime: '11:15',
      mode: 'ONLINE',
      onlineMeetingLink: 'https://meet.meridian.edu/defense-103',
      examinerIds: [7],
    },
    existing,
    'QUALIFIED'
  );
  assert.equal(examinerConflict.valid, false);
  assert.ok(examinerConflict.conflicts.some((c) => c.includes('Examiner scheduling conflict')));

  // Unqualified project blocked
  const unqualified = validateDefenseSchedule(
    {
      projectId: 104,
      defenseDate: '2026-12-12',
      startTime: '13:00',
      endTime: '14:00',
      mode: 'IN_PERSON',
      roomId: 1,
      examinerIds: [8],
    },
    existing,
    'NOT_QUALIFIED'
  );
  assert.equal(unqualified.valid, false);
  assert.ok(unqualified.conflicts.some((c) => c.includes('BR-08')));

  // Valid non-overlapping slot passes
  const cleanSlot = validateDefenseSchedule(
    {
      projectId: 105,
      defenseDate: '2026-12-12',
      startTime: '11:00',
      endTime: '12:00',
      mode: 'IN_PERSON',
      roomId: 1,
      examinerIds: [7],
    },
    existing,
    'QUALIFIED'
  );
  assert.equal(cleanSlot.valid, true);
});

test('Section 8: validates legal vs illegal project status workflow transitions', () => {
  assert.equal(validateStatusTransition('PROPOSAL_REJECTED', 'PROPOSAL_SUBMITTED').valid, true);
  assert.equal(validateStatusTransition('TEAM_FORMATION', 'DEFENSE_SCHEDULED').valid, false);
  assert.equal(validateStatusTransition('QUALIFIED_FOR_DEFENSE', 'DEFENSE_SCHEDULED').valid, true);
});

test('BR-09, Section 11 & Evaluation: plagiarism thresholds, file types, and weighted scores', () => {
  assert.equal(evaluatePlagiarismStatus(11, 20), 'PASSED');
  assert.equal(evaluatePlagiarismStatus(18, 20), 'REVIEW_REQUIRED');
  assert.equal(evaluatePlagiarismStatus(28, 20), 'FAILED');

  assert.equal(validateDocumentUpload('Final_Report_v2.pdf', 1024 * 500).valid, true);
  assert.equal(validateDocumentUpload('malware.exe', 1024).valid, false);
  assert.equal(validateDocumentUpload('huge.pdf', 15 * 1024 * 1024).valid, false);

  const score = computeWeightedEvaluationScore(92, 88, 90);
  assert.equal(score.totalScore, 90.3);
  assert.equal(score.letterGrade, 'A');
});
