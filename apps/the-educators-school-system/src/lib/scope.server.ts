export type ScopeFilters = { academicYear: string; level: string; classId: string; sectionId: string };

/** Students matching the filters, with their section, class and level. $1–$4 are the filters; $5/$6 (from/to dates) are always passed. */
export const STUDENT_SCOPE = `st AS (
  SELECT s.id, s."fullName", s."gender", s."status", s."admissionDate", s."academicYear", s."admissionNumber", s."dateOfBirth",
    s."guardianName", s."guardianPhone", sec.id AS sid, sec."sectionName", c.id AS cid, c."className", c."educationalLevel" AS lvl
  FROM "Students" s
  LEFT JOIN "SectionsStudents" ss ON ss."studentsId" = s.id LEFT JOIN "Sections" sec ON sec.id = ss."sectionsId"
  LEFT JOIN "ClassesSections" cs ON cs."sectionsId" = sec.id LEFT JOIN "Classes" c ON c.id = cs."classesId"
  WHERE ($1::text = '' OR s."academicYear" = $1::text) AND ($2::text = '' OR c."educationalLevel" = $2::text)
    AND ($3::text = '' OR c.id::text = $3::text) AND ($4::text = '' OR sec.id::text = $4::text)
    AND ($5::text IS NULL OR $6::text IS NULL OR TRUE))`;

export const scopeParams = (f: ScopeFilters) => [f.academicYear, f.level, f.classId, f.sectionId];

