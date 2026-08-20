import React, { useEffect, useState } from 'react';
import { reportApi } from '../services/reportApi';
import type { StoredMedicalReport } from '../services/reportApi';

interface Props {
  onViewReport: (id: string) => void;
}

export const PreviousReports: React.FC<Props> = ({ onViewReport }) => {
  const [reports, setReports] = useState<StoredMedicalReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchReports = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await reportApi.getReports();
      setReports(data);
    } catch (err) {
      console.error(err);
      setError('Unable to load previous reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  return (
    <div className="w-full max-w-4xl mx-auto p-6 bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl shadow-2xl">
      <h2 className="text-3xl font-semibold mb-6 tracking-tight text-white">Previous Screening Reports</h2>

      {loading && (
        <div className="flex flex-col gap-4 animate-pulse">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-32 bg-white/10 rounded-xl"></div>
          ))}
        </div>
      )}

      {error && !loading && (
        <div className="p-8 text-center bg-red-500/10 border border-red-500/20 rounded-2xl">
          <p className="text-red-400 mb-4">{error}</p>
          <button 
            onClick={fetchReports}
            className="px-6 py-2 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors"
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !error && reports.length === 0 && (
        <div className="p-12 text-center border-2 border-dashed border-white/10 rounded-2xl">
          <p className="text-slate-400 text-lg mb-2">No previous screening reports</p>
          <p className="text-slate-500 text-sm">Completed medical screenings will appear here.</p>
        </div>
      )}

      {!loading && !error && reports.length > 0 && (
        <div className="flex flex-col gap-4">
          {reports.map(report => (
            <div key={report.sessionId} className="p-6 bg-slate-800/50 hover:bg-slate-800/80 border border-white/5 rounded-xl transition-colors flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h3 className="text-xl font-medium text-white mb-1">
                  📋 Medical Screening
                </h3>
                <div className="text-sm text-slate-400 space-y-1">
                  <p><span className="text-slate-500">Patient:</span> {report.patient?.name || 'Unknown'}</p>
                  <p><span className="text-slate-500">Age:</span> {report.patient?.age || 'Not collected'}</p>
                  <p><span className="text-slate-500">Chief concern:</span> {report.chiefConcern || 'None'}</p>
                </div>
                <div className="mt-3 text-xs text-slate-500">
                  {new Date(report.generatedAt).toLocaleDateString(undefined, { 
                    year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' 
                  })}
                </div>
              </div>
              
              <button 
                onClick={() => onViewReport(report.sessionId)}
                className="px-6 py-3 bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 border border-blue-500/30 rounded-lg transition-all w-full sm:w-auto font-medium"
              >
                View Report
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
