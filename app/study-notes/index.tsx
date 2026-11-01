import React from 'react';
import { ContentBrowser } from '../../components/content/ContentBrowser';

/** Study Notes → pick a subject, then a section (e.g. CHE 001). */
export default function StudyNotesScreen() {
  return (
    <ContentBrowser
      title="Study notes"
      sectionPath="/study-notes"
      countLabel={(s) => `${s.noteCount} note${s.noteCount === 1 ? '' : 's'}`}
    />
  );
}
