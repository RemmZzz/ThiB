import { AlertTriangle, Bookmark, Check, Circle, Flag, Timer, X, ZoomIn } from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Badge, Button, Card, IconButton } from '@/components/ui/Primitives';
import { Modal } from '@/components/ui/Overlays';
import type { Question, QuestionOption } from '@/types/bank';

export function QuestionImage({
  src,
  caption,
  description,
  onOpen,
  eager = false,
  dimensions,
}: {
  src: string;
  caption?: string;
  description: string;
  onOpen: () => void;
  eager?: boolean;
  dimensions?: ImageSource['dimensions'];
}) {
  const [failed, setFailed] = useState(false);
  return (
    <figure>
      {failed ? (
        <div className="stack">
          <p className="feedback bad" role="status">
            Không tải được ảnh. {description}
          </p>
          <Button onClick={() => setFailed(false)} aria-label={'Tải lại ' + description}>
            Tải lại ảnh
          </Button>
        </div>
      ) : (
        <button
          type="button"
          aria-label={`Phóng to: ${description}`}
          aria-haspopup="dialog"
          onClick={onOpen}
        >
          <img
            src={src}
            alt={description}
            loading={eager ? 'eager' : 'lazy'}
            decoding={eager ? 'auto' : 'async'}
            width={dimensions?.width}
            height={dimensions?.height}
            onError={() => setFailed(true)}
          />
        </button>
      )}
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

export function ImageViewer({
  src,
  description,
  onClose,
}: {
  src: string;
  description: string;
  onClose: () => void;
}) {
  const [zoom, setZoom] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <Modal wide title={description} onClose={onClose}>
      <div
        className={`viewer${zoom ? ' zoom' : ''}`}
        role="region"
        aria-label="Vùng xem ảnh"
        tabIndex={0}
      >
        {failed ? (
          <p className="feedback bad" role="alert">
            Không tải được ảnh.
          </p>
        ) : (
          <img src={src} alt={description} onError={() => setFailed(true)} />
        )}
      </div>
      <div className="row">
        <Button aria-pressed={zoom} disabled={failed} onClick={() => setZoom(!zoom)}>
          <ZoomIn aria-hidden="true" />
          {zoom ? 'Vừa khung' : 'Phóng to'}
        </Button>
        <Button onClick={onClose}>Đóng</Button>
      </div>
    </Modal>
  );
}

type AnswerProps = {
  option: QuestionOption;
  state?: 'default' | 'selected' | 'correct' | 'incorrect';
  name?: string;
  checked?: boolean;
  disabled?: boolean;
  onSelect?: (id: number) => void;
};
export function AnswerOption({
  option,
  state = 'default',
  name,
  checked,
  disabled,
  onSelect,
}: AnswerProps) {
  const className = `option ${state === 'correct' ? 'good' : state === 'incorrect' ? 'bad' : state}`;
  const content = (
    <span>
      <strong>{option.id}.</strong> {option.text}{' '}
      {state === 'correct' && (
        <Badge variant="good">
          <Check aria-hidden="true" />
          Đáp án đúng
        </Badge>
      )}
      {state === 'incorrect' && (
        <Badge variant="bad">
          <X aria-hidden="true" />
          Bạn chọn · Sai
        </Badge>
      )}
    </span>
  );
  if (!name || !onSelect) return <div className={className}>{content}</div>;
  return (
    <label className={className}>
      <input
        type="radio"
        name={name}
        value={option.id}
        checked={checked}
        disabled={disabled}
        onChange={() => onSelect(option.id)}
      />
      {content}
    </label>
  );
}

export type ImageSource = {
  path: string;
  url: string;
  label?: string;
  dimensions?: { width: number; height: number };
};
export function QuestionFigures({
  images,
  questionId,
  eager,
}: {
  images: readonly ImageSource[];
  questionId: number;
  eager?: boolean;
}) {
  const [activeImage, setActiveImage] = useState<number | null>(null);
  const description = (index: number) =>
    images[index].label
      ? `Biển ${images[index].label} của câu ${questionId}`
      : `Ảnh ${index + 1} của câu ${questionId}`;
  if (!images.length) return null;
  return (
    <div className="figures">
      {images.map((image, i) => (
        <QuestionImage
          key={image.path}
          src={image.url}
          caption={image.label ? `Biển ${image.label}` : undefined}
          description={description(i)}
          eager={eager}
          dimensions={image.dimensions}
          onOpen={() => setActiveImage(i)}
        />
      ))}
      {activeImage !== null && (
        <ImageViewer
          src={images[activeImage].url}
          description={description(activeImage)}
          onClose={() => setActiveImage(null)}
        />
      )}
    </div>
  );
}

export function QuestionFacts({
  question,
  categoryName,
  bookmarked,
  onBookmark,
  showProgress,
}: {
  question: Question;
  categoryName?: string;
  bookmarked: boolean;
  onBookmark: () => void;
  showProgress?: string;
}) {
  return (
    <div className="row spread">
      <div className="row">
        <Badge variant="info">Câu {question.id}</Badge>
        <Badge>{categoryName ?? `Chương ${question.categoryId}`}</Badge>
        {question.isCritical && (
          <Badge variant="warn">
            <AlertTriangle aria-hidden="true" />
            Điểm liệt
          </Badge>
        )}
        {showProgress && <Badge>{showProgress}</Badge>}
      </div>
      <IconButton
        aria-pressed={bookmarked}
        label={`${bookmarked ? 'Bỏ đánh dấu' : 'Đánh dấu'} câu ${question.id}`}
        onClick={onBookmark}
      >
        <Bookmark aria-hidden="true" />
      </IconButton>
    </div>
  );
}

export function QuestionCard({
  question,
  images,
  categoryName,
  bookmarked,
  onBookmark,
  showProgress,
  details,
  action,
}: {
  question: Question;
  images: readonly ImageSource[];
  categoryName?: string;
  bookmarked: boolean;
  onBookmark: () => void;
  showProgress?: string;
  details?: ReactNode;
  action?: ReactNode;
}) {
  const [revealed, setRevealed] = useState(false);
  return (
    <article className="card question-card">
      <QuestionFacts {...{ question, categoryName, bookmarked, onBookmark, showProgress }} />
      <h2>{question.question}</h2>
      {details}
      <QuestionFigures images={images} questionId={question.id} />
      <div className="options">
        {question.options.map((option) => (
          <AnswerOption
            key={option.id}
            option={option}
            state={
              revealed && question.correctAnswerIds.includes(option.id) ? 'correct' : 'default'
            }
          />
        ))}
      </div>
      <div className="row">
        <Button aria-pressed={revealed} onClick={() => setRevealed((v) => !v)}>
          {revealed ? 'Ẩn đáp án' : 'Xem đáp án'}
        </Button>
        {action}
      </div>
    </article>
  );
}
export function QuestionNavigator({
  items,
  onSelect,
}: {
  items: readonly {
    id: number;
    answered: boolean;
    marked: boolean;
    current?: boolean;
    disabled?: boolean;
    practiceStatus?: 'correct' | 'wrong' | 'selected' | 'unanswered';
  }[];
  onSelect: (index: number) => void;
}) {
  return (
    <div className="navigator" aria-label="Danh sách câu hỏi" role="group">
      {items.map((item, i) => (
        <button
          type="button"
          key={item.id}
          data-answered={item.answered || undefined}
          data-practice-status={item.practiceStatus}
          aria-current={item.current ? 'step' : undefined}
          disabled={item.disabled}
          aria-label={`Câu ${i + 1}, ${item.practiceStatus === 'correct' ? 'trả lời đúng' : item.practiceStatus === 'wrong' ? 'trả lời sai' : item.practiceStatus === 'selected' ? 'đã chọn, chưa xác nhận' : item.answered ? 'đã trả lời' : 'chưa trả lời'}${item.marked ? (item.practiceStatus ? ', đã đánh dấu' : ', xem lại') : ''}`}
          onClick={() => onSelect(i)}
        >
          {i + 1}
          {(item.answered || item.marked || item.practiceStatus === 'selected') && (
            <span className="marker">
              {item.practiceStatus === 'wrong' ? (
                <X aria-hidden="true" />
              ) : (
                item.answered && <Check aria-hidden="true" />
              )}
              {item.practiceStatus === 'selected' && <Circle aria-hidden="true" />}
              {item.marked && <Flag aria-hidden="true" />}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
export function ExamTimer({ seconds }: { seconds: number }) {
  const time = Math.max(0, Math.ceil(seconds));
  const display = `${Math.floor(time / 60)
    .toString()
    .padStart(2, '0')}:${(time % 60).toString().padStart(2, '0')}`;
  const warning =
    time === 0
      ? 'Đã hết thời gian.'
      : time <= 10
        ? 'Còn mười giây hoặc ít hơn.'
        : time <= 60
          ? 'Còn một phút hoặc ít hơn.'
          : time <= 300
            ? 'Còn năm phút hoặc ít hơn.'
            : '';
  return (
    <span
      className="timer tabular-nums"
      data-urgent={time <= 300 || undefined}
      data-last-minute={time <= 60 || undefined}
      data-last-seconds={time <= 10 || undefined}
    >
      <Timer aria-hidden="true" />
      <span role="timer" aria-label="Thời gian còn lại" aria-live="off">
        {display}
      </span>
      <span role="status" className="sr-only">
        {warning}
      </span>
    </span>
  );
}
export function ExamResultCard({
  correct,
  wrong,
  unanswered,
  verdict,
}: {
  correct: number;
  wrong: number;
  unanswered: number;
  verdict: 'practice' | 'passed' | 'failed' | 'needs_verification';
}) {
  const label = {
    practice: 'Hoàn thành luyện tập',
    passed: 'Đạt',
    failed: 'Không đạt',
    needs_verification: 'Chưa xác định',
  }[verdict];
  return (
    <Card className="stack">
      <div className="row spread">
        <h2>
          {correct}/{correct + wrong + unanswered} điểm
        </h2>
        <Badge
          variant={
            verdict === 'passed'
              ? 'good'
              : verdict === 'failed'
                ? 'bad'
                : verdict === 'needs_verification'
                  ? 'warn'
                  : 'info'
          }
        >
          {label}
        </Badge>
      </div>
      <p>
        {correct} đúng · {wrong} sai · {unanswered} chưa trả lời
      </p>
    </Card>
  );
}
