/**
 * UserContext — shared auth context for the app shell.
 *
 * Extracted here so that app/(app)/layout.tsx can export ONLY
 * the default layout component (what Next.js expects), while
 * child components can still import useUser from this module.
 */
'use client';

import { createContext, useContext } from 'react';

export interface UserSession {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'ANALYST' | 'VIEWER';
  workspaceId: string;
  workspaceName: string;
}

export const UserContext = createContext<UserSession | null>(null);

export function useUser(): UserSession | null {
  return useContext(UserContext);
}
