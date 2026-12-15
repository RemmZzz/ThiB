import { readFileSync } from 'node:fs';
import { parseBank } from '@/repositories/bankRepository';

const read = (name: string) =>
  JSON.parse(readFileSync(new URL('../public/data/' + name + '.json', import.meta.url), 'utf8'));
export const bank = parseBank(
  read('questions'),
  read('categories'),
  read('critical_questions'),
  read('bank-metadata'),
);
