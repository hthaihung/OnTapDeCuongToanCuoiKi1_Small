import React, { useMemo } from 'react';
import katex from 'katex';

interface MathTextProps {
  text: string;
  className?: string;
}

function renderLatex(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(tex, {
      displayMode,
      throwOnError: false,
      strict: false,
      output: 'htmlAndMathml',
    });
  } catch {
    return tex;
  }
}

/**
 * Safely renders mixed Vietnamese prose containing **bold**, `code`,
 * $inline math$, and $$display math$$ without executing arbitrary HTML.
 */
export const MathText: React.FC<MathTextProps> = ({ text, className }) => {
  const nodes = useMemo(() => {
    const out: React.ReactNode[] = [];
    // Split display math $$...$$ first
    const displayRe = /\$\$([\s\S]+?)\$\$/g;
    let last = 0;
    let match: RegExpExecArray | null;
    let keyIdx = 0;

    const pushInline = (segment: string) => {
      // Parse **bold** (which may contain $inline math$), `code`, and $inline math$
      const tokenRe = /(\*\*[\s\S]+?\*\*|`[^`]+`|\$[^$\n]+?\$)/g;
      let iLast = 0;
      let tm: RegExpExecArray | null;
      while ((tm = tokenRe.exec(segment)) !== null) {
        if (tm.index > iLast) {
          out.push(<React.Fragment key={`t-${keyIdx++}`}>{segment.slice(iLast, tm.index)}</React.Fragment>);
        }
        const tok = tm[0];
        if (tok.startsWith('**')) {
          const inner = tok.slice(2, -2);
          const boldParts: React.ReactNode[] = [];
          const mathRe = /\$([^$\n]+?)\$/g;
          let bLast = 0;
          let bm: RegExpExecArray | null;
          while ((bm = mathRe.exec(inner)) !== null) {
            if (bm.index > bLast) boldParts.push(inner.slice(bLast, bm.index));
            boldParts.push(
              <span
                key={`bm-${keyIdx++}`}
                dangerouslySetInnerHTML={{ __html: renderLatex(bm[1].trim(), false) }}
              />
            );
            bLast = bm.index + bm[0].length;
          }
          if (bLast < inner.length) boldParts.push(inner.slice(bLast));
          out.push(<strong key={`b-${keyIdx++}`}>{boldParts}</strong>);
        } else if (tok.startsWith('`')) {
          out.push(<code key={`c-${keyIdx++}`} className="mono text-sm">{tok.slice(1, -1)}</code>);
        } else {
          const html = renderLatex(tok.slice(1, -1).trim(), false);
          out.push(
            <span
              key={`im-${keyIdx++}`}
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }
        iLast = tm.index + tok.length;
      }
      if (iLast < segment.length) {
        out.push(<React.Fragment key={`t-${keyIdx++}`}>{segment.slice(iLast)}</React.Fragment>);
      }
    };

    while ((match = displayRe.exec(text)) !== null) {
      if (match.index > last) {
        pushInline(text.slice(last, match.index));
      }
      const html = renderLatex(match[1].trim(), true);
      out.push(
        <div
          key={`dm-${keyIdx++}`}
          className="math-scroll"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
      last = match.index + match[0].length;
    }
    if (last < text.length) {
      pushInline(text.slice(last));
    }
    return out;
  }, [text]);

  return <span className={className}>{nodes}</span>;
};
