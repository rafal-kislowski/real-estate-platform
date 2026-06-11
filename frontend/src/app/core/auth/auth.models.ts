export type UserRole = 'USER' | 'AGENT' | 'ADMIN';

export interface AuthUser {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber: string | null;
  whatsAppNumber: string | null;
  linkedInUrl: string | null;
  avatarUrl: string | null;
  position: string | null;
  displayName: string;
  role: UserRole;
}

export interface AuthResponse {
  user: AuthUser;
}

export interface CsrfTokenResponse {
  headerName: string;
  parameterName: string;
  token: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}
