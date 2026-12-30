import katex from 'katex';

const VIETNAMESE_LETTERS = 'àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ';

type DefineSymbol = (mode: 'text', font: 'main', group: 'textord', replace: string, name: string, acceptUnicodeChar: boolean) => void;

// KaTeX draws an unknown accented letter as a base plus a floating accent, which misplaces stacked Vietnamese accents.
const defineSymbol = (katex as unknown as { __defineSymbol: DefineSymbol }).__defineSymbol;
for (const letter of VIETNAMESE_LETTERS + VIETNAMESE_LETTERS.toUpperCase()) defineSymbol('text', 'main', 'textord', letter, letter, true);

export const toTexNumber = (shown: string) => shown.replace('−', '-').replace(/,/g, '{,}');

// Vietnamese letters have no KaTeX metrics, so strict mode would only fill the console with warnings.
export const renderMathInText = (text: string) => text.replace(/\$([^$]+)\$/g, (_, tex: string) => katex.renderToString(tex, { strict: false }));
