export interface MedicalReport {
  patient: {
    name: string | null;
    age: number | null;
    weight: number | null;
  };

  chiefConcern: string | null;

  symptoms: Array<{
    name: string;
    duration: string | null;
    severity: string | null;
  }>;

  associatedSymptoms: string[];

  medicalHistory: string[];

  medications: string[];

  allergies: string[];

  redFlags: string[];

  summary: string;

  screeningAssessment: string;

  recommendations: string[];

  nextSteps: string[];

  disclaimer: string;

  generatedAt: string;
}
