import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { BackLink, ErrorState, Loading } from '../../components/PageState';
import { QuestionRunner } from '../../components/QuestionRunner';
import { btn } from '../../components/ui';
import { api } from '../../lib/queries';

export function Quiz() {
  const { course = '', chapter = '' } = useParams();
  const q = useQuery({
    queryKey: ['quiz', course, chapter],
    queryFn: () => api.quiz(course, chapter),
    staleTime: Infinity,
  });
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorState error={q.error} />;
  const chapterUrl = `/cours/${course}/${chapter}`;

  return (
    <QuestionRunner
      questions={q.data.questions}
      context="QUIZ"
      header={<BackLink to={chapterUrl}>Chapitre</BackLink>}
      end={({ correct, total }) => (
        <div className="space-y-6">
          <p className="text-muted">
            {correct / total >= 0.8
              ? 'Très bien. Ces questions reviendront dans quelques jours pour être sûr que ça tient.'
              : 'Relis la fiche du chapitre, puis retente : les questions ratées reviennent dès demain.'}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Link to={`${chapterUrl}/fiche`} className={btn.primary}>
              Lire la fiche
            </Link>
            <Link to={chapterUrl} className={btn.secondary}>
              Retour au chapitre
            </Link>
          </div>
        </div>
      )}
    />
  );
}
