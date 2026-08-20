import { useState } from 'react';
import { CallInterface } from './components/CallInterface';
import { MedicalReport } from './components/MedicalReport';
import { PreviousReports } from './components/PreviousReports';
import { useWebSocket } from './hooks/useWebSocket';
import { reportApi } from './services/reportApi';
import type { StoredMedicalReport } from './services/reportApi';

type ViewState = 'new_screening' | 'previous_reports' | 'view_report';

function App() {
  const ws = useWebSocket();
  const [currentView, setCurrentView] = useState<ViewState>('new_screening');
  const [selectedReport, setSelectedReport] = useState<StoredMedicalReport | null>(null);

  // If there's an active call report, that takes precedence
  if (ws.report) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-50 relative overflow-hidden font-sans p-6">
        <button 
          onClick={() => window.location.reload()} 
          className="mb-6 text-blue-400 hover:text-blue-300 font-medium"
        >
          ← Start New Screening
        </button>
        <MedicalReport report={ws.report} />
      </div>
    );
  }

  const handleViewReport = async (id: string) => {
    try {
      const report = await reportApi.getReport(id);
      setSelectedReport(report);
      setCurrentView('view_report');
    } catch (err) {
      console.error('Failed to load report details', err);
      alert('Failed to load report details. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 flex flex-col relative overflow-hidden font-sans">
      {/* Background gradients */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-blue-600/20 blur-[120px]"></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-600/20 blur-[120px]"></div>
      </div>
      
      {/* Header */}
      <header className="w-full p-6 border-b border-white/5 backdrop-blur-md bg-black/10 relative z-10">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
          <h1 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
            HealthCare AI
          </h1>
          
          <div className="flex bg-white/5 p-1 rounded-lg">
            <button
              onClick={() => setCurrentView('new_screening')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                currentView === 'new_screening' 
                  ? 'bg-blue-500 text-white shadow-md' 
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              New Screening
            </button>
            <button
              onClick={() => setCurrentView('previous_reports')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                currentView === 'previous_reports' || currentView === 'view_report'
                  ? 'bg-blue-500 text-white shadow-md' 
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              Previous Reports
            </button>
          </div>
          
          <div className="hidden sm:flex items-center gap-3">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
            <span className="text-sm font-medium text-slate-300">System Online</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col w-full max-w-7xl mx-auto p-6 lg:p-12 items-center justify-center relative z-10">
        {currentView === 'new_screening' && (
          <CallInterface ws={ws} />
        )}
        
        {currentView === 'previous_reports' && (
          <PreviousReports onViewReport={handleViewReport} />
        )}

        {currentView === 'view_report' && selectedReport && (
          <div className="w-full">
            <button 
              onClick={() => setCurrentView('previous_reports')} 
              className="mb-6 text-blue-400 hover:text-blue-300 font-medium"
            >
              ← Back to Reports
            </button>
            <MedicalReport report={selectedReport} />
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
