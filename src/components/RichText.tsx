import type {ReactNode} from 'react';

// Простая разметка ответов ИИ: **жирный**, *курсив*, `код` и маркеры списков.
// Собираем React-элементы из текста, без dangerouslySetInnerHTML.
const INLINE = /(\*\*[^*\n]+\*\*|__[^_\n]+__|`[^`\n]+`|\*[^*\s][^*\n]*\*|_[^_\s][^_\n]*_)/g;

function inline(line: string, key: string): ReactNode[] {
  return line.split(INLINE).filter(Boolean).map((part, i) => {
    const k = `${key}-${i}`;
    if (/^(\*\*|__).+(\*\*|__)$/.test(part)) return <strong key={k}>{part.slice(2, -2)}</strong>;
    if (/^`.+`$/.test(part)) return <code key={k}>{part.slice(1, -1)}</code>;
    if (/^[*_].+[*_]$/.test(part)) return <em key={k}>{part.slice(1, -1)}</em>;
    return part;
  });
}

export function richLines(text: string): ReactNode[] {
  return text.split('\n').flatMap((raw, i) => {
    const heading = raw.match(/^\s{0,3}#{1,6}\s+(.*)$/);
    const bullet = raw.match(/^(\s*)[*-]\s+(.*)$/);
    const line = heading ? heading[1] : bullet ? `${bullet[1]}• ${bullet[2]}` : raw;
    const content = heading ? [<strong key={`h${i}`}>{inline(line, `h${i}`)}</strong>] : inline(line, `l${i}`);
    return i === 0 ? content : ['\n', ...content];
  });
}

export default function RichText({text, className = 'pre-line'}: {text: string; className?: string}) {
  return <p className={className}>{richLines(text)}</p>;
}
