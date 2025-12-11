import { API_ENDPOINTS } from '@/constants/api';
import { api } from './api';

export type QrClaimSuccess = { ok: true };

export async function claimQrSession(code: string): Promise<QrClaimSuccess> {
  const res = await api.post(API_ENDPOINTS.QR_CLAIM, { code });
  return res.data;
}

