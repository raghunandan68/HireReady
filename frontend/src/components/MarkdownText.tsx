import React from 'react';

/** Strips markdown syntax for plain-text contexts (titles, copy-to-clipboard). */
export function stripMarkdown(text: string): string {
  if (!text) return '';
  return text
    .replace(/```[\s\S]*?```/g, (m) => m.replace(/```[a-zA-Z0-9_-]*/g, '').replace(/```/g, ''))
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s*([-*_])(?:\s*\1){2,}\s*$/gm, '')
    .replace(/^\s*>\s?/gm, '')
    .replace(/^\s*[-*+•]\s+\[[ xX]\]\s+/gm, '')
    .replace(/^\s*[-*+•]\s+/gm, '')
    .replace(/^\s*\d+[.)]\s+/gm, '')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    .replace(/(\*\*\*|___)([\s\S]*?)\1/g, '$2')
    .replace(/(\*\*|__)([\s\S]*?)\1/g, '$2')
    .replace(/~~([\s\S]*?)~~/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/(^|[^a-zA-Z0-9_])\*([^*\n]+)\*/g, '$1$2')
    .replace(/(^|[^a-zA-Z0-9_])_([^_\n]+)_/g, '$1$2')
    .replace(/\*\*\*/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .trim();
}

function renderInline(text: string, prefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let i = 0;
  let key = 0;
  const pushText = (t: string) => {
    if (t) nodes.push(t);
  };

  while (i < text.length) {
    const rest = text.slice(i);

    const fence = rest.match(/^```[^\n]*\n?([\s\S]*?)```/);
    if (fence) {
      nodes.push(
        <code key={`${prefix}-${key++}`} className="block bg-slate-950 text-amber-100 rounded-lg px-3 py-2.5 my-2 text-[0.85em] font-mono overflow-x-auto whitespace-pre">
          {fence[1].replace(/\n$/, '')}
        </code>,
      );
      i += fence[0].length;
      continue;
    }

    const code = rest.match(/^`([^`\n]+)`/);
    if (code) {
      nodes.push(
        <code key={`${prefix}-${key++}`} className="bg-slate-950/10 dark:bg-white/10 bg-[rgb(var(--s-800)/0.35)] px-1.5 py-0.5 rounded text-[0.88em] font-mono font-medium">
          {code[1]}
        </code>,
      );
      i += code[0].length;
      continue;
    }

    const link = rest.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/);
    if (link) {
      nodes.push(
        <a key={`${prefix}-${key++}`} href={link[2]} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 font-medium hover:opacity-80">
          {renderInline(link[1], `${prefix}-${key}-link`)}
        </a>,
      );
      i += link[0].length;
      continue;
    }

    const boldItalic = rest.match(/^(\*\*\*|___)([\s\S]*?)\1/);
    if (boldItalic) {
      nodes.push(
        <strong key={`${prefix}-${key++}`} className="font-bold italic">
          {renderInline(boldItalic[2], `${prefix}-${key}-bi`)}
        </strong>,
      );
      i += boldItalic[0].length;
      continue;
    }

    const bold = rest.match(/^(\*\*|__)([\s\S]*?)\1/);
    if (bold) {
      nodes.push(
        <strong key={`${prefix}-${key++}`} className="font-bold">
          {renderInline(bold[2], `${prefix}-${key}-b`)}
        </strong>,
      );
      i += bold[0].length;
      continue;
    }

    const strike = rest.match(/^~~([^~]+)~~/);
    if (strike) {
      nodes.push(
        <s key={`${prefix}-${key++}`}>{renderInline(strike[1], `${prefix}-${key}-s`)}</s>,
      );
      i += strike[0].length;
      continue;
    }

    const italicStar = rest.match(/^\*([^*\n]+)\*/);
    if (italicStar && italicStar[1].trim()) {
      nodes.push(
        <em key={`${prefix}-${key++}`}>{renderInline(italicStar[1], `${prefix}-${key}-i`)}</em>,
      );
      i += italicStar[0].length;
      continue;
    }

    const prevChar = i === 0 ? '' : text[i - 1];
    const italicUnderscore = rest.match(/^_([^_\n]+)_/);
    if (italicUnderscore && italicUnderscore[1].trim() && !/[a-zA-Z0-9_]/.test(prevChar)) {
      nodes.push(
        <em key={`${prefix}-${key++}`}>{renderInline(italicUnderscore[1], `${prefix}-${key}-iu`)}</em>,
      );
      i += italicUnderscore[0].length;
      continue;
    }

    pushText(text[i]);
    i++;
  }

  return nodes;
}

const isHr = (line: string) => /^\s*([-*_])(?:\s*\1){2,}\s*$/.test(line);
const headingMatch = (line: string) => line.match(/^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/);
const ulMatch = (line: string) => line.match(/^\s*[-*+•]\s+(.*)$/);
const olMatch = (line: string) => line.match(/^\s*\d+[.)]\s+(.*)$/);
const fenceMatch = (line: string) => line.match(/^\s*(```|~~~)([a-zA-Z0-9_-]*)?\s*$/);
const isTableSeparator = (line: string) => /^\s*\|?[\s:|-]+\|?\s*$/.test(line) && line.includes('-');
const splitRow = (line: string) => line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

const headingClasses = [
  'text-[1.35em] font-bold mt-4 mb-2 first:mt-0 leading-snug',
  'text-[1.2em] font-bold mt-4 mb-2 first:mt-0 leading-snug',
  'text-[1.1em] font-semibold mt-3 mb-1.5 first:mt-0 leading-snug',
  'text-[1em] font-semibold mt-3 mb-1 first:mt-0',
  'text-[0.95em] font-semibold mt-2 mb-1 first:mt-0',
  'text-[0.9em] font-semibold mt-2 mb-1 first:mt-0',
];

interface Props {
  children: string | null | undefined;
  className?: string;
}

export default function MarkdownText({ children, className = '' }: Props) {
  const text = (children ?? '').replace(/\r\n?/g, '\n');
  if (!text.trim()) return null;

  const lines = text.split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let b = 0;

  const isBlockStart = (idx: number) => {
    const l = lines[idx];
    return (
      !!fenceMatch(l) || !!headingMatch(l) || isHr(l) || !!ulMatch(l) || !!olMatch(l) ||
      /^\s*>/.test(l) ||
      (l.includes('|') && idx + 1 < lines.length && isTableSeparator(lines[idx + 1]))
    );
  };

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    const fence = fenceMatch(line);
    if (fence) {
      const marker = fence[1];
      const lang = fence[2] || '';
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(marker)) { codeLines.push(lines[i]); i++; }
      i++;
      blocks.push(
        <div key={b++} className="my-2.5 rounded-lg overflow-hidden border border-slate-700/60">
          {lang && <div className="bg-slate-900 text-slate-300 text-[0.7em] font-mono uppercase tracking-wide px-3 py-1.5 border-b border-slate-700/60">{lang}</div>}
          <pre className="bg-slate-950 text-amber-50 px-3.5 py-3 text-[0.85em] font-mono overflow-x-auto whitespace-pre leading-relaxed">{codeLines.join('\n')}</pre>
        </div>,
      );
      continue;
    }

    const heading = headingMatch(line);
    if (heading) {
      const level = heading[1].length;
      const Tag = (`h${Math.min(level, 6)}` as React.ElementType);
      blocks.push(<Tag key={b++} className={headingClasses[level - 1]}>{renderInline(heading[2], `b${b}-h`)}</Tag>);
      i++;
      continue;
    }

    if (isHr(line)) {
      blocks.push(<hr key={b++} className="my-3.5 border-0 border-t border-current opacity-20" />);
      i++;
      continue;
    }

    if (line.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const header = splitRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) { rows.push(splitRow(lines[i])); i++; }
      blocks.push(
        <div key={b++} className="my-2.5 overflow-x-auto rounded-lg border border-black/10 dark:border-white/10">
          <table className="w-full text-[0.9em] border-collapse">
            <thead>
              <tr>{header.map((h, ci) => <th key={ci} className="text-left font-semibold px-3 py-2 bg-black/5 dark:bg-white/5 border-b border-black/10 dark:border-white/10">{renderInline(h, `b${b}-th${ci}`)}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((row, ri) => (
                <tr key={ri}>{row.map((cell, ci) => <td key={ci} className="px-3 py-2 border-b border-black/5 dark:border-white/5 align-top">{renderInline(cell, `b${b}-td${ri}-${ci}`)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    if (/^\s*>/.test(line)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) { quoteLines.push(lines[i].replace(/^\s*>\s?/, '')); i++; }
      blocks.push(
        <blockquote key={b++} className="my-2.5 pl-3.5 border-l-[3px] border-[rgb(var(--a-500)/0.55)] italic opacity-90">
          {renderInline(quoteLines.join('\n'), `b${b}-q`)}
        </blockquote>,
      );
      continue;
    }

    const ul = ulMatch(line);
    const ol = olMatch(line);
    if (ul || ol) {
      const ordered = !!ol && !ul;
      const items: string[] = [];
      while (i < lines.length) {
        const m = ordered ? olMatch(lines[i]) : ulMatch(lines[i]);
        if (m) { items.push(m[1].trim()); i++; continue; }
        if (/^\s{2,}\S/.test(lines[i]) && items.length) { items[items.length - 1] += ` ${lines[i].trim()}`; i++; continue; }
        break;
      }
      const ListTag = ordered ? 'ol' : 'ul';
      blocks.push(
        <ListTag key={b++} className={ordered ? 'list-decimal ml-5 my-2 space-y-1 marker:font-semibold' : 'list-disc ml-5 my-2 space-y-1 marker:opacity-60'}>
          {items.map((item, idx) => {
            const check = item.match(/^\[( |x|X)\]\s+(.*)$/);
            if (check) {
              return (
                <li key={idx} className="list-none -ml-5 flex gap-2 items-start">
                  <span aria-hidden className={check[1].trim() ? 'text-emerald-500 font-bold' : 'opacity-50'}>{check[1].trim() ? '✓' : '○'}</span>
                  <span>{renderInline(check[2], `b${b}-li${idx}`)}</span>
                </li>
              );
            }
            return <li key={idx} className="pl-1">{renderInline(item, `b${b}-li${idx}`)}</li>;
          })}
        </ListTag>,
      );
      continue;
    }

    const paraLines: string[] = [line.trim()];
    i++;
    while (i < lines.length && lines[i].trim() && !isBlockStart(i)) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push(
      <p key={b++} className="my-1.5 first:mt-0 last:mb-0 leading-relaxed">
        {renderInline(paraLines.join('\n'), `b${b}-p`)}
      </p>,
    );
  }

  return <div className={className}>{blocks}</div>;
}
