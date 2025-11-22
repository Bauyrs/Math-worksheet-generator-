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
    <div 
      className={`font-serif text-slate-800 w-full min-w-0 break-words whitespace-normal ${className}`} 
    >
      <ReactMarkdown
        remarkPlugins={[remarkMath]}
        rehypePlugins={[[rehypeKatex, { throwOnError: false }]]}
        components={{
          // Standard paragraph with relaxed leading for readability
          p: ({ children }) => (
            <div className="mb-2 last:mb-0 leading-relaxed">
              {children}
            </div>
          ),
          // Handle display math specially to allow scrolling if absolutely necessary, but keep flow
          div: ({ node, className, children, ...props }) => {
            if (className?.includes('math-display')) {
               return (
                 <div className="overflow-x-auto py-3 my-1 text-center w-full max-w-full no-scrollbar" {...props}>
                   {children}
                 </div>
               );
            }
            return <div className={className} {...props}>{children}</div>
          },
          strong: ({children}) => <span className="font-bold text-slate-900">{children}</span>
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

export default MathRenderer;