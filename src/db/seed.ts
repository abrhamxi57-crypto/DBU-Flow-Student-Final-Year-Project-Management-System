import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  advisorAssignments,
  advisors,
  auditLogs,
  defenseRooms,
  defenses,
  departments,
  documentVersions,
  evaluations,
  examinerAssignments,
  examiners,
  feedback,
  notifications,
  plagiarismChecks,
  progressRecords,
  projectDocuments,
  projectTeams,
  projects,
  proposals,
  students,
  supervisionMeetings,
  systemSettings,
  teamMembers,
  users,
} from './schema.ts';

let seedPromise: Promise<void> | null = null;

function ensureSamplePdf(storedFilename: string, title: string): number {
  const uploadsDir = path.resolve(process.cwd(), 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  const target = path.resolve(uploadsDir, storedFilename);
  if (!target.startsWith(uploadsDir + path.sep)) {
    throw new Error('Invalid sample file path');
  }
  if (!fs.existsSync(target)) {
    const sanitized = title.replace(/[()\\]/g, '');
    const content = `%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj\n4 0 obj<</Length ${sanitized.length + 72}>>stream\nBT /F1 14 Tf 54 720 Td (Meridian University Capstone Archive: ${sanitized}) Tj ET\nendstream\nendobj\n5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\nxref\n0 6\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000241 00000 n \n0000000380 00000 n \ntrailer<</Size 6/Root 1 0 R>>\nstartxref\n450\n%%EOF\n`;
    fs.writeFileSync(target, content, 'utf8');
  }
  return fs.statSync(target).size;
}

async function runSeed(): Promise<void> {
  const existing = await db.select({ value: count() }).from(departments);
  if (Number(existing[0]?.value ?? 0) > 0) {
    // Ensure sample files exist on disk even if DB was already seeded
    ensureSamplePdf('seed-orion-proposal-v2.pdf', 'Team Orion Proposal v2');
    ensureSamplePdf('seed-orion-final-report-v1.pdf', 'Team Orion Final Report v1');
    ensureSamplePdf('seed-pulse-srs-v1.pdf', 'Team Meridian Pulse SRS v1');
    ensureSamplePdf('seed-solis-interim-v1.pdf', 'Team Solis Interim Report v1');
    return;
  }

  console.log('Seeding Meridian Capstone database...');

  // 1. Departments
  const [csDept, seDept, eceDept] = await db
    .insert(departments)
    .values([
      { code: 'CS', name: 'Computer Science', faculty: 'School of Engineering & Computing' },
      { code: 'SE', name: 'Software Engineering', faculty: 'School of Engineering & Computing' },
      {
        code: 'ECE',
        name: 'Electrical & Computer Engineering',
        faculty: 'School of Engineering & Computing',
      },
    ])
    .returning();

  // Hash passwords using bcrypt
  const headHash = await bcrypt.hash('MeridianHead2026!', 10);
  const advisorHash = await bcrypt.hash('MeridianAdv2026!', 10);
  const examinerHash = await bcrypt.hash('MeridianExam2026!', 10);
  const studentHash = await bcrypt.hash('MeridianStu2026!', 10);

  // 2. Department Head
  const [headUser] = await db
    .insert(users)
    .values({
      uid: 'seed-head-evelyn',
      email: 'head@meridian.edu',
      passwordHash: headHash,
      fullName: 'Dr. Evelyn Brooks',
      role: 'DEPARTMENT_HEAD',
      departmentId: csDept.id,
      phone: '+1 (555) 210-4001',
      officeLocation: 'Engineering Hall, Suite 410',
    })
    .returning();

  // 3. Advisors
  const advisorUsers = await db
    .insert(users)
    .values([
      {
        uid: 'seed-adv-chen',
        email: 'advisor.chen@meridian.edu',
        passwordHash: advisorHash,
        fullName: 'Dr. Marcus Chen',
        role: 'ADVISOR',
        departmentId: csDept.id,
        phone: '+1 (555) 210-4112',
        officeLocation: 'Turing Commons, Room 312',
      },
      {
        uid: 'seed-adv-lindqvist',
        email: 'advisor.lindqvist@meridian.edu',
        passwordHash: advisorHash,
        fullName: 'Dr. Astrid Lindqvist',
        role: 'ADVISOR',
        departmentId: seDept.id,
        phone: '+1 (555) 210-4118',
        officeLocation: 'Turing Commons, Room 325',
      },
      {
        uid: 'seed-adv-alvarez',
        email: 'advisor.alvarez@meridian.edu',
        passwordHash: advisorHash,
        fullName: 'Dr. Mateo Alvarez',
        role: 'ADVISOR',
        departmentId: eceDept.id,
        phone: '+1 (555) 210-4124',
        officeLocation: 'Engineering Hall, Room 218',
      },
    ])
    .returning();

  const [advChen, advLindqvist, advAlvarez] = await db
    .insert(advisors)
    .values([
      {
        userId: advisorUsers[0].id,
        staffNumber: 'FAC-1042',
        academicRank: 'Associate Professor',
        specialization: 'Distributed Systems & Edge Computing',
        teachingCreditHours: 9,
        maxTeamCapacity: 4,
      },
      {
        userId: advisorUsers[1].id,
        staffNumber: 'FAC-1089',
        academicRank: 'Professor',
        specialization: 'Explainable AI & Clinical Informatics',
        teachingCreditHours: 10.5,
        maxTeamCapacity: 3,
      },
      {
        userId: advisorUsers[2].id,
        staffNumber: 'FAC-1104',
        academicRank: 'Assistant Professor',
        specialization: 'Embedded Signal Processing & IoT',
        teachingCreditHours: 6,
        maxTeamCapacity: 4,
      },
    ])
    .returning();

  // 4. Examiners
  const examinerUsers = await db
    .insert(users)
    .values([
      {
        uid: 'seed-exam-okafor',
        email: 'examiner.okafor@meridian.edu',
        passwordHash: examinerHash,
        fullName: 'Dr. Amara Okafor',
        role: 'EXAMINER',
        departmentId: csDept.id,
        phone: '+1 (555) 210-4205',
        officeLocation: 'Turing Commons, Room 402',
      },
      {
        uid: 'seed-exam-novak',
        email: 'examiner.novak@meridian.edu',
        passwordHash: examinerHash,
        fullName: 'Prof. Helena Novak',
        role: 'EXAMINER',
        departmentId: seDept.id,
        phone: '+1 (555) 210-4211',
        officeLocation: 'External Panelist — Nordic Systems Institute',
      },
    ])
    .returning();

  const [examOkafor, examNovak] = await db
    .insert(examiners)
    .values([
      {
        userId: examinerUsers[0].id,
        staffNumber: 'EXM-201',
        affiliation: 'Meridian University — Computer Science',
        specialization: 'Distributed Systems & Cyber-Physical Infrastructure',
        isExternal: false,
      },
      {
        userId: examinerUsers[1].id,
        staffNumber: 'EXM-209',
        affiliation: 'Nordic Systems Institute (External)',
        specialization: 'Applied AI, Privacy & Embedded Security',
        isExternal: true,
      },
    ])
    .returning();

  // 5. Students (18 students: 14 across 4 teams + 4 unassigned for live team formation)
  const studentSeedDefs = [
    // Team 1 (4 students)
    { email: 'maya.patel@meridian.edu', name: 'Maya Patel', num: 'UG-2023-0101', dept: csDept.id, prog: 'B.Sc. Computer Science', gpa: 3.84 },
    { email: 'ethan.brooks@meridian.edu', name: 'Ethan Brooks', num: 'UG-2023-0102', dept: csDept.id, prog: 'B.Sc. Computer Science', gpa: 3.62 },
    { email: 'sofia.ramirez@meridian.edu', name: 'Sofia Ramirez', num: 'UG-2023-0103', dept: csDept.id, prog: 'B.Sc. Computer Science', gpa: 3.71 },
    { email: 'kenji.takahashi@meridian.edu', name: 'Kenji Takahashi', num: 'UG-2023-0104', dept: csDept.id, prog: 'B.Sc. Computer Science', gpa: 3.55 },
    // Team 2 (3 students)
    { email: 'liam.oconnor@meridian.edu', name: "Liam O'Connor", num: 'UG-2023-0201', dept: eceDept.id, prog: 'B.Eng. Computer Engineering', gpa: 3.77 },
    { email: 'zara.mensah@meridian.edu', name: 'Zara Mensah', num: 'UG-2023-0202', dept: eceDept.id, prog: 'B.Eng. Computer Engineering', gpa: 3.68 },
    { email: 'noah.bergman@meridian.edu', name: 'Noah Bergman', num: 'UG-2023-0203', dept: eceDept.id, prog: 'B.Eng. Computer Engineering', gpa: 3.49 },
    // Team 3 (4 students)
    { email: 'nadia.hassan@meridian.edu', name: 'Nadia Hassan', num: 'UG-2023-0301', dept: seDept.id, prog: 'B.Sc. Software Engineering', gpa: 3.91 },
    { email: 'david.kowalski@meridian.edu', name: 'David Kowalski', num: 'UG-2023-0302', dept: seDept.id, prog: 'B.Sc. Software Engineering', gpa: 3.58 },
    { email: 'priya.nair@meridian.edu', name: 'Priya Nair', num: 'UG-2023-0303', dept: seDept.id, prog: 'B.Sc. Software Engineering', gpa: 3.74 },
    { email: 'samuel.adebayo@meridian.edu', name: 'Samuel Adebayo', num: 'UG-2023-0304', dept: seDept.id, prog: 'B.Sc. Software Engineering', gpa: 3.66 },
    // Team 4 (3 students)
    { email: 'daniel.kim@meridian.edu', name: 'Daniel Kim', num: 'UG-2023-0401', dept: csDept.id, prog: 'B.Sc. Computer Science', gpa: 3.69 },
    { email: 'amelie.laurent@meridian.edu', name: 'Amelie Laurent', num: 'UG-2023-0402', dept: csDept.id, prog: 'B.Sc. Computer Science', gpa: 3.81 },
    { email: 'tomas.herrera@meridian.edu', name: 'Tomas Herrera', num: 'UG-2023-0403', dept: csDept.id, prog: 'B.Sc. Computer Science', gpa: 3.42 },
    // Unassigned students (4 students ready to form a new 3-4 student team!)
    { email: 'clara.moreau@meridian.edu', name: 'Clara Moreau', num: 'UG-2023-0501', dept: seDept.id, prog: 'B.Sc. Software Engineering', gpa: 3.65 },
    { email: 'omar.farooq@meridian.edu', name: 'Omar Farooq', num: 'UG-2023-0502', dept: seDept.id, prog: 'B.Sc. Software Engineering', gpa: 3.53 },
    { email: 'hannah.wright@meridian.edu', name: 'Hannah Wright', num: 'UG-2023-0503', dept: seDept.id, prog: 'B.Sc. Software Engineering', gpa: 3.79 },
    { email: 'lucas.silva@meridian.edu', name: 'Lucas Silva', num: 'UG-2023-0504', dept: seDept.id, prog: 'B.Sc. Software Engineering', gpa: 3.61 },
  ];

  const insertedStudentUsers = await db
    .insert(users)
    .values(
      studentSeedDefs.map((s, idx) => ({
        uid: `seed-stu-${idx + 1}`,
        email: s.email,
        passwordHash: studentHash,
        fullName: s.name,
        role: 'STUDENT',
        departmentId: s.dept,
      }))
    )
    .returning();

  const insertedStudents = await db
    .insert(students)
    .values(
      studentSeedDefs.map((s, idx) => ({
        userId: insertedStudentUsers[idx].id,
        studentNumber: s.num,
        academicYear: '2026-2027',
        program: s.prog,
        gpa: s.gpa,
      }))
    )
    .returning();

  // 6. Teams (strictly 3-4 students each)
  const [team1, team2, team3, team4] = await db
    .insert(projectTeams)
    .values([
      { teamCode: 'FY-2026-01', name: 'Team Orion', academicYear: '2026-2027', departmentId: csDept.id },
      { teamCode: 'FY-2026-02', name: 'Team Meridian Pulse', academicYear: '2026-2027', departmentId: eceDept.id },
      { teamCode: 'FY-2026-03', name: 'Team Solis', academicYear: '2026-2027', departmentId: seDept.id },
      { teamCode: 'FY-2026-04', name: 'Team Veritas', academicYear: '2026-2027', departmentId: csDept.id },
    ])
    .returning();

  await db.insert(teamMembers).values([
    { teamId: team1.id, studentId: insertedStudents[0].id, roleInTeam: 'Team Lead' },
    { teamId: team1.id, studentId: insertedStudents[1].id, roleInTeam: 'Backend & Telemetry' },
    { teamId: team1.id, studentId: insertedStudents[2].id, roleInTeam: 'Edge ML Engineer' },
    { teamId: team1.id, studentId: insertedStudents[3].id, roleInTeam: 'Verification & QA' },

    { teamId: team2.id, studentId: insertedStudents[4].id, roleInTeam: 'Team Lead' },
    { teamId: team2.id, studentId: insertedStudents[5].id, roleInTeam: 'Firmware Engineer' },
    { teamId: team2.id, studentId: insertedStudents[6].id, roleInTeam: 'Signal Processing' },

    { teamId: team3.id, studentId: insertedStudents[7].id, roleInTeam: 'Team Lead' },
    { teamId: team3.id, studentId: insertedStudents[8].id, roleInTeam: 'Clinical UX & Frontend' },
    { teamId: team3.id, studentId: insertedStudents[9].id, roleInTeam: 'Data Engineering' },
    { teamId: team3.id, studentId: insertedStudents[10].id, roleInTeam: 'Evaluation & Ethics' },

    { teamId: team4.id, studentId: insertedStudents[11].id, roleInTeam: 'Team Lead' },
    { teamId: team4.id, studentId: insertedStudents[12].id, roleInTeam: 'Cryptography Lead' },
    { teamId: team4.id, studentId: insertedStudents[13].id, roleInTeam: 'Systems Integration' },
  ]);

  // 7. Projects
  const [proj1, proj2, proj3, proj4] = await db
    .insert(projects)
    .values([
      {
        projectCode: 'FYP-2026-001',
        teamId: team1.id,
        departmentId: csDept.id,
        academicYear: '2026-2027',
        title: 'Federated Edge Analytics for Campus Microgrid Load Balancing',
        abstract:
          'A privacy-preserving federated forecasting framework running across campus sub-station edge nodes to reduce peak HVAC energy draw by predicting building occupancy and solar generation.',
        domain: 'Distributed Systems & Sustainability',
        status: 'DEFENSE_SCHEDULED',
        progressPercentage: 92,
        defenseQualificationStatus: 'QUALIFIED',
        defenseQualificationNotes:
          'All system benchmarks, final dissertation draft, and plagiarism clearance verified.',
        qualifiedByAdvisorId: advChen.id,
        qualifiedAt: new Date('2026-11-18T14:30:00Z'),
      },
      {
        projectCode: 'FYP-2026-002',
        teamId: team2.id,
        departmentId: eceDept.id,
        academicYear: '2026-2027',
        title: 'Low-Power Acoustic Anomaly Detection for Municipal Water Pipelines',
        abstract:
          'Battery-operated piezo-acoustic sensor nodes paired with quantized spectral classification to localize subterranean pipe leaks prior to structural rupture.',
        domain: 'Embedded Systems & IoT',
        status: 'QUALIFIED_FOR_DEFENSE',
        progressPercentage: 88,
        defenseQualificationStatus: 'QUALIFIED',
        defenseQualificationNotes:
          'Field prototype validated on hydraulic test rig with 94.2% recall. Ready for defense scheduling.',
        qualifiedByAdvisorId: advAlvarez.id,
        qualifiedAt: new Date('2026-11-20T11:15:00Z'),
      },
      {
        projectCode: 'FYP-2026-003',
        teamId: team3.id,
        departmentId: seDept.id,
        academicYear: '2026-2027',
        title: 'Explainable Clinical Triage Assistant for Rural Health Clinics',
        abstract:
          'Offline-capable clinical decision support interface providing transparent symptom risk explanations calibrated for primary-care nurses in low-connectivity clinics.',
        domain: 'Applied AI & Health Informatics',
        status: 'AWAITING_DEFENSE_QUALIFICATION',
        progressPercentage: 76,
        defenseQualificationStatus: 'PENDING',
      },
      {
        projectCode: 'FYP-2026-004',
        teamId: team4.id,
        departmentId: csDept.id,
        academicYear: '2026-2027',
        title: 'Zero-Knowledge Academic Credential Verification Registry',
        abstract:
          'Selective-disclosure transcript and degree attestation system allowing graduates to prove GPA thresholds and degree conferral without exposing full academic records.',
        domain: 'Applied Cryptography & Security',
        status: 'PROPOSAL_UNDER_REVIEW',
        progressPercentage: 18,
        defenseQualificationStatus: 'PENDING',
      },
    ])
    .returning();

  // 8. Proposals (including BR-07 rejected -> resubmitted approved history on Team Orion!)
  await db.insert(proposals).values([
    {
      projectId: proj1.id,
      versionNumber: 1,
      title: 'General Blockchain Smart Grid Token Marketplace',
      problemStatement: 'Students proposed a public token trading layer for campus electricity.',
      objectives: 'Build a Solidity smart contract for energy tokens.',
      methodology: 'Ethereum testnet simulation.',
      status: 'REJECTED',
      submittedByUserId: insertedStudentUsers[0].id,
      reviewedByUserId: headUser.id,
      reviewComments:
        'Rejected (BR-07): Scope duplicates existing commercial demos and lacks measurable campus microgrid engineering rigor. Please submit a revised title focused on real edge load forecasting.',
      submittedAt: new Date('2026-09-10T09:00:00Z'),
      reviewedAt: new Date('2026-09-14T15:20:00Z'),
    },
    {
      projectId: proj1.id,
      versionNumber: 2,
      title: 'Federated Edge Analytics for Campus Microgrid Load Balancing',
      problemStatement:
        'Centralized telemetry collection from 14 campus metering nodes creates bandwidth bottlenecks and exposes occupancy patterns.',
      objectives:
        'Deploy federated forecasting on Raspberry Pi edge gateways, achieve <8% MAPE on 4-hour load forecasts, and reduce peak demand spikes.',
      methodology:
        'Federated Averaging with temporal fusion transformers trained on anonymized 2024–2026 campus sub-metering datasets.',
      status: 'APPROVED',
      submittedByUserId: insertedStudentUsers[0].id,
      reviewedByUserId: headUser.id,
      reviewComments: 'Approved. Strong engineering scope with verifiable quantitative evaluation.',
      submittedAt: new Date('2026-09-18T11:30:00Z'),
      reviewedAt: new Date('2026-09-21T10:05:00Z'),
    },
    {
      projectId: proj2.id,
      versionNumber: 1,
      title: 'Low-Power Acoustic Anomaly Detection for Municipal Water Pipelines',
      problemStatement:
        'Municipal water utilities lose over 18% of treated water to undetected distribution leaks.',
      objectives:
        'Design an STM32 piezo-sensor node with <2mW average draw and real-time FFT anomaly alerts.',
      methodology: 'Benchtop pressurized pipe testbed + quantized 1D-CNN deployed on microcontroller.',
      status: 'APPROVED',
      submittedByUserId: insertedStudentUsers[4].id,
      reviewedByUserId: headUser.id,
      reviewComments: 'Approved for ECE capstone supervision.',
      submittedAt: new Date('2026-09-15T10:00:00Z'),
      reviewedAt: new Date('2026-09-19T14:00:00Z'),
    },
    {
      projectId: proj3.id,
      versionNumber: 1,
      title: 'Explainable Clinical Triage Assistant for Rural Health Clinics',
      problemStatement:
        'Overburdened rural clinics lack reliable offline triage decision checklists with transparent rationale.',
      objectives:
        'Build an offline-first progressive web triage tool with calibrated risk explanations and clinician audit trail.',
      methodology: 'Retrospective anonymized triage dataset + SHAP feature attribution + usability study.',
      status: 'APPROVED',
      submittedByUserId: insertedStudentUsers[7].id,
      reviewedByUserId: headUser.id,
      reviewComments: 'Approved subject to strict de-identified dataset usage.',
      submittedAt: new Date('2026-09-16T08:45:00Z'),
      reviewedAt: new Date('2026-09-20T16:10:00Z'),
    },
    {
      projectId: proj4.id,
      versionNumber: 1,
      title: 'Zero-Knowledge Academic Credential Verification Registry',
      problemStatement:
        'Graduates must share full official transcripts to prove single attributes such as degree completion or GPA threshold.',
      objectives:
        'Implement a Circom/Groth16 selective-disclosure credential verifier with registrar revocation list.',
      methodology: 'Cryptographic protocol design, browser proof benchmarks, and formal security analysis.',
      status: 'UNDER_REVIEW',
      submittedByUserId: insertedStudentUsers[11].id,
      submittedAt: new Date('2026-11-19T13:20:00Z'),
    },
  ]);

  // 9. Advisor Assignments (BR-03)
  await db.insert(advisorAssignments).values([
    {
      projectId: proj1.id,
      advisorId: advChen.id,
      assignedByUserId: headUser.id,
      isActive: true,
      notes: 'Matched to Distributed Systems specialization.',
    },
    {
      projectId: proj2.id,
      advisorId: advAlvarez.id,
      assignedByUserId: headUser.id,
      isActive: true,
      notes: 'Matched to Embedded Signal Processing lab.',
    },
    {
      projectId: proj3.id,
      advisorId: advLindqvist.id,
      assignedByUserId: headUser.id,
      isActive: true,
      notes: 'Matched to Clinical Informatics research group.',
    },
  ]);

  // 10. Project Documents & Versions (with real PDF files in uploads/)
  const size1 = ensureSamplePdf('seed-orion-proposal-v2.pdf', 'Team Orion Proposal v2');
  const size2 = ensureSamplePdf('seed-orion-final-report-v1.pdf', 'Team Orion Final Report v1');
  const size3 = ensureSamplePdf('seed-pulse-srs-v1.pdf', 'Team Meridian Pulse SRS v1');
  const size4 = ensureSamplePdf('seed-solis-interim-v1.pdf', 'Team Solis Interim Report v1');

  const [doc1, doc2, doc3, doc4] = await db
    .insert(projectDocuments)
    .values([
      {
        projectId: proj1.id,
        title: 'Approved Project Proposal (Revised)',
        category: 'PROPOSAL',
        currentVersion: 2,
        reviewStatus: 'APPROVED',
      },
      {
        projectId: proj1.id,
        title: 'Final Capstone Dissertation Draft',
        category: 'FINAL_REPORT',
        currentVersion: 1,
        reviewStatus: 'APPROVED',
      },
      {
        projectId: proj2.id,
        title: 'System Requirements & Hardware Architecture Specification',
        category: 'SRS',
        currentVersion: 1,
        reviewStatus: 'APPROVED',
      },
      {
        projectId: proj3.id,
        title: 'Interim Evaluation & Clinical Usability Report',
        category: 'INTERIM_REPORT',
        currentVersion: 1,
        reviewStatus: 'UNDER_REVIEW',
      },
    ])
    .returning();

  const [ver1, ver2, ver3, ver4] = await db
    .insert(documentVersions)
    .values([
      {
        documentId: doc1.id,
        versionNumber: 2,
        originalFilename: 'Orion_Microgrid_Proposal_v2.pdf',
        storedFilename: 'seed-orion-proposal-v2.pdf',
        mimeType: 'application/pdf',
        fileSizeBytes: size1,
        uploadedByUserId: insertedStudentUsers[0].id,
        notes: 'Revised scope addressing committee feedback.',
      },
      {
        documentId: doc2.id,
        versionNumber: 1,
        originalFilename: 'Orion_Final_Dissertation_v1.pdf',
        storedFilename: 'seed-orion-final-report-v1.pdf',
        mimeType: 'application/pdf',
        fileSizeBytes: size2,
        uploadedByUserId: insertedStudentUsers[0].id,
        notes: 'Complete chapters 1–6 with benchmark appendix.',
      },
      {
        documentId: doc3.id,
        versionNumber: 1,
        originalFilename: 'MeridianPulse_SRS_v1.pdf',
        storedFilename: 'seed-pulse-srs-v1.pdf',
        mimeType: 'application/pdf',
        fileSizeBytes: size3,
        uploadedByUserId: insertedStudentUsers[4].id,
        notes: 'Hardware schematics and power budget analysis.',
      },
      {
        documentId: doc4.id,
        versionNumber: 1,
        originalFilename: 'Solis_Interim_Report_v1.pdf',
        storedFilename: 'seed-solis-interim-v1.pdf',
        mimeType: 'application/pdf',
        fileSizeBytes: size4,
        uploadedByUserId: insertedStudentUsers[7].id,
        notes: 'Includes SHAP explanation screenshots and pilot metrics.',
      },
    ])
    .returning();

  // 11. Feedback
  await db.insert(feedback).values([
    {
      projectId: proj1.id,
      documentId: doc2.id,
      authorUserId: advisorUsers[0].id,
      authorRole: 'ADVISOR',
      category: 'DOCUMENT',
      content:
        'Strong experimental section in Chapter 5. Please add confidence intervals to Figure 4.3 before final defense slide deck submission.',
      actionRequired: false,
    },
    {
      projectId: proj3.id,
      documentId: doc4.id,
      authorUserId: advisorUsers[1].id,
      authorRole: 'ADVISOR',
      category: 'DOCUMENT',
      content:
        'Literature review citations in Section 2.4 have high overlap with source survey. Paraphrase and re-run similarity check before defense qualification.',
      actionRequired: true,
    },
  ]);

  // 12. Supervision Meetings (BR-05: Mon–Fri, ~30 min)
  await db.insert(supervisionMeetings).values([
    {
      projectId: proj1.id,
      advisorId: advChen.id,
      meetingDate: '2026-11-11',
      startTime: '14:00',
      durationMinutes: 30,
      locationOrLink: 'Turing Commons, Room 312',
      attendees: 'Maya Patel, Ethan Brooks, Sofia Ramirez, Kenji Takahashi',
      notes: 'Reviewed federated model convergence curves across 14 simulated campus sub-stations.',
      followUpActions: 'Complete ablation table and submit final dissertation draft by Nov 16.',
      status: 'COMPLETED',
    },
    {
      projectId: proj1.id,
      advisorId: advChen.id,
      meetingDate: '2026-11-18',
      startTime: '14:00',
      durationMinutes: 30,
      locationOrLink: 'Turing Commons, Room 312',
      attendees: 'Maya Patel, Ethan Brooks, Sofia Ramirez, Kenji Takahashi',
      notes: 'Final pre-defense readiness check; verified plagiarism report (11.4%) and demo reproducibility.',
      followUpActions: 'Prepare 15-minute defense presentation and rehearse Q&A.',
      status: 'COMPLETED',
    },
    {
      projectId: proj2.id,
      advisorId: advAlvarez.id,
      meetingDate: '2026-11-19',
      startTime: '10:30',
      durationMinutes: 30,
      locationOrLink: 'Engineering Hall, Room 218',
      attendees: "Liam O'Connor, Zara Mensah, Noah Bergman",
      notes: 'Validated acoustic sensor battery draw at 1.7mW in sleep-duty cycle.',
      followUpActions: 'Finalize enclosure thermal notes for defense panel.',
      status: 'COMPLETED',
    },
    {
      projectId: proj3.id,
      advisorId: advLindqvist.id,
      meetingDate: '2026-11-24',
      startTime: '15:00',
      durationMinutes: 35,
      locationOrLink: 'https://meet.meridian.edu/adv-lindqvist-solis',
      attendees: 'Nadia Hassan, David Kowalski, Priya Nair, Samuel Adebayo',
      notes: 'Discussed similarity check flags in Section 2.4 and calibration plots for triage severity.',
      followUpActions: 'Revise literature review citations and upload v2 by Nov 27.',
      status: 'COMPLETED',
    },
  ]);

  // 13. Progress Records
  await db.insert(progressRecords).values([
    {
      projectId: proj1.id,
      recordedByUserId: advisorUsers[0].id,
      milestoneTitle: 'Edge Node Deployment & Benchmark Validation',
      completionPercent: 92,
      summary: 'Achieved 6.8% MAPE on campus HVAC load dataset; final thesis draft approved.',
      blockers: 'None — preparing defense slide deck.',
    },
    {
      projectId: proj2.id,
      recordedByUserId: advisorUsers[2].id,
      milestoneTitle: 'Hydraulic Test Rig Verification',
      completionPercent: 88,
      summary: 'Acoustic leak localization accurate within 1.4 meters across 40m test pipe.',
      blockers: 'Awaiting defense schedule slot from department.',
    },
    {
      projectId: proj3.id,
      recordedByUserId: advisorUsers[1].id,
      milestoneTitle: 'Interim Clinical Usability & Model Calibration',
      completionPercent: 76,
      summary: 'Offline triage UI complete; awaiting Section 2.4 revision prior to qualification.',
      blockers: 'Literature review similarity needs to drop below departmental threshold.',
    },
  ]);

  // 14. Plagiarism Checks (BR-09)
  await db.insert(plagiarismChecks).values([
    {
      projectId: proj1.id,
      documentVersionId: ver2.id,
      documentLabel: 'Orion_Final_Dissertation_v1.pdf',
      checkDate: '2026-11-17',
      similarityPercent: 11.4,
      status: 'PASSED',
      reportReference: 'SIM-2026-0841',
      providerName: 'Turnitin Institutional Connector (Manual Log)',
      checkedByUserId: advisorUsers[0].id,
      visibleToStudents: true,
      notes: 'Matches limited to standard references and IEEE equations.',
    },
    {
      projectId: proj2.id,
      documentVersionId: ver3.id,
      documentLabel: 'MeridianPulse_SRS_v1.pdf',
      checkDate: '2026-11-19',
      similarityPercent: 8.6,
      status: 'PASSED',
      reportReference: 'SIM-2026-0849',
      providerName: 'Turnitin Institutional Connector (Manual Log)',
      checkedByUserId: advisorUsers[2].id,
      visibleToStudents: true,
      notes: 'Clean originality report.',
    },
    {
      projectId: proj3.id,
      documentVersionId: ver4.id,
      documentLabel: 'Solis_Interim_Report_v1.pdf',
      checkDate: '2026-11-23',
      similarityPercent: 18.2,
      status: 'REVIEW_REQUIRED',
      reportReference: 'SIM-2026-0854',
      providerName: 'Turnitin Institutional Connector (Manual Log)',
      checkedByUserId: advisorUsers[1].id,
      visibleToStudents: true,
      notes: 'Approaching provisional 20% cap due to verbatim clinical guideline quotes.',
    },
  ]);

  // 15. Defense Rooms (BR-10)
  const [roomEng301, roomCs204, roomAud102] = await db
    .insert(defenseRooms)
    .values([
      {
        roomCode: 'ENG-301',
        building: 'Engineering Hall',
        capacity: 28,
        equipment: '4K Laser Projector, HDMI/USB-C Hub, Conference Mic Array',
        isActive: true,
      },
      {
        roomCode: 'CS-204',
        building: 'Turing Commons',
        capacity: 20,
        equipment: 'Dual 75" Displays, Interactive Whiteboard, Recording Rig',
        isActive: true,
      },
      {
        roomCode: 'AUD-102',
        building: 'Innovation Pavilion',
        capacity: 42,
        equipment: 'Podium AV Suite, Live-Stream Camera, Acoustic Paneling',
        isActive: true,
      },
    ])
    .returning();

  // 16. Defense & Confidential Examiner Assignment for Team Orion (BR-06, BR-10)
  const [defense1] = await db
    .insert(defenses)
    .values({
      projectId: proj1.id,
      defenseDate: '2026-12-10',
      startTime: '10:00',
      endTime: '11:00',
      mode: 'IN_PERSON',
      roomId: roomEng301.id,
      status: 'SCHEDULED',
      scheduledByUserId: headUser.id,
      notes: 'Arrive 15 minutes early for HDMI hardware verification.',
    })
    .returning();

  await db.insert(examinerAssignments).values([
    {
      projectId: proj1.id,
      defenseId: defense1.id,
      examinerId: examOkafor.id,
      assignedByUserId: headUser.id,
      isActive: true,
    },
    {
      projectId: proj2.id,
      defenseId: null,
      examinerId: examNovak.id,
      assignedByUserId: headUser.id,
      isActive: true,
    },
  ]);

  // 17. Advisor Preliminary Evaluation for Team Orion
  await db.insert(evaluations).values([
    {
      projectId: proj1.id,
      defenseId: defense1.id,
      evaluatorUserId: advisorUsers[0].id,
      evaluatorRole: 'ADVISOR',
      technicalScore: 91,
      documentationScore: 89,
      presentationScore: 90,
      totalScore: 90.15,
      recommendation: 'PASS',
      comments:
        'Consistent weekly progress, strong systems rigor, and clean empirical benchmarks across the campus microgrid dataset.',
    },
  ]);

  // 18. Notifications
  await db.insert(notifications).values([
    {
      userId: insertedStudentUsers[0].id,
      title: 'Defense Scheduled',
      message:
        'Your final-year project defense is scheduled for 2026-12-10 from 10:00 to 11:00 in Room ENG-301 (Engineering Hall).',
      category: 'DEFENSE_SCHEDULED',
      relatedEntityType: 'defense',
      relatedEntityId: defense1.id,
    },
    {
      userId: insertedStudentUsers[0].id,
      title: 'Plagiarism Result Available',
      message: 'Originality check SIM-2026-0841 recorded 11.4% similarity (PASSED).',
      category: 'PLAGIARISM_RESULT',
      relatedEntityType: 'project',
      relatedEntityId: proj1.id,
    },
    {
      userId: advisorUsers[1].id,
      title: 'Defense Qualification Pending',
      message: 'Team Solis has reached interim completion and awaits your defense qualification decision.',
      category: 'DEFENSE_QUALIFICATION',
      relatedEntityType: 'project',
      relatedEntityId: proj3.id,
    },
    {
      userId: headUser.id,
      title: 'Proposal Awaiting Review',
      message: 'Team Veritas submitted "Zero-Knowledge Academic Credential Verification Registry" for review.',
      category: 'PROPOSAL_SUBMITTED',
      relatedEntityType: 'project',
      relatedEntityId: proj4.id,
    },
    {
      userId: examinerUsers[0].id,
      title: 'Confidential Project Assigned for Examination',
      message: 'You have been assigned to examine FYP-2026-001 (Defense: 2026-12-10, 10:00–11:00, Room ENG-301).',
      category: 'EXAMINER_ASSIGNED',
      relatedEntityType: 'project',
      relatedEntityId: proj1.id,
    },
  ]);

  // 19. Audit Logs
  await db.insert(auditLogs).values([
    {
      actorUserId: headUser.id,
      actorName: headUser.fullName,
      actorRole: 'DEPARTMENT_HEAD',
      action: 'PROPOSAL_REJECTED',
      entityType: 'proposal',
      entityId: '1',
      previousValue: 'SUBMITTED',
      newValue: 'REJECTED — Team Orion instructed to submit revised title (BR-07)',
    },
    {
      actorUserId: headUser.id,
      actorName: headUser.fullName,
      actorRole: 'DEPARTMENT_HEAD',
      action: 'PROPOSAL_APPROVED',
      entityType: 'proposal',
      entityId: '2',
      previousValue: 'SUBMITTED',
      newValue: 'APPROVED — Federated Edge Analytics for Campus Microgrid Load Balancing',
    },
    {
      actorUserId: headUser.id,
      actorName: headUser.fullName,
      actorRole: 'DEPARTMENT_HEAD',
      action: 'ADVISOR_ASSIGNED',
      entityType: 'project',
      entityId: String(proj1.id),
      previousValue: 'UNASSIGNED',
      newValue: 'Dr. Marcus Chen (FAC-1042)',
    },
    {
      actorUserId: advisorUsers[0].id,
      actorName: advisorUsers[0].fullName,
      actorRole: 'ADVISOR',
      action: 'DEFENSE_QUALIFICATION_CHANGED',
      entityType: 'project',
      entityId: String(proj1.id),
      previousValue: 'PENDING',
      newValue: 'QUALIFIED',
    },
    {
      actorUserId: headUser.id,
      actorName: headUser.fullName,
      actorRole: 'DEPARTMENT_HEAD',
      action: 'EXAMINER_ASSIGNED',
      entityType: 'project',
      entityId: String(proj1.id),
      previousValue: 'NONE',
      newValue: 'Confidential Examiner #1 assigned (hidden from students per BR-06)',
    },
    {
      actorUserId: headUser.id,
      actorName: headUser.fullName,
      actorRole: 'DEPARTMENT_HEAD',
      action: 'DEFENSE_SCHEDULED',
      entityType: 'defense',
      entityId: String(defense1.id),
      previousValue: 'UNSCHEDULED',
      newValue: '2026-12-10 10:00–11:00 IN_PERSON (ENG-301)',
    },
  ]);

  // 20. Configurable System Settings & Section 22 Stakeholder TODOs
  await db.insert(systemSettings).values([
    {
      settingKey: 'plagiarism_max_threshold_percent',
      label: 'Maximum Plagiarism Similarity Threshold (%)',
      settingValue: '20',
      category: 'Plagiarism Policy',
      requiresStakeholderClarification: true,
      notes: 'TODO — Requires stakeholder clarification: exact university maximum similarity percentage.',
    },
    {
      settingKey: 'not_qualified_remediation_policy',
      label: 'Non-Qualified Team Remediation Workflow',
      settingValue: 'RETURN_TO_REVISION',
      category: 'Defense Qualification',
      requiresStakeholderClarification: true,
      notes: 'TODO — Requires stakeholder clarification: what happens when an advisor does not qualify a project for defense (re-submission window vs semester deferral).',
    },
    {
      settingKey: 'workload_credit_hours_per_team',
      label: 'Credit Hours Equivalent per Supervised Team',
      settingValue: '1.5',
      category: 'Advisor Workload',
      requiresStakeholderClarification: true,
      notes: 'TODO — Requires stakeholder clarification: exact advisor workload calculation formula.',
    },
    {
      settingKey: 'workload_max_combined_credits',
      label: 'Maximum Combined Teaching + Supervision Credits',
      settingValue: '15',
      category: 'Advisor Workload',
      requiresStakeholderClarification: true,
      notes: 'TODO — Requires stakeholder clarification: departmental overload threshold.',
    },
    {
      settingKey: 'strict_30min_meeting_duration',
      label: 'Enforce Strict 30-Minute Meeting Cap',
      settingValue: 'false',
      category: 'Supervision Meetings',
      requiresStakeholderClarification: false,
      notes: 'BR-05: Flexible by default (advisory warning if duration differs from 30 minutes).',
    },
    {
      settingKey: 'examiner_assignment_authority',
      label: 'Examiner Assignment Authority',
      settingValue: 'DEPARTMENT_HEAD_ONLY',
      category: 'Examiners',
      requiresStakeholderClarification: true,
      notes: 'TODO — Requires stakeholder clarification: who assigns examiners (Department Head vs Committee).',
    },
    {
      settingKey: 'examiner_max_projects_per_term',
      label: 'Max Projects per Examiner per Term',
      settingValue: '6',
      category: 'Examiners',
      requiresStakeholderClarification: true,
      notes: 'TODO — Requires stakeholder clarification: whether examiners can evaluate multiple projects and term cap.',
    },
    {
      settingKey: 'default_defense_duration_minutes',
      label: 'Default Defense Slot Duration (minutes)',
      settingValue: '60',
      category: 'Defense Scheduling',
      requiresStakeholderClarification: true,
      notes: 'TODO — Requires stakeholder clarification: official defense duration.',
    },
    {
      settingKey: 'max_defenses_per_day',
      label: 'Maximum Defenses Scheduled per Day',
      settingValue: '8',
      category: 'Defense Scheduling',
      requiresStakeholderClarification: true,
      notes: 'TODO — Requires stakeholder clarification: daily departmental defense cap.',
    },
    {
      settingKey: 'reveal_examiner_after_defense',
      label: 'Reveal Examiner Identity After Defense Completion',
      settingValue: 'false',
      category: 'Examiner Confidentiality',
      requiresStakeholderClarification: true,
      notes: 'TODO — Requires stakeholder clarification: whether students can see examiner information after the defense.',
    },
    {
      settingKey: 'evaluation_weights_json',
      label: 'Evaluation Rubric Weights (Tech / Doc / Pres)',
      settingValue: '{"technical":0.45,"documentation":0.30,"presentation":0.25}',
      category: 'Evaluation & Grading',
      requiresStakeholderClarification: true,
      notes: 'TODO — Requires stakeholder clarification: exact evaluation criteria and grading weights.',
    },
    {
      settingKey: 'failed_defense_policy',
      label: 'Failed Defense Retake Policy',
      settingValue: 'REDEFENSE_WITHIN_30_DAYS',
      category: 'Evaluation & Grading',
      requiresStakeholderClarification: true,
      notes: 'TODO — Requires stakeholder clarification: what happens when a student/team fails the defense.',
    },
    {
      settingKey: 'allow_team_member_changes',
      label: 'Allow Post-Formation Team Member Changes',
      settingValue: 'ADMIN_APPROVAL_ONLY',
      category: 'Teams & Scope',
      requiresStakeholderClarification: true,
      notes: 'TODO — Requires stakeholder clarification: whether students can change team members after formation.',
    },
    {
      settingKey: 'allow_title_change_after_approval',
      label: 'Allow Project Title Change After Proposal Approval',
      settingValue: 'REQUIRES_REAPPROVAL',
      category: 'Proposals',
      requiresStakeholderClarification: true,
      notes: 'TODO — Requires stakeholder clarification: whether students can change project titles after approval.',
    },
    {
      settingKey: 'approved_online_defense_platform',
      label: 'Approved Online Defense Video Platform',
      settingValue: 'Configurable (Meet / Zoom / Teams)',
      category: 'Defense Scheduling',
      requiresStakeholderClarification: true,
      notes: 'TODO — Requires stakeholder clarification: whether online defenses must use a specific platform.',
    },
  ]);

  console.log('Meridian Capstone database seeded successfully.');
}

export function ensureDatabaseSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}
