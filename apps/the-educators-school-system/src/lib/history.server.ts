import { zite } from 'zitejs/db';
import { todayIso } from './util';

type Event = 'Admission' | 'Promotion' | 'Repeat' | 'Transfer Out' | 'Graduated' | 'Archived' | 'Reactivated' | 'Section Change';

/** Section names by id, for readable history entries. */
export async function sectionNames(ids: (string | undefined | null)[]) {
  const wanted = [...new Set(ids.filter((x): x is string => !!x))];
  if (!wanted.length) return new Map<string, string>();
  const { rows } = await zite.sql({
    query: `SELECT s.id, COALESCE(c."className" || ' ', '') || COALESCE(s."sectionName", '') AS label
            FROM "Sections" s LEFT JOIN "SectionsClasses" l ON l."sectionsId" = s.id LEFT JOIN "Classes" c ON c.id = l."classesId"
            WHERE s.id = ANY($1)`,
    params: [wanted],
  });
  return new Map(rows.map(r => [String(r.id), String(r.label ?? '').trim()]));
}

/** Records a student's enrollment event (ported from Project 2's enrollment history). Never blocks the action it describes. */
export async function logHistory(actorEmail: string, entries: { studentId: string; name: string; event: Event; from?: string; to?: string; notes?: string }[]) {
  if (!entries.length) return;
  try {
    const { records } = await zite.academicYears.findAll({ filters: { isCurrent: true }, limit: 1 });
    const year = records[0]?.yearName ?? '';
    for (let i = 0; i < entries.length; i += 100) {
      await zite.studentHistory.bulkCreate({
        records: entries.slice(i, i + 100).map(e => ({
          label: `${e.name} · ${e.event}`, student: [e.studentId], eventType: e.event, effectiveDate: todayIso(),
          fromSection: e.from ?? '', toSection: e.to ?? '', academicYear: year, notes: e.notes ?? '', recordedBy: actorEmail,
        })),
      });
    }
  } catch (err) {
    console.error('history log failed', err);
  }
}
