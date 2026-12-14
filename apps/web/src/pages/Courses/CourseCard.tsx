import type { CourseSummary } from '@learn/shared';
import { Link } from 'react-router';
import { ProgressBar } from '../../components/ProgressBar';
import { cardLink, eyebrow } from '../../components/ui';

export function CourseCard({ course }: { course: CourseSummary }) {
  const p = course.progress;
  return (
    <Link to={`/cours/${course.slug}`} className={`${cardLink} block space-y-4 p-5`}>
      <div className="space-y-1">
        {course.subtitle && <p className={eyebrow}>{course.subtitle}</p>}
        <h3 className="text-lg font-bold leading-snug">{course.title}</h3>
        <p className="text-sm text-muted">
          {course.chapterCount} chapitre{course.chapterCount > 1 ? 's' : ''}
        </p>
      </div>
      <div className="space-y-2">
        <ProgressBar
          value={p.lessonsDone}
          max={p.lessonsTotal}
          label={`Leçons suivies, ${course.title}`}
          showCount
        />
        <ProgressBar
          value={p.questionsMastered}
          max={p.questionsTotal}
          label={`Questions maîtrisées, ${course.title}`}
          tone="success"
          size="sm"
        />
        <p className="text-xs text-muted">
          {p.lessonsDone} leçon{p.lessonsDone > 1 ? 's' : ''} suivie{p.lessonsDone > 1 ? 's' : ''} ·{' '}
          {p.questionsMastered} question{p.questionsMastered > 1 ? 's' : ''} maîtrisée
          {p.questionsMastered > 1 ? 's' : ''}
        </p>
      </div>
    </Link>
  );
}
