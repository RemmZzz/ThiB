import { createContext, useContext } from 'react';
import type { QuestionBank } from '@/repositories/bankRepository';

export const BankContext = createContext<QuestionBank | null>(null);
export function useBank() {
  const bank = useContext(BankContext);
  if (!bank) throw new Error('Ngân hàng câu hỏi chưa sẵn sàng.');
  return bank;
}
