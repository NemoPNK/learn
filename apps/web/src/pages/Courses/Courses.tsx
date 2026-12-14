import { useQuery } from '@tanstack/react-query';
import { ErrorState, Loading } from '../../components/PageState';
import { api } from '../../lib/queries';
import { CourseCard } from './CourseCard';

export function Courses() {
  const q = useQuery({ queryKey: ['courses'], queryFn: api.courses });
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorState error={q.error} />;
  return (
    <div className="space-y-6">
      <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight md:text-4xl">Cours</h1>
      <ul className="space-y-3">
        {q.data.map((c) => (
          <li key={c.slug}>
            <CourseCard course={c} />
          </li>
        ))}
      </ul>
    </div>
  );
}
