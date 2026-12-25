import React from 'react';
import { Link } from 'react-router-dom';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  to?: string;
  className?: string;
}

export default function BrandLogo({ size = 'md', to = '/', className = '' }: BrandLogoProps) {
  const iconSizes = {
    sm: 'w-7 h-7 text-xs',
    md: 'w-9 h-9 text-sm',
    lg: 'w-11 h-11 text-base',
  };

  const textSizes = {
    sm: 'text-base',
    md: 'text-lg',
    lg: 'text-xl',
  };

  const content = (
    <div className={`inline-flex items-center gap-2.5 font-display tracking-tight group ${className}`}>
      <div
        className={`${iconSizes[size]} relative rounded-lg logo-mark flex items-center justify-center font-bold text-[#2a1a10] transition-transform group-hover:-rotate-3`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-5 h-5 text-white"
        >
          <path d="M4 6v12" />
          <path d="M20 6v12" />
          <path d="M4 12h16" />
          <circle cx="12" cy="12" r="2.5" fill="white" stroke="none" />
        </svg>
      </div>
      <span className={`${textSizes[size]} font-bold text-white tracking-tight`}>
        Hire<span className="text-indigo-400">Ready</span>
      </span>
    </div>
  );

  if (to) {
    return <Link to={to} className="inline-flex focus:outline-none">{content}</Link>;
  }

  return content;
}
