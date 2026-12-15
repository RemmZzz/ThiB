export function normalizeSearch(text: string) {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase('vi')
    .replaceAll('đ', 'd')
    .trim()
    .replace(/\s+/g, ' ');
}
