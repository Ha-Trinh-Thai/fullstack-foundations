import { useParams } from 'react-router-dom';
import index from 'virtual:content-index';
import { findLesson } from '../content-index/lookup';
import { NotFound } from '../app/NotFound';

// Placeholder until the reader (Task 7).
export function LessonPage() {
  const { track = '', lesson: slug = '' } = useParams();
  const lesson = findLesson(index, track, slug);
  if (!lesson) return <NotFound what="lesson" />;
  return <h1>{lesson.title}</h1>;
}
