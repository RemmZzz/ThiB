import { useMemo, useState } from 'react';
import { Card, EmptyState, Pagination, Select } from '@/components/ui/Primitives';
import { examTrend, historyPage } from '@/engines/examHistory';
import { asPercent } from '@/features/practice/practiceRoutes';
import type { ExamResult } from '@/schemas/learning';

const dateLabel = (day: string) => day.split('-').reverse().join('/');
const ordinal = (day: string) => Date.parse(day) / 86_400_000;
type Point = ReturnType<typeof examTrend>[number];

function LineChart({ points }: { points: Point[] }) {
  const start = ordinal(points[0].day);
  const span = ordinal(points[points.length - 1].day) - start;
  const x = (day: string) => (span ? 2 + ((ordinal(day) - start) / span) * 96 : 50);
  const y = (ratio: number) => 36.5 - ratio * 33;
  const path = points
    .map(
      ({ day, accuracy }, index) =>
        (index > 0 && ordinal(day) - ordinal(points[index - 1].day) === 1 ? 'L' : 'M') +
        x(day) +
        ',' +
        y(accuracy),
    )
    .join(' ');
  return (
    <figure className="stack trend-figure">
      <figcaption>
        <strong>Độ chính xác trung bình theo ngày thi</strong>
      </figcaption>
      <div className="trend-plot">
        <div className="trend-axis small muted" aria-hidden="true">
          <span>100%</span>
          <span>50%</span>
          <span>0%</span>
        </div>
        <div className="trend-svg">
          <svg
            viewBox="0 0 100 40"
            preserveAspectRatio="none"
            role="img"
            aria-label="Biểu đồ tỷ lệ đúng từ 0 đến 100%. Số liệu theo ngày xuất hiện ở bên dưới."
          >
            {[0, 0.5, 1].map((ratio) => (
              <line
                key={ratio}
                className="trend-grid"
                x1="2"
                x2="98"
                y1={y(ratio)}
                y2={y(ratio)}
                vectorEffect="non-scaling-stroke"
              />
            ))}
            <path
              d={path}
              fill="none"
              stroke="var(--link)"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {points.map((point) => (
            <span
              className="trend-point"
              key={point.day}
              aria-hidden="true"
              style={{ left: x(point.day) + '%', top: (y(point.accuracy) / 40) * 100 + '%' }}
              title={
                dateLabel(point.day) +
                ' · ' +
                asPercent(point.accuracy, true) +
                ' · ' +
                point.count +
                ' bài'
              }
            />
          ))}
        </div>
      </div>
      <div className="trend-dates small muted">
        <div className={span > 0 ? 'row spread' : 'trend-single-date'}>
          <span>{dateLabel(points[0].day)}</span>
          {span > 0 && <span>{dateLabel(points[points.length - 1].day)}</span>}
        </div>
        <p>Ngày hoàn thành</p>
      </div>
      <p className="small muted">
        Mỗi điểm là một ngày có bài thi. Các ngày không có kết quả để trống.
      </p>
    </figure>
  );
}

export function ExamTrends({ results }: { results: readonly ExamResult[] }) {
  const [days, setDays] = useState(30);
  const [mode, setMode] = useState('');
  const [page, setPage] = useState(0);
  const points = useMemo(
    () =>
      examTrend(
        results.filter((result) => !mode || result.config.mode === mode),
        days,
      ),
    [results, days, mode],
  );
  const newest = useMemo(() => [...points].reverse(), [points]);
  const visible = historyPage(newest, page, 7);
  const max = Math.max(1, ...visible.items.map((item) => item.count));
  const totals = points.reduce(
    (sum, item) => ({
      correct: sum.correct + item.correct,
      wrong: sum.wrong + item.wrong,
      blank: sum.blank + item.unanswered,
    }),
    { correct: 0, wrong: 0, blank: 0 },
  );
  return (
    <Card className="stack">
      <h2>Xu hướng kết quả thi</h2>
      <div className="fields">
        <Select
          label="Khoảng thời gian biểu đồ"
          value={days}
          onChange={(event) => {
            setDays(Number(event.target.value));
            setPage(0);
          }}
        >
          <option value={7}>7 ngày</option>
          <option value={30}>30 ngày</option>
          <option value={90}>90 ngày</option>
          <option value={0}>Toàn bộ</option>
        </Select>
        <Select
          label="Loại đề trong biểu đồ"
          value={mode}
          onChange={(event) => {
            setMode(event.target.value);
            setPage(0);
          }}
        >
          <option value="">Tất cả</option>
          <option value="random">Luyện ngẫu nhiên</option>
          <option value="official">Mô phỏng sát hạch</option>
        </Select>
      </div>
      {!points.length ? (
        <EmptyState title="Chưa có kết quả trong khoảng này" />
      ) : (
        <>
          <LineChart points={points} />
          <div className="stack">
            <h3>Phân bố câu trả lời trong khoảng đã chọn</h3>
            <div className="distribution" aria-hidden="true">
              <span className="chart-correct" style={{ flex: totals.correct }} />
              <span className="chart-wrong" style={{ flex: totals.wrong }} />
              <span className="chart-blank" style={{ flex: totals.blank }} />
            </div>
            <p>
              {totals.correct} đúng · {totals.wrong} sai · {totals.blank} bỏ trống
            </p>
          </div>
          <details className="phase-details" open>
            <summary>Số bài và câu trả lời theo ngày</summary>
            <div className="stack phase-details-body">
              {visible.items.map((item) => (
                <div className="daily-chart-row" key={item.day}>
                  <time dateTime={item.day}>{dateLabel(item.day)}</time>
                  <div className="stack daily-bars" aria-hidden="true">
                    <div className="daily-chart-track">
                      <span style={{ width: asPercent(item.count / max) }} />
                    </div>
                    <div className="distribution">
                      <span className="chart-correct" style={{ flex: item.correct }} />
                      <span className="chart-wrong" style={{ flex: item.wrong }} />
                      <span className="chart-blank" style={{ flex: item.unanswered }} />
                    </div>
                  </div>
                  <p>
                    {item.count} bài · {asPercent(item.accuracy, true)} · {item.correct} đúng ·{' '}
                    {item.wrong} sai · {item.unanswered} bỏ trống
                  </p>
                </div>
              ))}
              <small className="muted">
                Thanh trên so sánh số bài giữa các ngày đang hiển thị. Thanh dưới biểu thị phần
                đúng, sai và bỏ trống trong ngày.
              </small>
              <Pagination
                page={visible.index + 1}
                totalPages={visible.count}
                onChange={(next) => setPage(next - 1)}
              />
            </div>
          </details>
        </>
      )}
    </Card>
  );
}
