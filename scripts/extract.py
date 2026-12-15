"""Build the ThiB question bank and record its source evidence."""

import argparse
from collections import Counter, defaultdict
from hashlib import sha256
import json
from pathlib import Path
import re
import struct
import unicodedata
import zlib

from scripts.pdf_source import Source, field


ROOT = Path(__file__).resolve().parents[1]
CRITICAL_SOURCE = (
    'https://www.csgt.vn/upload/services/2071319603_H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn'
    '%20s%E1%BB%AD%20d%E1%BB%A5ng%20b%E1%BB%99%20c%C3%A2u%20h%E1%BB%8Fi%20s%C3%A1t'
    '%20h%E1%BA%A1ch%20GPLX%20%28CV%202262.07.5.2025%29.pdf'
)
# Appendix III of 2262/CSGT-P5 (2025-05-07), in table order.
CRITICAL_IDS = (
    19, 20, 21, 22, 23, 24, 25, 26, 27, 28,
    30, 32, 34, 35, 47, 48, 52, 53, 55, 58,
    63, 64, 65, 66, 67, 68, 70, 71, 72, 73,
    74, 85, 86, 87, 88, 89, 90, 91, 92, 93,
    97, 98, 102, 117, 163, 165, 167, 197, 198, 206,
    215, 226, 234, 245, 246, 252, 253, 254, 255, 260,
)
CATEGORIES = [
    (1, 1, 180, 'Quy định chung và quy tắc giao thông đường bộ'),
    (2, 181, 205, 'Văn hóa giao thông, đạo đức người lái xe, kỹ năng phòng cháy, chữa cháy và cứu hộ, cứu nạn'),
    (3, 206, 263, 'Kỹ thuật lái xe'),
    (4, 264, 300, 'Cấu tạo và sửa chữa'),
    (5, 301, 485, 'Báo hiệu đường bộ'),
    (6, 486, 600, 'Giải thế sa hình và kỹ năng xử lý tình huống giao thông'),
]
QUESTION = re.compile(r'^Câu\s*(\d+)\s*([.:])\s*', re.I)
OPTION = re.compile(r'^(\d{1,2})\s*([.)])\s*')
CHAPTER = re.compile(r'^CHƯƠNG [IVX]+\.')
CHAPTER_CONTINUATIONS = {
    'GIAO THÔNG ĐƯỜNG BỘ',
    'NĂNG PHÒNG CHÁY, CHỮA CHÁY VÀ CỨU HỘ, CỨU NẠN',
    'TÌNH HUỐNG GIAO THÔNG',
}
# Source page and exact neighboring strings for a word split by a printed line break.
JOIN_WORDS = {(4, 'hầm trên đường b', 'ộ để các xe kể cả hàng hóa xếp trên xe đi qua được an toàn.')}


def normalize(text):
    return unicodedata.normalize('NFC', ' '.join(text.split()))


def add_line(lines, page, text):
    text = normalize(text)
    if lines and (page, lines[-1], text) in JOIN_WORDS:
        lines[-1] += text
    elif text:
        lines.append(text)


def underline_marks(page):
    marks = [(x, y + h / 2, x + w) for x, y, w, h in page.rectangles if 0.3 <= h <= 1.1 and w >= 3]
    marks.extend((min(x1, x2), (y1 + y2) / 2, max(x1, x2))
                 for x1, y1, x2, y2 in page.strokes if abs(y1 - y2) < 0.2 and abs(x1 - x2) >= 3)
    return marks


def find_line(mark, lines):
    left, height, right = mark
    candidates = [
        line for line in lines
        if 0.8 <= line.y - height <= 4.5
        and min(line.right, right) - max(line.x, left) >= 2
    ]
    return min(candidates, key=lambda line: abs(line.y - height - 2), default=None)


def extract_records(pages):
    questions = []
    by_id = {}
    reviews = []
    answers = defaultdict(lambda: defaultdict(list))
    sources = defaultdict(list)
    styles = Counter()
    option_styles = Counter()
    nonstandard_questions = []
    column_questions = set()
    excluded_images = []
    chapter_headers = []
    image_labels = {}
    mark_count = 0
    current = None
    option = None
    for page in pages:
        if page.number <= 3:
            excluded_images.extend({'page': page.number, 'objectId': image.object_id,
                                    'reason': 'cover illustration or emblem'} for image in page.images)
            continue
        marks_by_line = defaultdict(list)
        for mark in underline_marks(page):
            mark_count += 1
            line = find_line(mark, page.lines)
            marks_by_line[id(line)].append(mark)
        if marks_by_line[id(None)]:
            reviews.append({'page': page.number, 'issue': 'vector_without_text',
                            'marks': marks_by_line[id(None)]})

        events = [(line.y, line.x, 'line', line) for line in page.lines]
        events += [(image.bbox[3], image.bbox[0], 'image', image) for image in page.images]
        events.sort(key=lambda event: (-event[0], event[1]))
        for _, _, kind, item in events:
            if kind == 'image':
                if current is None:
                    reviews.append({'page': page.number, 'issue': 'image_without_question',
                                    'objectId': item.object_id})
                    continue
                sources[current['id']].append((page.number, item))
                current['sourcePages'].add(page.number)
                continue
            line = item
            text = normalize(line.text)
            if text.isdecimal() and line.y > 785 and line.x > 280:
                continue
            if CHAPTER.match(text):
                chapter_headers.append({'page': page.number, 'text': text})
                current = option = None
                continue
            if text in CHAPTER_CONTINUATIONS:
                continue

            head = QUESTION.match(text)
            choice = OPTION.match(text)
            if head:
                qid = int(head[1])
                if qid in by_id:
                    raise ValueError(f'Duplicate question {qid} on page {page.number}')
                category = next((cid for cid, low, high, _ in CATEGORIES if low <= qid <= high), None)
                current = {'id': qid, 'categoryId': category, 'question': [], 'options': [],
                           'correctAnswerIds': [], 'isCritical': qid in CRITICAL_IDS, 'images': [],
                           'sourcePages': set()}
                by_id[qid] = current
                questions.append(current)
                styles[head[2]] += 1
                if head[2] != '.':
                    nonstandard_questions.append(qid)
                option = None
                text = text[head.end():]
            elif current is None:
                reviews.append({'page': page.number, 'issue': 'text_without_question', 'text': text})
                continue
            elif choice:
                option = {'id': int(choice[1]), 'text': []}
                current['options'].append(option)
                if line.column:
                    column_questions.add(current['id'])
                option_styles[choice[2]] += 1
                text = text[choice.end():]
            elif (option is None and re.fullmatch(r'\d+(?: \d+)+', text)
                  and len(sources[current['id']]) == len(text.split())):
                image_labels[current['id']] = text.split()
                continue

            add_line(option['text'] if option is not None else current['question'], page.number, text)
            current['sourcePages'].add(page.number)
            for mark in marks_by_line[id(line)]:
                evidence = {'page': page.number, 'baseline': line.y, 'segment': mark}
                if option is None:
                    reviews.append({'id': current['id'], 'issue': 'underline_outside_option', **evidence})
                else:
                    answers[current['id']][option['id']].append(evidence)

    for question in questions:
        qid = question['id']
        question['question'] = ' '.join(question['question'])
        question['sourcePages'] = sorted(question['sourcePages'])
        if qid in column_questions:
            question['options'].sort(key=lambda choice: choice['id'])
        for choice in question['options']:
            choice['text'] = ' '.join(choice['text'])
        candidates = sorted(answers[qid])
        if len(candidates) == 1:
            question['correctAnswerIds'] = candidates
        else:
            reviews.append({'id': qid, 'sourcePages': question['sourcePages'],
                            'issue': 'missing_underline' if not candidates else 'ambiguous_underlines',
                            'candidateOptionIds': candidates})
    audit = {'questionNumberPunctuation': dict(styles), 'nonstandardQuestionNumberIds': nonstandard_questions,
             'optionNumberPunctuation': dict(option_styles), 'chapterHeaders': chapter_headers,
             'twoColumnQuestionIds': sorted(column_questions), 'excludedImages': excluded_images,
             'underlineSegments': mark_count, 'answerEvidence': answers, 'imageLabels': image_labels}
    return questions, sources, reviews, audit


def png_chunk(name, payload):
    return struct.pack('>I', len(payload)) + name + payload + struct.pack('>I', zlib.crc32(name + payload))


def image_bytes(source, image):
    header, payload = source.stream(image.object_id)
    width, height = field(header, b'Width'), field(header, b'Height')
    a, b, c, d, _, _ = image.matrix
    if max(abs(b), abs(c)) > 0.01 or min(a, d) <= 0:
        raise ValueError(f'Unsupported rotation or flip for image {image.object_id}')
    if b'/DCTDecode' in header and b'/SMask' not in header and b'/Mask' not in header:
        if not payload.startswith(b'\xff\xd8') or not payload.endswith(b'\xff\xd9'):
            raise ValueError(f'Invalid JPEG {image.object_id}')
        return 'jpg', payload, width, height
    if (b'/FlateDecode' not in header or b'/DeviceRGB' not in header or field(header, b'BitsPerComponent') != 8
            or b'/Mask' in header or b'/SMask' in header or len(payload) != width * height * 3):
        raise ValueError(f'Unsupported raster encoding for object {image.object_id}')
    stride = width * 3
    rows = b''.join(b'\0' + payload[i:i + stride] for i in range(0, len(payload), stride))
    png = b'\x89PNG\r\n\x1a\n' + png_chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 2, 0, 0, 0))
    png += png_chunk(b'IDAT', zlib.compress(rows)) + png_chunk(b'IEND', b'')
    return 'png', png, width, height


def find_source():
    for directory in (ROOT, ROOT / 'documents'):
        candidates = sorted(directory.glob('*.pdf'))
        for path in candidates:
            try:
                source = Source(path.read_bytes())
                first = next(source.pages())
            except (IndexError, KeyError, StopIteration, ValueError, AttributeError, zlib.error):
                continue
            cover = ' '.join(line.text for line in first.lines)
            if '600 CÂU HỎI' in cover and '2025' in cover and 'SÁT HẠCH' in cover:
                return path, source
    raise FileNotFoundError('Could not identify the 2025 driving question PDF in the workspace')


def write_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--sample', action='store_true', help='Print representative source checks without publishing')
    args = parser.parse_args()
    pdf, source = find_source()
    if args.sample:
        for start, end, ids in ((4, 5, {1, 2, 3, 5}), (7, 7, {19}), (66, 67, {295, 296}),
                                (69, 70, {301, 302}), (86, 86, {352}), (88, 88, {362}),
                                (129, 130, {486, 487}), (139, 139, {507}), (186, 186, {600})):
            questions, images, _, audit = extract_records(source.pages(range(start, end + 1)))
            for q in (question for question in questions if question['id'] in ids):
                for _, image in images[q['id']]:
                    image_bytes(source, image)
                summary = {**q, 'images': [im.object_id for _, im in images[q['id']]]}
                print(json.dumps(summary, ensure_ascii=False))
            print(f'Pages {start}–{end}: {audit["underlineSegments"]} underline segments')
        return
    pages = list(source.pages())
    questions, images, reviews, audit = extract_records(pages)
    if [q['id'] for q in questions] != list(range(1, 601)):
        raise ValueError('Source question IDs are not exactly 1–600 in order')
    for question in questions:
        qid = question['id']
        placements = images[qid]
        labels = audit['imageLabels'].get(qid)
        if labels:
            placements.sort(key=lambda placement: (placement[0], placement[1].bbox[0]))
        for index, (page, image) in enumerate(placements, 1):
            suffix, payload, width, height = image_bytes(source, image)
            path = f'assets/questions/q{question["id"]:03d}-{index}.{suffix}'
            destination = ROOT / path
            destination.parent.mkdir(parents=True, exist_ok=True)
            destination.write_bytes(payload)
            question['images'].append(path)
            evidence = {
                'id': qid, 'path': path, 'page': page, 'objectId': image.object_id,
                'bboxPdfPoints': image.bbox, 'pixelWidth': width, 'pixelHeight': height,
                'sha256': sha256(payload).hexdigest(),
            }
            if labels:
                evidence['sourceLabel'] = labels[index - 1]
            audit.setdefault('imageEvidence', []).append(evidence)
    critical = {'count': len(CRITICAL_IDS), 'questionIds': list(CRITICAL_IDS),
                'source': {'document': '2262/CSGT-P5', 'date': '2025-05-07',
                           'appendix': 'III', 'url': CRITICAL_SOURCE}}
    categories = [{'id': i, 'startId': low, 'endId': high, 'count': high - low + 1, 'name': name}
                  for i, low, high, name in CATEGORIES]
    write_json(ROOT / 'data/questions.json', questions)
    write_json(ROOT / 'data/categories.json', categories)
    write_json(ROOT / 'data/critical_questions.json', critical)
    write_json(ROOT / 'reports/manual_review.json', {'count': len(reviews), 'items': reviews})
    report = {
        'source': {'path': pdf.relative_to(ROOT).as_posix(), 'pages': len(pages),
                   'sha256': sha256(pdf.read_bytes()).hexdigest(), 'year': 2025},
        'parser': 'PDF content streams, embedded ToUnicode maps and PDF object coordinates',
        'fontNames': sorted({font.name for font in source.fonts.values()}),
        'coordinateSystem': 'PDF points, origin at bottom-left, x rightward, y upward',
        'questionTextPages': [4, len(pages)],
        'answerDetection': 'Horizontal vector segments below the option baseline, matched by x overlap',
        'criticalSource': critical['source'],
        'questionCount': len(questions), 'identifiedAnswerCount': sum(bool(q['correctAnswerIds']) for q in questions),
        'criticalCount': sum(q['isCritical'] is True for q in questions),
        'imageCount': sum(len(q['images']) for q in questions), 'manualReviewCount': len(reviews),
        'multiPageQuestionIds': [q['id'] for q in questions if len(q['sourcePages']) > 1],
        'optionCounts': dict(Counter(len(q['options']) for q in questions)),
        'sourceImagePlacements': sum(len(p.images) for p in pages),
        **audit,
    }
    write_json(ROOT / 'reports/extraction_report.json', report)
    print({key: report[key] for key in ('questionCount', 'identifiedAnswerCount', 'criticalCount',
                                        'imageCount', 'manualReviewCount')})


if __name__ == '__main__':
    main()
