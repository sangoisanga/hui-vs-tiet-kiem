export interface FieldLimits {
  min: number;
  max?: number;
  isWholeNumber: boolean;
}

export function describeFieldError(text: string, { min, max, isWholeNumber }: FieldLimits): string | null {
  const value = Number.parseFloat(text);
  const isInRange = value >= min && value <= (max ?? Infinity);
  if (isInRange && (!isWholeNumber || Number.isInteger(value))) return null;

  const numberKind = isWholeNumber ? 'số nguyên' : 'số';
  const range = max === undefined ? `từ ${min.toLocaleString('vi-VN')} trở lên` : `từ ${min.toLocaleString('vi-VN')} đến ${max.toLocaleString('vi-VN')}`;
  return `Nhập ${numberKind} ${range}`;
}
