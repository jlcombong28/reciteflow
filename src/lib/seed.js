import { loadData, saveData } from './storage';

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export const DEFAULT_TRAINERS = [
  'LESTER',
  'Coach Mira',
  'Coach David',
  'Coach Lena',
];

export const DEFAULT_QUESTIONS = [
  {
    id: uid(),
    text: 'The primary goal of formative assessment is to assign final grades.',
    type: 'mc',
    options: ['True', 'False'],
    correctAnswer: 'False',
    authorTrainerName: 'Coach Mira',
    createdAt: new Date().toISOString(),
    lastModifiedAt: new Date().toISOString(),
  },
  {
    id: uid(),
    text: 'Which technique best supports active recall during a training session?',
    type: 'mc',
    options: ['Rereading slides silently', 'Spaced retrieval practice', 'Highlighting notes', 'Cramming the night before'],
    correctAnswer: 'Spaced retrieval practice',
    authorTrainerName: 'Coach David',
    createdAt: new Date().toISOString(),
    lastModifiedAt: new Date().toISOString(),
  },
  {
    id: uid(),
    text: 'Describe how you would handle a participant who repeatedly dominates the discussion.',
    type: 'essay',
    options: [],
    correctAnswer: '',
    authorTrainerName: 'Coach Lena',
    createdAt: new Date().toISOString(),
    lastModifiedAt: new Date().toISOString(),
  },
  {
    id: uid(),
    text: 'Bloom\u2019s taxonomy places "Creating" at the highest cognitive level.',
    type: 'mc',
    options: ['True', 'False'],
    correctAnswer: 'True',
    authorTrainerName: 'Coach Mira',
    createdAt: new Date().toISOString(),
    lastModifiedAt: new Date().toISOString(),
  },
  {
    id: uid(),
    text: 'Which of these is a characteristic of an effective learning objective?',
    type: 'mc',
    options: ['Vague and broad', 'Measurable and specific', 'Focused on the instructor', 'Impossible to assess'],
    correctAnswer: 'Measurable and specific',
    authorTrainerName: 'Coach David',
    createdAt: new Date().toISOString(),
    lastModifiedAt: new Date().toISOString(),
  },
  {
    id: uid(),
    text: 'Explain the difference between intrinsic and extrinsic motivation and give one classroom example of each.',
    type: 'essay',
    options: [],
    correctAnswer: '',
    authorTrainerName: 'Coach Lena',
    createdAt: new Date().toISOString(),
    lastModifiedAt: new Date().toISOString(),
  },
];

export function ensureSeed() {
  if (loadData('trainers', null) == null) {
    saveData('trainers', DEFAULT_TRAINERS.map((name) => ({ id: uid(), name, createdAt: new Date().toISOString() })));
  }
  if (loadData('questions', null) == null) {
    saveData('questions', DEFAULT_QUESTIONS);
  }
  if (loadData('questionSets', null) == null) {
    const qs = loadData('questions', []);
    saveData('questionSets', [
      {
        id: uid(),
        name: 'Module 1 Review',
        questionIds: qs.slice(0, 3).map((q) => q.id),
        createdAt: new Date().toISOString(),
      },
      {
        id: uid(),
        name: 'Final Drill',
        questionIds: qs.slice(2).map((q) => q.id),
        createdAt: new Date().toISOString(),
      },
    ]);
  }
  if (loadData('sessions', null) == null) {
    saveData('sessions', []);
  }
}