import { useSuspenseQuery } from '@tanstack/react-query';
import { meQuery } from './queries';
import { roleAllowed, type Role } from './util';

/** The signed-in staff member's role, and a helper to check it against a list. */
export function useRole() {
  const { data } = useSuspenseQuery(meQuery);
  const role = (data.staff?.role ?? 'Teacher') as Role;
  return { role, is: (...roles: Role[]) => roleAllowed(role, roles), school: data.schoolName, session: data.session };
}
