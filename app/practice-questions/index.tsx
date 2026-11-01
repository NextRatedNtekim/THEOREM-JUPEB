import React from 'react';
import { ContentBrowser } from '../../components/content/ContentBrowser';

/** Practice Questions → pick a subject, then a section. THEOREM-written questions only. */
export default function PracticeQuestionsScreen() {
  return (
    <ContentBrowser
      title="Practice questions"
      sectionPath="/practice-questions"
      countLabel={(s) => {
        const n = s.counts.practiceMcq + s.counts.practiceTheory;
        return `${n} question${n === 1 ? '' : 's'}`;
      }}
    />
  );
}
