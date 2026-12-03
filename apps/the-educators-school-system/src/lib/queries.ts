import { queryOptions } from '@tanstack/react-query';
import { getMe, getStructure } from './core.functions';
import { listStudents } from './students.functions';

export const meQuery = queryOptions({ queryKey: ['staff', 'me'], queryFn: () => getMe() });
export const structureQuery = queryOptions({ queryKey: ['structure'], queryFn: () => getStructure() });

/** Every write that changes classes, sections, subjects or staff invalidates ['structure'] too. */
export const STRUCTURE_KEYS = [['structure'], ['staff']] as const;
export const studentsQuery = queryOptions({ queryKey: ['students', 'list'], queryFn: () => listStudents() });
