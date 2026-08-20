import { Request, Response } from 'express';
import { reportRepository } from '../database/ReportRepository';
import { sessionRepository } from '../database/SessionRepository';

export const getReports = async (req: Request, res: Response) => {
  try {
    const reports = await reportRepository.getReports();
    res.json({ reports });
  } catch (error) {
    console.error('[API ERROR] Failed to fetch reports:', error);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
};

export const getReportById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params; // Using sessionId as the identifier
    const report = await reportRepository.getReportBySessionId(id);
    
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }
    
    res.json({ report });
  } catch (error) {
    console.error(`[API ERROR] Failed to fetch report ${req.params.id}:`, error);
    res.status(500).json({ error: 'Failed to fetch report' });
  }
};

export const getSessionById = async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const session = await sessionRepository.getSession(sessionId);
    
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }
    
    res.json({ session });
  } catch (error) {
    console.error(`[API ERROR] Failed to fetch session ${req.params.sessionId}:`, error);
    res.status(500).json({ error: 'Failed to fetch session' });
  }
};
