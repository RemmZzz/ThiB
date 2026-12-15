import { AppLink } from '@/app/navigation';
import { Card } from '@/components/ui/Primitives';
import type { Recommendation } from '@/engines/learningAnalytics';
import { practiceHref } from './practiceRoutes';

export function LearningRecommendations({ items }: { items: readonly Recommendation[] }) {
  return (
    <Card className="stack">
      <h2>Đề xuất ôn tập</h2>
      {items.map((item) => (
        <div className="row spread stat-row" key={item.title}>
          <div>
            <strong>
              {item.title} · {item.count} câu
            </strong>
            <p className="small muted">{item.reason}</p>
          </div>
          <AppLink
            className="button secondary"
            to={item.scope ? practiceHref(item.scope) : '/exam/random?default=1'}
          >
            {item.scope ? 'Bắt đầu ôn' : 'Tạo đề'}
          </AppLink>
        </div>
      ))}
    </Card>
  );
}
