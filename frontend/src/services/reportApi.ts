import type { MedicalReport } from '../types/socket';

export interface StoredMedicalReport extends Omit<MedicalReport, 'generatedAt'> {
  sessionId: string;
  generatedAt: string;
  status?: string;
}

const API_BASE = import.meta.env.VITE_API_URL || 'https://healthcare-ai-ade8.onrender.com/api';

export const reportApi = {
  getReports: async (): Promise<StoredMedicalReport[]> => {
    const res = await fetch(`${API_BASE}/reports`);
    if (!res.ok) {
      throw new Error(`Failed to fetch reports: ${res.statusText}`);
    }
    const data = await res.json();
    return data.reports || [];
  },

  getReport: async (id: string): Promise<StoredMedicalReport> => {
    const res = await fetch(`${API_BASE}/reports/${id}`);
    if (!res.ok) {
      throw new Error(`Failed to fetch report: ${res.statusText}`);
    }
    const data = await res.json();
    return data.report;
  }
};
