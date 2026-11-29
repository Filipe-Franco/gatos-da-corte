import { AdminCredentials, AdminSession } from '../types/admin';
import { apiRequest, setAdminToken } from './apiClient';

interface SessionResponse extends AdminSession { token: string }

export const adminAuthRepository = {
  async signIn({ email, password }: AdminCredentials): Promise<AdminSession> {
    const response = await apiRequest<SessionResponse>('/admin/session', {
      method: 'POST', body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
    });
    // O contexto recebe só os dados do admin; o token fica encapsulado no cliente HTTP.
    setAdminToken(response.token);
    return { email: response.email, name: response.name };
  },
  async signOut(): Promise<void> {
    try { await apiRequest<void>('/admin/session', { method: 'DELETE' }); }
    finally { setAdminToken(null); }
  },
  async resetPassword(email: string, resetCode: string, newPassword: string): Promise<void> {
    await apiRequest<void>('/admin/password-reset', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim().toLowerCase(), resetCode, newPassword }),
    });
  },
};
