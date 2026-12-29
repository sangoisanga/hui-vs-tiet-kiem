const NUMBER_WITH_UNIT = /^([+−-]?\d+(?:[.,]\d+)*)(%.*| .*)$/;
const FIGURE_IN_TEXT = /(?<![\p{L}\d.,+−-])[+−-]?\d+(?:[.,]\d+)*(?:[-–]\d+(?:[.,]\d+)*)?(?:%(?:\/năm)?| (?:triệu(?: đồng)?|đồng)(?!\p{L}))/gu;

export function buildNumberHtml(text: string): string {
  return text.replace(NUMBER_WITH_UNIT, '$1<span class="unit">$2</span>');
}

export function emphasizeFigures(html: string): string {
  return html.replace(FIGURE_IN_TEXT, '<b class="figure">$&</b>');
}
