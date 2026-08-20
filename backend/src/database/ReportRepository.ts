import { getDatabase } from './mongodb';
import { MedicalReport } from '../core/MedicalReport';

export interface StoredMedicalReport extends Omit<MedicalReport, 'generatedAt'> {
  sessionId: string;
  generatedAt: Date | string;
}

export class ReportRepository {
  private get collection() {
    const db = getDatabase();
    if (!db) return null;
    return db.collection<StoredMedicalReport>('medical_reports');
  }

  async saveReport(report: StoredMedicalReport): Promise<void> {
    const col = this.collection;
    if (!col) return;

    try {
      await col.updateOne(
        { sessionId: report.sessionId },
        { $setOnInsert: report },
        { upsert: true }
      );
    } catch (err) {
      console.error(`[DB ERROR] Failed to save report for session ${report.sessionId}:`, err);
    }
  }

  async getReports(): Promise<StoredMedicalReport[]> {
    const col = this.collection;
    if (!col) return [];

    try {
      return await col.find({}, {
        projection: {
          sessionId: 1,
          patient: 1,
          chiefConcern: 1,
          generatedAt: 1,
          status: 1
        },
        sort: { generatedAt: -1 }
      }).toArray();
    } catch (err) {
      console.error(`[DB ERROR] Failed to get reports:`, err);
      return [];
    }
  }

  async getReportBySessionId(sessionId: string): Promise<StoredMedicalReport | null> {
    const col = this.collection;
    if (!col) return null;

    try {
      return await col.findOne({ sessionId });
    } catch (err) {
      console.error(`[DB ERROR] Failed to get report for session ${sessionId}:`, err);
      return null;
    }
  }
}

export const reportRepository = new ReportRepository();
