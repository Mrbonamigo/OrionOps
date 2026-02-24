export type AuthUser = {
  id: string;
  email: string;
  name?: string | null;
  [key: string]: unknown;
};
