import React from 'react';
import { ContentBrowser } from '../../components/content/ContentBrowser';

/** Past Questions (Read Mode) → pick a subject, then a section. Authentic JUPEB questions only. */
export default function PastQuestionsScreen() {
  return (
    <ContentBrowser
      title="Past questions"
      sectionPath="/past-questions"
      yearPath="/past-questions/year"
      countLabel={(s) => {
        const n = s.counts.pastMcq + s.counts.pastTheory;
        return `${n} question${n === 1 ? '' : 's'}`;
      }}
    />
  );
}
