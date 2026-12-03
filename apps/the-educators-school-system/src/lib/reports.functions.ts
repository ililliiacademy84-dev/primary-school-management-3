import { z } from 'zod';
import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { requireRole, REPORTS, audit } from './access.server';
import { STUDENT_SCOPE, scopeParams } from './scope.server';
import { REPORT_TYPES } from './util';

type Col = { key: string; label: string };
const d10 = (v: unknown) => (v ? String(v).slice(0, 10) : '');

export const getReport = signedInFn({ method: 'GET', description: 'Builds a report from live records with filters' })
  .validator(z.object({
    type: z.enum(REPORT_TYPES), academicYear: z.string().default(''), level: z.string().default(''), classId: z.string().default(''), sectionId: z.string().default(''),
    from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, REPORTS);
    const p = [...scopeParams(data), data.from, data.to];
    const q = (sql: string) => zite.sql({ query: `WITH ${STUDENT_SCOPE} ${sql}`, params: p });
    let columns: Col[] = [];
    let rows: Record<string, string | number>[] = [];
    switch (data.type) {
      case 'registration': {
        const r = await q(`SELECT * FROM st WHERE "admissionDate" >= $5::date AND "admissionDate" <= $6::date ORDER BY "admissionDate" DESC, "admissionNumber" DESC`);
        columns = [{ key: 'no', label: 'Student ID' }, { key: 'name', label: 'Name' }, { key: 'gender', label: 'Gender' }, { key: 'class', label: 'Class' }, { key: 'level', label: 'Level' }, { key: 'guardian', label: 'Guardian' }, { key: 'phone', label: 'Phone' }, { key: 'date', label: 'Enrolled' }];
        rows = r.rows.map(x => ({ no: Number(x.admissionNumber ?? 0), name: String(x.fullName ?? ''), gender: String(x.gender ?? ''), class: `${x.className ?? '—'} ${x.sectionName ?? ''}`.trim(), level: String(x.lvl ?? ''), guardian: String(x.guardianName ?? ''), phone: String(x.guardianPhone ?? ''), date: d10(x.admissionDate) }));
        break;
      }
      case 'enrollment': {
        const r = await q(`SELECT COALESCE(lvl, '—') AS lvl, COALESCE("className", '—') AS cls, COALESCE("sectionName", '—') AS sec, COUNT(*) FILTER (WHERE "status" = 'Active') AS active,
            COUNT(*) FILTER (WHERE "status" = 'Transferred') AS transferred, COUNT(*) FILTER (WHERE "status" = 'Graduated') AS graduated, COUNT(*) FILTER (WHERE "status" = 'Archived') AS archived
            FROM st GROUP BY 1, 2, 3 ORDER BY 1, 2, 3`);
        columns = [{ key: 'lvl', label: 'Level' }, { key: 'cls', label: 'Class' }, { key: 'sec', label: 'Section' }, { key: 'active', label: 'Active' }, { key: 'transferred', label: 'Transferred' }, { key: 'graduated', label: 'Graduated' }, { key: 'archived', label: 'Archived' }];
        rows = r.rows.map(x => ({ lvl: String(x.lvl), cls: String(x.cls), sec: String(x.sec), active: Number(x.active), transferred: Number(x.transferred), graduated: Number(x.graduated), archived: Number(x.archived) }));
        break;
      }
      case 'teachers': {
        const r = await zite.sql({ query: `SELECT "staffId", "fullName", "gender", "phone", "email", "qualification", "specialization", "employmentDate", "employmentStatus", "assignedLevels" FROM "Staff" WHERE "role" = 'Teacher' ORDER BY "fullName"` });
        columns = [{ key: 'id', label: 'Teacher ID' }, { key: 'name', label: 'Name' }, { key: 'gender', label: 'Gender' }, { key: 'phone', label: 'Phone' }, { key: 'qual', label: 'Qualification' }, { key: 'spec', label: 'Specialization' }, { key: 'levels', label: 'Levels' }, { key: 'since', label: 'Employed' }, { key: 'status', label: 'Status' }];
        rows = r.rows.map(x => ({ id: String(x.staffId ?? ''), name: String(x.fullName ?? ''), gender: String(x.gender ?? ''), phone: String(x.phone ?? ''), qual: String(x.qualification ?? ''), spec: String(x.specialization ?? ''), levels: Array.isArray(x.assignedLevels) ? x.assignedLevels.join(', ') : '', since: d10(x.employmentDate), status: String(x.employmentStatus ?? 'Active') }));
        break;
      }
      case 'gender':
      case 'grade': {
        const r = await q(`SELECT COALESCE(lvl, '—') AS lvl, COALESCE("className", '—') AS cls, COUNT(*) FILTER (WHERE "gender" = 'Male') AS male, COUNT(*) FILTER (WHERE "gender" = 'Female') AS female, COUNT(*) AS total
            FROM st WHERE "status" = 'Active' GROUP BY 1, 2 ORDER BY 1, 2`);
        columns = [{ key: 'lvl', label: 'Level' }, { key: 'cls', label: 'Grade / Class' }, { key: 'male', label: 'Male' }, { key: 'female', label: 'Female' }, { key: 'total', label: 'Total' }, { key: 'pct', label: '% Female' }];
        rows = r.rows.map(x => ({ lvl: String(x.lvl), cls: String(x.cls), male: Number(x.male), female: Number(x.female), total: Number(x.total), pct: Number(x.total) ? `${Math.round((Number(x.female) / Number(x.total)) * 100)}%` : '—' }));
        break;
      }
      case 'attendance': {
        const r = await q(`SELECT st."admissionNumber", st."fullName", st."className", st."sectionName",
            COUNT(a.id) FILTER (WHERE a."status" = 'Present') AS present, COUNT(a.id) FILTER (WHERE a."status" = 'Absent') AS absent,
            COUNT(a.id) FILTER (WHERE a."status" = 'Late') AS late, COUNT(a.id) FILTER (WHERE a."status" = 'Leave') AS excused, COUNT(a.id) AS total
            FROM st LEFT JOIN "StudentAttendanceStudents" l ON l."studentsId" = st.id
            LEFT JOIN "StudentAttendance" a ON a.id = l."studentAttendanceId" AND a."date" >= $5::date AND a."date" <= $6::date
            WHERE st."status" = 'Active' GROUP BY 1, 2, 3, 4 ORDER BY 3, 4, 2`);
        columns = [{ key: 'no', label: 'Student ID' }, { key: 'name', label: 'Name' }, { key: 'class', label: 'Class' }, { key: 'present', label: 'Present' }, { key: 'absent', label: 'Absent' }, { key: 'late', label: 'Late' }, { key: 'excused', label: 'Excused' }, { key: 'pct', label: 'Attendance %' }];
        rows = r.rows.map(x => ({ no: Number(x.admissionNumber ?? 0), name: String(x.fullName ?? ''), class: `${x.className ?? '—'} ${x.sectionName ?? ''}`.trim(), present: Number(x.present), absent: Number(x.absent), late: Number(x.late), excused: Number(x.excused), pct: Number(x.total) ? `${Math.round(((Number(x.present) + Number(x.late)) / Number(x.total)) * 100)}%` : '—' }));
        break;
      }
      case 'health': {
        // Aggregated only: individual health records stay inside the Health module.
        const r = await q(`SELECT COALESCE(st."className", '—') AS cls, COALESCE(h."recordType", '—') AS type, COUNT(*) AS n,
            COUNT(*) FILTER (WHERE h."severity" = 'High') AS high, COUNT(*) FILTER (WHERE h."followUpDate" IS NOT NULL AND NOT COALESCE(h."followUpDone", false)) AS open
            FROM "HealthRecords" h JOIN "HealthRecordsStudents" l ON l."healthRecordsId" = h.id JOIN st ON st.id = l."studentsId"
            WHERE h."recordDate" >= $5::date AND h."recordDate" <= $6::date GROUP BY 1, 2 ORDER BY 1, 2`);
        columns = [{ key: 'cls', label: 'Class' }, { key: 'type', label: 'Record type' }, { key: 'n', label: 'Cases' }, { key: 'high', label: 'High severity' }, { key: 'open', label: 'Open follow-ups' }];
        rows = r.rows.map(x => ({ cls: String(x.cls), type: String(x.type), n: Number(x.n), high: Number(x.high), open: Number(x.open) }));
        break;
      }
      case 'playground': {
        const r = await zite.sql({
          query: `SELECT p."activityDate", p."activity", p."startTime", p."endTime", p."status", p."participants", p."incidentNotes", sec."sectionName", c."className", sf."fullName" AS sup
            FROM "PlaygroundSchedules" p LEFT JOIN "PlaygroundSchedulesSections" ps ON ps."playgroundSchedulesId" = p.id LEFT JOIN "Sections" sec ON sec.id = ps."sectionsId"
            LEFT JOIN "ClassesSections" cs ON cs."sectionsId" = sec.id LEFT JOIN "Classes" c ON c.id = cs."classesId"
            LEFT JOIN "PlaygroundSchedulesStaff" pf ON pf."playgroundSchedulesId" = p.id LEFT JOIN "Staff" sf ON sf.id = pf."staffId"
            WHERE p."activityDate" >= $1::date AND p."activityDate" <= $2::date AND ($3::text = '' OR c.id::text = $3::text) AND ($4::text = '' OR sec.id::text = $4::text)
            ORDER BY p."activityDate", p."startTime"`,
          params: [data.from, data.to, data.classId, data.sectionId],
        });
        columns = [{ key: 'date', label: 'Date' }, { key: 'time', label: 'Time' }, { key: 'activity', label: 'Activity' }, { key: 'class', label: 'Class' }, { key: 'sup', label: 'Supervisor' }, { key: 'status', label: 'Status' }, { key: 'participants', label: 'Participants' }, { key: 'incident', label: 'Incident' }];
        rows = r.rows.map(x => ({ date: d10(x.activityDate), time: `${x.startTime ?? ''}–${x.endTime ?? ''}`, activity: String(x.activity ?? ''), class: `${x.className ?? '—'} ${x.sectionName ?? ''}`.trim(), sup: String(x.sup ?? ''), status: String(x.status ?? ''), participants: Number(x.participants ?? 0), incident: String(x.incidentNotes ?? '') }));
        break;
      }
      case 'academicYear': {
        const r = await q(`SELECT COALESCE(NULLIF("academicYear", ''), 'Not set') AS yr, COUNT(*) AS total, COUNT(*) FILTER (WHERE "status" = 'Active') AS active,
            COUNT(*) FILTER (WHERE "gender" = 'Male') AS male, COUNT(*) FILTER (WHERE "gender" = 'Female') AS female,
            COUNT(*) FILTER (WHERE "status" = 'Transferred') AS transferred, COUNT(*) FILTER (WHERE "status" = 'Graduated') AS graduated FROM st GROUP BY 1 ORDER BY 1 DESC`);
        columns = [{ key: 'yr', label: 'Academic year' }, { key: 'total', label: 'Registered' }, { key: 'active', label: 'Active' }, { key: 'male', label: 'Male' }, { key: 'female', label: 'Female' }, { key: 'transferred', label: 'Transferred' }, { key: 'graduated', label: 'Graduated' }];
        rows = r.rows.map(x => ({ yr: String(x.yr), total: Number(x.total), active: Number(x.active), male: Number(x.male), female: Number(x.female), transferred: Number(x.transferred), graduated: Number(x.graduated) }));
        break;
      }
      case 'emis': {
        const [st, teachers, att] = await Promise.all([
          q(`SELECT COALESCE(lvl, 'Unassigned') AS lvl, COUNT(*) FILTER (WHERE "gender" = 'Male') AS male, COUNT(*) FILTER (WHERE "gender" = 'Female') AS female FROM st WHERE "status" = 'Active' GROUP BY 1 ORDER BY 1`),
          zite.sql({ query: `SELECT COUNT(*) FILTER (WHERE "gender" = 'Male') AS male, COUNT(*) FILTER (WHERE "gender" = 'Female') AS female FROM "Staff" WHERE "role" = 'Teacher' AND COALESCE("active", true)` }),
          q(`SELECT COUNT(a.id) AS total, COUNT(a.id) FILTER (WHERE a."status" IN ('Present', 'Late')) AS present FROM "StudentAttendance" a
              JOIN "StudentAttendanceStudents" l ON l."studentAttendanceId" = a.id JOIN st ON st.id = l."studentsId" WHERE a."date" >= $5::date AND a."date" <= $6::date`),
        ]);
        const a = att.rows[0] ?? {};
        const rate = Number(a.total) ? `${Math.round((Number(a.present) / Number(a.total)) * 1000) / 10}%` : '—';
        columns = [{ key: 'indicator', label: 'Indicator' }, { key: 'male', label: 'Male' }, { key: 'female', label: 'Female' }, { key: 'total', label: 'Total' }];
        rows = [
          ...st.rows.map(x => ({ indicator: `Enrollment — ${x.lvl}`, male: Number(x.male), female: Number(x.female), total: Number(x.male) + Number(x.female) })),
          { indicator: 'Teachers', male: Number(teachers.rows[0]?.male ?? 0), female: Number(teachers.rows[0]?.female ?? 0), total: Number(teachers.rows[0]?.male ?? 0) + Number(teachers.rows[0]?.female ?? 0) },
          { indicator: 'Attendance rate (period)', male: '', female: '', total: rate },
        ];
        break;
      }
    }
    await audit(context.user, 'report', 'Report', data.type, `${data.from}..${data.to}, ${rows.length} rows`);
    return { columns, rows };
  });
