import React from 'react';
import type { MedicalReport as MedicalReportType } from '../types/socket';
import { 
  User, 
  Calendar, 
  Activity, 
  Thermometer, 
  AlertTriangle, 
  FileText, 
  Pill, 
  ShieldAlert, 
  CheckCircle2, 
  Clock, 
  HeartPulse,
  Info
} from 'lucide-react';

interface Props {
  report: MedicalReportType;
}

export const MedicalReport: React.FC<Props> = ({ report }) => {
  const hasRedFlags = report.redFlags.length > 0 && 
                      !report.redFlags.includes("NOT COLLECTED") && 
                      !report.redFlags.some(flag => flag.toLowerCase().includes("no red"));

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 md:p-8 font-sans w-full">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 md:p-8 text-center space-y-4 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-2 bg-teal-500"></div>
          <div className="flex justify-center">
            <div className="bg-teal-50 text-teal-600 p-3 rounded-full">
              <HeartPulse size={32} />
            </div>
          </div>
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">HealthCare AI</h1>
            <h2 className="text-xl text-slate-600 font-medium mt-1">Medical Screening Report</h2>
          </div>
          <div className="flex flex-col items-center gap-1 text-sm text-slate-500">
            <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-full font-medium">For Screening Purposes Only</span>
            <span className="mt-2 text-xs">Generated: {new Date(report.generatedAt).toLocaleString()}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Left Column */}
          <div className="md:col-span-1 space-y-6">
            
            {/* Patient Info */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                <User size={16} /> Patient Profile
              </h3>
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-slate-500 font-medium">Name</p>
                  <p className="text-lg font-semibold text-slate-900">{report.patient.name || 'Not collected'}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-medium">Age</p>
                  <p className="text-slate-900 flex items-center gap-2">
                    <Calendar size={16} className="text-slate-400" /> 
                    {report.patient.age ? `${report.patient.age} years` : 'Not collected'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-medium">Weight</p>
                  <p className="text-slate-900 flex items-center gap-2">
                    <Activity size={16} className="text-slate-400" />
                    {report.patient.weight ? `${report.patient.weight} kg` : 'Not collected'}
                  </p>
                </div>
              </div>
            </div>

            {/* Red Flags Section */}
            <div className={`rounded-xl shadow-sm border p-6 ${hasRedFlags ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'}`}>
              <h3 className={`text-sm font-semibold uppercase tracking-wider mb-3 flex items-center gap-2 ${hasRedFlags ? 'text-red-700' : 'text-green-700'}`}>
                {hasRedFlags ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
                Red Flags
              </h3>
              
              {!hasRedFlags ? (
                <p className="text-green-800 font-medium">✓ No red-flag symptoms reported</p>
              ) : (
                <div className="space-y-2">
                  <p className="text-red-800 font-bold">⚠ Potential Red Flags</p>
                  <ul className="list-disc pl-5 text-red-700 space-y-1">
                    {report.redFlags.map((flag, idx) => (
                      <li key={idx}>{flag}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

          </div>

          {/* Right Column */}
          <div className="md:col-span-2 space-y-6">
            
            {/* Chief Concern */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 border-l-4 border-l-teal-500">
              <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                <Thermometer size={16} /> Chief Concern
              </h3>
              <p className="text-xl font-medium text-slate-900">
                {report.chiefConcern || 'Not collected'}
              </p>
            </div>

            {/* Symptoms */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                <Activity size={16} /> Symptoms
              </h3>
              {report.symptoms.length === 0 ? (
                <p className="text-slate-500 italic">Not collected</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {report.symptoms.map((sym, idx) => (
                    <div key={idx} className="bg-slate-50 border border-slate-100 rounded-lg p-3">
                      <p className="font-semibold text-slate-800 flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-teal-500" />
                        {sym.name}
                      </p>
                      {sym.duration && (
                        <p className="text-sm text-slate-500 mt-1 flex items-center gap-1">
                          <Clock size={12} /> {sym.duration}
                        </p>
                      )}
                      {sym.severity && (
                        <p className="text-sm text-slate-500 flex items-center gap-1">
                          <Activity size={12} /> {sym.severity}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Grid for Medical History, Meds, Allergies, Associated */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
                <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <Info size={16} /> Associated Symptoms
                </h3>
                {report.associatedSymptoms.length === 0 || report.associatedSymptoms.includes("NOT COLLECTED") ? (
                  <p className="text-slate-500 italic">Not collected</p>
                ) : (
                  <ul className="space-y-1 text-slate-700">
                    {report.associatedSymptoms.map((item, idx) => (
                      <li key={idx} className="flex gap-2"><span className="text-teal-500">✓</span> {item}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
                <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <FileText size={16} /> Medical History
                </h3>
                {report.medicalHistory.length === 0 || report.medicalHistory.includes("NOT COLLECTED") ? (
                  <p className="text-slate-500 italic">Not collected</p>
                ) : (
                  <ul className="space-y-1 text-slate-700">
                    {report.medicalHistory.map((item, idx) => (
                      <li key={idx} className="flex gap-2"><span className="text-teal-500">✓</span> {item}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
                <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <Pill size={16} /> Medications
                </h3>
                {report.medications.length === 0 || report.medications.includes("NOT COLLECTED") ? (
                  <p className="text-slate-500 italic">Not collected</p>
                ) : (
                  <ul className="space-y-1 text-slate-700">
                    {report.medications.map((item, idx) => (
                      <li key={idx} className="flex gap-2"><span className="text-teal-500">✓</span> {item}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
                <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <ShieldAlert size={16} /> Allergies
                </h3>
                {report.allergies.length === 0 || report.allergies.includes("NOT COLLECTED") ? (
                  <p className="text-slate-500 italic">Not collected</p>
                ) : (
                  <ul className="space-y-1 text-slate-700">
                    {report.allergies.map((item, idx) => (
                      <li key={idx} className="flex gap-2"><span className="text-teal-500">✓</span> {item}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* AI Screening Summary */}
            <div className="bg-teal-50 rounded-xl shadow-sm border border-teal-100 p-6">
              <h3 className="text-sm font-semibold text-teal-800 uppercase tracking-wider mb-3">
                AI Screening Summary
              </h3>
              <p className="text-teal-900 leading-relaxed">
                {report.summary}
              </p>
            </div>

            {/* Next Steps */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                <Activity size={16} /> Next Steps
              </h3>
              <div className="space-y-3">
                {report.nextSteps.map((step, idx) => (
                  <div key={idx} className="flex items-start gap-3 bg-slate-50 p-3 rounded-lg border border-slate-100">
                    <div className="mt-0.5 bg-white p-1 rounded text-teal-600 shadow-sm border border-slate-200">
                      <CheckCircle2 size={16} />
                    </div>
                    <p className="text-slate-700 font-medium">{step}</p>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>

        {/* Disclaimer */}
        <div className="mt-8 bg-slate-100 rounded-xl p-5 border border-slate-200 flex items-start gap-4">
          <Info className="text-slate-400 flex-shrink-0 mt-1" size={24} />
          <p className="text-sm text-slate-500 leading-relaxed">
            <strong className="text-slate-600 font-semibold block mb-1">IMPORTANT DISCLAIMER</strong>
            {report.disclaimer}
          </p>
        </div>

      </div>
    </div>
  );
};
