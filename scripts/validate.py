"""Validate generated ThiB files against their source and extraction evidence."""

from collections import Counter, defaultdict
from hashlib import sha256
import json
import re

from scripts.extract import CATEGORIES, CRITICAL_IDS, CRITICAL_SOURCE, ROOT, normalize, write_json


def read_json(root, name):
    return json.loads((root / name).read_text(encoding='utf-8'))


def validate(root):
    questions = read_json(root, 'data/questions.json')
    categories = read_json(root, 'data/categories.json')
    critical = read_json(root, 'data/critical_questions.json')
    extraction = read_json(root, 'reports/extraction_report.json')
    manual = read_json(root, 'reports/manual_review.json')
    checks = {}

    def check(name, errors):
        errors = list(errors)
        checks[name] = {'passed': not errors, 'errors': errors}

    ids = [q['id'] for q in questions]
    check('questionIds', [] if ids == list(range(1, 601)) else ['Expected ordered IDs 1–600'])
    expected_fields = {'id', 'categoryId', 'question', 'options', 'correctAnswerIds',
                       'isCritical', 'images', 'sourcePages'}
    check('questionFields', [q['id'] for q in questions if set(q) != expected_fields])
    check('textAndOptions', [
        q['id'] for q in questions
        if not q['question'] or not 2 <= len(q['options']) <= 4
        or [o['id'] for o in q['options']] != list(range(1, len(q['options']) + 1))
        or any(set(o) != {'id', 'text'} for o in q['options'])
        or any(not s or s != normalize(s) or '\ufffd' in s or re.search(r'[\x00-\x1f]', s)
               for s in [q['question'], *(o['text'] for o in q['options'])])
    ])
    page_count = extraction['source']['pages']
    check('sourcePages', [q['id'] for q in questions if not q['sourcePages'] or
                          q['sourcePages'] != list(range(q['sourcePages'][0], q['sourcePages'][-1] + 1))
                          or not 4 <= q['sourcePages'][0] <= q['sourcePages'][-1] <= page_count])

    evidence = extraction['answerEvidence']
    check('answers', [
        q['id'] for q in questions
        if len(q['correctAnswerIds']) != 1
        or not set(q['correctAnswerIds']) <= {o['id'] for o in q['options']}
        or {str(answer) for answer in q['correctAnswerIds']} != set(evidence.get(str(q['id']), {}))
        or any(not marks or any(mark['page'] not in q['sourcePages'] for mark in marks)
               for marks in evidence.get(str(q['id']), {}).values())
    ])
    evidence_count = sum(len(marks) for options in evidence.values() for marks in options.values())
    check('underlineCoverage', [] if evidence_count == extraction['underlineSegments'] else [
        f'{evidence_count} of {extraction["underlineSegments"]} segments are assigned to options'
    ])

    chapter_counts = Counter(q['categoryId'] for q in questions)
    expected_categories = [{'id': cid, 'startId': low, 'endId': high, 'count': high - low + 1, 'name': name}
                           for cid, low, high, name in CATEGORIES]
    chapter_errors = [q['id'] for q in questions if not any(
        q['categoryId'] == cid and low <= q['id'] <= high for cid, low, high, _ in CATEGORIES
    )]
    if categories != expected_categories or chapter_counts != {c['id']: c['count'] for c in expected_categories}:
        chapter_errors.append('Unexpected chapter metadata or totals')
    check('categories', chapter_errors)

    critical_errors = [q['id'] for q in questions if q['isCritical'] is not (q['id'] in CRITICAL_IDS)]
    if (len(set(CRITICAL_IDS)) != 60 or critical['count'] != 60
            or critical['questionIds'] != list(CRITICAL_IDS) or critical['source']['url'] != CRITICAL_SOURCE):
        critical_errors.append('Critical list differs from Appendix III of 2262/CSGT-P5')
    check('criticalQuestions', critical_errors)

    image_evidence = extraction['imageEvidence']
    by_question = defaultdict(list)
    for item in image_evidence:
        by_question[item['id']].append(item)
    image_errors = []
    image_paths = []
    duplicate_groups = defaultdict(list)
    for q in questions:
        qid = q['id']
        q_evidence = by_question[qid]
        image_paths.extend(q['images'])
        duplicate_groups[
            (q['question'].casefold(), tuple(option['text'].casefold() for option in q['options']))
        ].append((qid, tuple(image['sha256'] for image in q_evidence)))
        if q['images'] != [item['path'] for item in q_evidence] or (qid >= 301 and not q_evidence):
            image_errors.append(qid)
        for index, image in enumerate(q_evidence, 1):
            path = image['path']
            match = re.fullmatch(fr'assets/questions/q{qid:03d}-{index}\.(jpg|png)', path)
            if not match or image['page'] not in q['sourcePages'] or not (root / path).is_file():
                image_errors.append(path)
                continue
            payload = (root / path).read_bytes()
            signature = b'\xff\xd8' if match[1] == 'jpg' else b'\x89PNG\r\n\x1a\n'
            if not payload.startswith(signature) or sha256(payload).hexdigest() != image['sha256']:
                image_errors.append(path)
    actual_paths = {p.relative_to(root).as_posix() for p in (root / 'assets/questions').glob('*') if p.is_file()}
    if (len(set(image_paths)) != len(image_paths) or set(image_paths) != actual_paths
            or len(image_paths) != len(image_evidence)
            or len(image_paths) + len(extraction['excludedImages']) != extraction['sourceImagePlacements']):
        image_errors.append('Missing, repeated, untracked or unassigned image placement')
    check('imageLinks', image_errors)

    repeated_text = []
    repeated_questions = []
    for group in duplicate_groups.values():
        if len(group) < 2:
            continue
        repeated_text.append([qid for qid, _ in group])
        if len({signature for _, signature in group}) != len(group):
            repeated_questions.append([qid for qid, _ in group])
    check('duplicateQuestions', repeated_questions)
    check('manualReview', [] if manual == {'count': 0, 'items': []} else manual['items'] or ['Invalid review count'])

    source_sha = extraction['source']['sha256']
    source_path = root / extraction['source']['path']
    archive_path = root / 'documents' / source_path.name
    check('sourceIntegrity', [p.relative_to(root).as_posix() for p in {source_path, archive_path}
                              if not p.is_file() or sha256(p.read_bytes()).hexdigest() != source_sha])
    return {
        'status': 'passed' if all(c['passed'] for c in checks.values()) else 'needs_review',
        'checks': checks,
        'questions': len(questions),
        'answerCount': sum(bool(q['correctAnswerIds']) for q in questions),
        'criticalCount': sum(q['isCritical'] is True for q in questions),
        'imageCount': len(image_paths),
        'chapterCounts': dict(sorted(chapter_counts.items())),
        'sameTextDifferentImages': repeated_text,
    }


if __name__ == '__main__':
    report = validate(ROOT)
    write_json(ROOT / 'reports/validation_report.json', report)
    print(f'{report["status"]}: {sum(c["passed"] for c in report["checks"].values())}/{len(report["checks"])} checks')
    raise SystemExit(0 if report['status'] == 'passed' else 1)
