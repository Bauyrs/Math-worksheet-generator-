import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

interface MathRendererProps {
  content: string;
  className?: string;
}

const MathRenderer: React.FC<MathRendererProps> = ({ content, className = "" }) => {
  return (
    <div className={`font-serif text-slate-800 ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkMath]}
        rehypePlugins={[[rehypeKatex, { throwOnError: false }]]}
        components={{
          // Render paragraphs as divs to allow block-level math (divs) inside them without HTML validation issues
          p: ({ children }) => <div className="mb-2 leading-relaxed">{children}</div>,
          // Styling for display math containers to allow scrolling if too wide
          div: ({ node, className, children, ...props }) => {
            if (className?.includes('math-display')) {
               return <div className="overflow-x-auto py-2 my-1 text-center" {...props}>{children}</div>
            }
            return <div className={`${className} overflow-x-auto`} {...props}>{children}</div>
          },
          // Handling bold text within steps
          strong: ({children}) => <span className="font-bold text-slate-900">{children}</span>
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

export default MathRenderer;