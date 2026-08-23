import * as XLSX from 'xlsx';
import { uid } from '@/lib/seed';

const HEADERS = [
  'Question Text', 'Type', 'Option A', 'Option B', 'Option C', 'Option D', 'Option E', 'Option F', 'Correct Answer', 'Author', 'Group',
];

export function downloadQuestionTemplate() {
  const rows = [
    HEADERS,
    ['Is the sky blue?', 'mc', 'True', 'False', '', '', '', '', 'False', 'Coach Mira', 'Science'],
    ['What is 2 + 2?', 'mc', '3', '4', '5', '6', '', '', '4', 'Coach David', 'Math'],
    ['Explain active recall in your own words.', 'essay', '', '', '', '', '', '', '', 'Coach Lena', 'Pedagogy'],
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 42 }, { wch: 10 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 18 }, { wch: 16 }, { wch: 16 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Questions');
  XLSX.writeFile(wb, 'question_bank_template.xlsx');
}

function findCol(header, names, fallback) {
  for (const n of names) {
    const i = header.indexOf(n.toLowerCase());
    if (i >= 0) return i;
  }
  return fallback;
}

export async function parseQuestionsFromFile(file, fallbackAuthor = 'Imported') {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  if (!ws) throw new Error('No sheet found in the file.');
  const matrix = XLSX.utils.sheet_to_json(ws, { header: 1, blankrows: false });
  if (!matrix.length) throw new Error('The file is empty.');

  const header = matrix[0].map((h) => String(h ?? '').trim().toLowerCase());
  const c = {
    text: findCol(header, ['question text', 'question'], 0),
    type: findCol(header, ['type'], 1),
    oa: findCol(header, ['option a', 'a'], 2),
    ob: findCol(header, ['option b', 'b'], 3),
    oc: findCol(header, ['option c', 'c'], 4),
    od: findCol(header, ['option d', 'd'], 5),
    oe: findCol(header, ['option e', 'e'], 6),
    of: findCol(header, ['option f', 'f'], 7),
    correct: findCol(header, ['correct answer', 'correct', 'answer'], 8),
    author: findCol(header, ['author', 'trainer'], 9),
    group: findCol(header, ['group', 'tag', 'category'], 10),
  };

  const now = new Date().toISOString();
  const out = [];
  matrix.slice(1).forEach((r) => {
    const text = String(r[c.text] ?? '').trim();
    if (!text) return;
    const rawType = String(r[c.type] ?? 'mc').trim().toLowerCase();
    const isEssay = rawType.includes('essay');
    const options = [c.oa, c.ob, c.oc, c.od, c.oe, c.of]
      .map((i) => String(r[i] ?? '').trim())
      .filter(Boolean);
    const correctAnswer = isEssay ? '' : String(r[c.correct] ?? '').trim();
    const author = String(r[c.author] ?? '').trim() || fallbackAuthor;
    out.push({
      id: uid(),
      text,
      type: isEssay ? 'essay' : 'mc',
      options: isEssay ? [] : options.length ? options : ['', ''],
      correctAnswer,
      authorTrainerName: author,
      group: String(r[c.group] ?? '').trim(),
      createdAt: now,
      lastModifiedAt: now,
    });
  });
  return out;
}