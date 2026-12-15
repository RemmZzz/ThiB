import unittest

from scripts.extract import ROOT, extract_records, find_source, image_bytes
from scripts.validate import read_json, validate


class QuestionBankTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.questions = {q['id']: q for q in read_json(ROOT, 'data/questions.json')}
        cls.extraction = read_json(ROOT, 'reports/extraction_report.json')
        _, cls.source = find_source()

    def test_all_validation_checks(self):
        report = validate(ROOT)
        self.assertEqual(report['status'], 'passed', report['checks'])
        self.assertEqual(report['chapterCounts'], {1: 180, 2: 25, 3: 58, 4: 37, 5: 185, 6: 115})

    def test_source_text_and_wrapped_word(self):
        q = self.questions[1]
        self.assertEqual(q['question'], 'Phần của đường bộ được sử dụng cho phương tiện giao thông đường bộ đi lại là gì?')
        self.assertEqual(q['options'][1]['text'], 'Phần đường xe chạy.')
        self.assertEqual(q['correctAnswerIds'], [2])
        self.assertIn('hầm trên đường bộ để', self.questions[3]['options'][1]['text'])

    def test_cross_page_options_and_images(self):
        q = self.questions[5]
        self.assertEqual(q['sourcePages'], [4, 5])
        self.assertEqual(q['options'][-1], {'id': 4, 'text': 'Cả ba ý trên.'})
        q = self.questions[296]
        self.assertEqual(q['sourcePages'], [66, 67])
        self.assertEqual(len(q['options']), 4)
        self.assertEqual(len(q['images']), 1)
        self.assertEqual(len(self.extraction['multiPageQuestionIds']), 46)

    def test_underlines_in_both_columns(self):
        for qid, expected_answer in ((301, 1), (302, 4), (352, 1)):
            with self.subTest(qid=qid):
                q = self.questions[qid]
                self.assertEqual(q['correctAnswerIds'], [expected_answer])
                self.assertEqual([o['id'] for o in q['options']], list(range(1, 4 if qid == 352 else 5)))
        self.assertEqual(self.questions[302]['options'][3]['text'], 'Biển 1 và biển 2.')

    def test_colon_in_question_number(self):
        self.assertEqual(self.extraction['nonstandardQuestionNumberIds'], [507])
        self.assertEqual(self.questions[507]['correctAnswerIds'], [1])
        self.assertEqual(self.questions[507]['sourcePages'], [139])

    def test_images_match_embedded_source_in_order(self):
        questions, placements, _, audit = extract_records(self.source.pages({88, 186}))
        self.assertEqual(audit['imageLabels'][362], ['1', '2'])
        self.assertEqual([image.object_id for _, image in placements[362]], [263, 264])
        for qid in (362, 600):
            q = next(q for q in questions if q['id'] == qid)
            self.assertEqual(q['question'], self.questions[qid]['question'])
            for path, (_, source_image) in zip(self.questions[qid]['images'], placements[qid], strict=True):
                suffix, payload, _, _ = image_bytes(self.source, source_image)
                self.assertTrue(path.endswith('.' + suffix))
                self.assertEqual((ROOT / path).read_bytes(), payload)

    def test_source_critical_list(self):
        source = read_json(ROOT, 'data/critical_questions.json')
        flagged = [q['id'] for q in self.questions.values() if q['isCritical']]
        self.assertEqual(flagged, source['questionIds'])
        self.assertEqual(len(flagged), 60)
        self.assertTrue(all(self.questions[n]['isCritical'] for n in (19, 197, 260)))
        self.assertFalse(self.questions[29]['isCritical'])

    def test_source_similarity_and_cover_exclusions(self):
        self.assertEqual(self.questions[389]['question'], self.questions[396]['question'])
        self.assertEqual(self.questions[389]['options'], self.questions[396]['options'])
        first, = self.questions[389]['images']
        second, = self.questions[396]['images']
        self.assertNotEqual((ROOT / first).read_bytes(), (ROOT / second).read_bytes())
        self.assertEqual([item['objectId'] for item in self.extraction['excludedImages']], [21, 22])


if __name__ == '__main__':
    unittest.main()
