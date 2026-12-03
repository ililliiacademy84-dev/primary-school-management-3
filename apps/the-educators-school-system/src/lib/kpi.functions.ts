import { z } from 'zod';
import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { requireRole, ALL } from './access.server';
import { STUDENT_SCOPE, scopeParams } from './scope.server';

export const kpiFilters = z.object({
  academicYear: z.string().default(''),
  level: z.string().default(''),
  classId: z.string().default(''),
  sectionId: z.string().default(''),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
export type KpiFilters = z.infer<typeof kpiFilters>;

export const getKpis = signedInFn({ method: 'GET', description: 'School KPIs and charts from live records, filtered by year, level, class and dates' })
  .validator(kpiFilters)
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ALL);
    const p = [...scopeParams(data), data.from, data.to];
    const q = (sql: string) => zite.sql({ query: `WITH ${STUDENT_SCOPE} ${sql}`, params: p });
    const [totals, byLevel, byGrade, monthly, trend, health, play, staff, structure] = await Promise.all([
      q(`SELECT COUNT(*) FILTER (WHERE "status" = 'Active') AS total,
          COUNT(*) FILTER (WHERE "status" = 'Active' AND "gender" = 'Male') AS male,
          COUNT(*) FILTER (WHERE "status" = 'Active' AND "gender" = 'Female') AS female,
          COUNT(*) FILTER (WHERE "admissionDate" >= $5::date AND "admissionDate" <= $6::date) AS enrolled FROM st`),
      q(`SELECT COALESCE(lvl, 'Unassigned') AS name, COUNT(*) AS n FROM st WHERE "status" = 'Active' GROUP BY 1 ORDER BY 1`),
      q(`SELECT COALESCE("className", 'Unassigned') AS name, COUNT(*) FILTER (WHERE "gender" = 'Male') AS male, COUNT(*) FILTER (WHERE "gender" = 'Female') AS female
          FROM st WHERE "status" = 'Active' GROUP BY 1 ORDER BY 1`),
      q(`SELECT to_char("admissionDate", 'YYYY-MM') AS month, COUNT(*) AS n FROM st
          WHERE "admissionDate" >= ($6::date - INTERVAL '11 months') AND "admissionDate" <= $6::date GROUP BY 1 ORDER BY 1`),
      q(`SELECT to_char(a."date", 'YYYY-MM-DD') AS day, COUNT(*) AS total, COUNT(*) FILTER (WHERE a."status" IN ('Present', 'Late')) AS present
          FROM "StudentAttendance" a JOIN "StudentAttendanceStudents" l ON l."studentAttendanceId" = a.id JOIN st ON st.id = l."studentsId"
          WHERE a."date" >= $5::date AND a."date" <= $6::date GROUP BY 1 ORDER BY 1`),
      q(`SELECT COALESCE(h."recordType", 'Other') AS name, COUNT(*) AS n FROM "HealthRecords" h
          JOIN "HealthRecordsStudents" l ON l."healthRecordsId" = h.id JOIN st ON st.id = l."studentsId"
          WHERE h."recordDate" >= $5::date AND h."recordDate" <= $6::date GROUP BY 1`),
      q(`SELECT COALESCE(p."status", 'Scheduled') AS name, COUNT(*) AS n, COALESCE(SUM(p."participants"), 0) AS participants FROM "PlaygroundSchedules" p
          WHERE p."activityDate" >= $5::date AND p."activityDate" <= $6::date
            AND ($4::text = '' OR EXISTS (SELECT 1 FROM "PlaygroundSchedulesSections" x WHERE x."playgroundSchedulesId" = p.id AND x."sectionsId"::text = $4::text))
          GROUP BY 1`),
      zite.sql({ query: `SELECT COUNT(*) FILTER (WHERE "role" = 'Teacher' AND COALESCE("active", true)) AS teachers FROM "Staff"` }),
      zite.sql({ query: `SELECT (SELECT COUNT(*) FROM "Sections") AS classrooms, (SELECT COUNT(DISTINCT "educationalLevel") FROM "Classes" WHERE "educationalLevel" IS NOT NULL) AS levels` }),
    ]);
    const t = totals.rows[0] ?? {};
    const trendRows = trend.rows.map(r => ({ day: String(r.day), rate: Number(r.total) ? Math.round((Number(r.present) / Number(r.total)) * 1000) / 10 : 0 }));
    const sumTotal = trend.rows.reduce((a, r) => a + Number(r.total), 0);
    const sumPresent = trend.rows.reduce((a, r) => a + Number(r.present), 0);
    return {
      total: Number(t.total ?? 0), male: Number(t.male ?? 0), female: Number(t.female ?? 0), enrolled: Number(t.enrolled ?? 0),
      teachers: Number(staff.rows[0]?.teachers ?? 0), classrooms: Number(structure.rows[0]?.classrooms ?? 0), levels: Number(structure.rows[0]?.levels ?? 0),
      attendanceRate: sumTotal ? Math.round((sumPresent / sumTotal) * 1000) / 10 : null,
      latestDayRate: trendRows.at(-1) ?? null,
      byLevel: byLevel.rows.map(r => ({ name: String(r.name), value: Number(r.n) })),
      byGrade: byGrade.rows.map(r => ({ name: String(r.name), male: Number(r.male), female: Number(r.female) })),
      monthly: monthly.rows.map(r => ({ month: String(r.month), value: Number(r.n) })),
      trend: trendRows,
      health: health.rows.map(r => ({ name: String(r.name), value: Number(r.n) })),
      healthTotal: health.rows.reduce((a, r) => a + Number(r.n), 0),
      playground: play.rows.map(r => ({ name: String(r.name), value: Number(r.n), participants: Number(r.participants) })),
      playgroundTotal: play.rows.reduce((a, r) => a + Number(r.n), 0),
    };
  });
