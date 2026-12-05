import React, { useRef, useCallback, useState, useEffect } from 'react';
import { FiUpload, FiFile, FiX, FiCopy, FiCheck, FiCode } from 'react-icons/fi';

const COMMENT_PATTERNS: Record<string, RegExp> = {
  python: /^\s*#/,
  javascript: /^\s*\/\//,
  typescript: /^\s*\/\//,
  java: /^\s*\/\//,
  c: /^\s*\/\//,
  "c++": /^\s*\/\//,
  csharp: /^\s*\/\//,
  go: /^\s*\/\//,
  rust: /^\s*\/\//,
  ruby: /^\s*#/,
  php: /^\s*#/,
  swift: /^\s*\/\//,
  kotlin: /^\s*\/\//,
  scala: /^\s*\/\//,
  r: /^\s*#/,
  perl: /^\s*\/\//,
  lua: /^\s*--/,
  haskell: /^\s*--/,
  dart: /^\s*\/\//,
  elixir: /^\s*#/,
  bash: /^\s*#/,
  shell: /^\s*#/,
  sql: /^\s*--/,
  julia: /^\s*#/,
  groovy: /^\s*\/\//,
  powershell: /^\s*\/\//,
  fortran: /^\s!* /,
  pascal: /^\s*(\(*\|\)\*)?\*\//,
  clojure: /^\s*;/,
  objectivec: /^\s*\/\//,
};

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language?: string;
  placeholder?: string;
  className?: string;
  onFilesChange?: (files: Record<string, string>) => void;
  files?: Record<string, string>;
}

const DEFAULT_TEMPLATES: Record<string, string> = {
  python: `# Write your Python solution here

def solution():
    """
    Implement your solution below.
    """
    pass

if __name__ == "__main__":
    solution()
`,
  javascript: `// Write your JavaScript solution here

function solution() {
  // Implement your solution below
}

solution();
`,
  typescript: `// Write your TypeScript solution here

function solution(): void {
  // Implement your solution below
}

solution();
`,
  java: `// Write your Java solution here

public class Main {
    public static void main(String[] args) {
        // Implement your solution below
    }
}
`,
  c: `// Write your C solution here
#include <stdio.h>

int main() {
    // Implement your solution below
    return 0;
}
`,
  "c++": `// Write your C++ solution here
#include <iostream>
#include <vector>
#include <string>

using namespace std;

int main() {
    // Implement your solution below
    return 0;
}
`,
  "c#": `// Write your C# solution here
using System;

class Program {
    static void Main() {
        // Implement your solution below
    }
}
`,
  go: `// Write your Go solution here
package main

import "fmt"

func main() {
    // Implement your solution below
    fmt.Println("Ready")
}
`,
  rust: `// Write your Rust solution here
fn main() {
    // Implement your solution below
    println!("Ready");
}
`,
  ruby: `# Write your Ruby solution here

def solution
  # Implement your solution below
end

solution
`,
  php: `<?php
// Write your PHP solution here

function solution() {
    // Implement your solution below
}

solution();
?>`,
  swift: `// Write your Swift solution here
import Foundation

func solution() {
    // Implement your solution below
}

solution()
`,
  kotlin: `// Write your Kotlin solution here

fun main() {
    // Implement your solution below
}
`,
  scala: `// Write your Scala solution here

object Main extends App {
    // Implement your solution below
}
`,
  r: `# Write your R solution here

`,
  perl: `#!/usr/bin/perl
use strict;
use warnings;

# Write your Perl solution here
`,
  lua: `-- Write your Lua solution here

`,
  haskell: `-- Write your Haskell solution here

main :: IO ()
main = putStrLn "Ready"
`,
  dart: `// Write your Dart solution here

void main() {
  // Implement your solution below
}
`,
  elixir: `# Write your Elixir solution here

`,
  bash: `#!/bin/bash
# Write your Bash script here

`,
  julia: `# Write your Julia solution here

`,
  groovy: `// Write your Groovy solution here

`,
  powershell: `# Write your PowerShell script here

`,
  fortran: `! Write your Fortran solution here
program main
    print *, "Ready"
end program main
`,
  pascal: `program Main;
begin
    writeln('Ready');
end.
`,
  ocaml: `(* Write your OCaml solution here *)

`,
  clojure: `;; Write your Clojure solution here

`,
  zig: `// Write your Zig solution here
const std = @import("std");

pub fn main() void {
    // Implement your solution below
}
`,
  nim: `# Write your Nim solution here

`,
  coffeescript: `# Write your CoffeeScript solution here

`,
  "objective-c": `// Write your Objective-C solution here
#import <Foundation/Foundation.h>

int main() {
    @autoreleasepool {
        // Implement your solution below
    }
    return 0;
}
`,

  sql: `-- Write your SQL query here

SELECT
  column1,
  column2,
  column3
FROM
  table_name
WHERE condition;

-- Example: SELECT name, age, email FROM users WHERE age > 25;`,

}

export default function CodeEditor({
  value,
  onChange,
  language = 'python',
  placeholder = '// Write your solution here...',
  className = '',
  onFilesChange,
  files = {},
}: CodeEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);
  const [activeLine, setActiveLine] = useState(1);
  const [commentedLines, setCommentedLines] = useState<Set<number>>(new Set());
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, string>>(files);

  useEffect(() => {
    setUploadedFiles(files);
  }, [files]);

  useEffect(() => {
    const language = (value.match(/^\s*```(\w+)/) || [, 'python'])[1] as string || 'python';
    const pattern = COMMENT_PATTERNS[language] || /^\s*\/\//;
    const valueLines = value.split('\n');
    const commented: Set<number> = new Set();
    valueLines.forEach((line, index) => {
      if (pattern.test(line)) {
        commented.add(index + 1);
      }
    });
    setCommentedLines(commented);
  }, [value, language]);

  const syncScroll = useCallback(() => {
    if (textareaRef.current && lineNumbersRef.current) {
      lineNumbersRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  }, []);

  const updateCursorPosition = () => {
    if (textareaRef.current) {
      const textBeforeCursor = value.substring(0, textareaRef.current.selectionStart);
      const line = textBeforeCursor.split('\n').length;
      setActiveLine(line);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = (reader.result as string).split(',')[1];
      const newFiles = { ...uploadedFiles, [file.name]: base64 };
      setUploadedFiles(newFiles);
      onFilesChange?.(newFiles);
    };
    reader.readAsDataURL(file);
    if (e.target) e.target.value = '';
  };

  const removeFile = (filename: string) => {
    const newFiles = { ...uploadedFiles };
    delete newFiles[filename];
    setUploadedFiles(newFiles);
    onFilesChange?.(newFiles);
  };

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      const textarea = textareaRef.current;
      if (!textarea) return;

      const { selectionStart, selectionEnd } = textarea;

      // Tab key - insert 4 spaces
      if (e.key === 'Tab') {
        e.preventDefault();

        if (e.shiftKey) {
          const lineStart = value.lastIndexOf('\n', selectionStart - 1) + 1;
          const lineText = value.substring(lineStart, selectionStart);
          const spacesToRemove = lineText.match(/^ {1,4}/)?.[0]?.length || 0;

          if (spacesToRemove > 0) {
            const newValue =
              value.substring(0, lineStart) +
              value.substring(lineStart + spacesToRemove);
            onChange(newValue);
            requestAnimationFrame(() => {
              textarea.selectionStart = textarea.selectionEnd =
                selectionStart - spacesToRemove;
              updateCursorPosition();
            });
          }
        } else {
          const newValue =
            value.substring(0, selectionStart) +
            '    ' +
            value.substring(selectionEnd);
          onChange(newValue);
          requestAnimationFrame(() => {
            textarea.selectionStart = textarea.selectionEnd =
              selectionStart + 4;
            updateCursorPosition();
          });
        }
        return;
      }

      // Enter key - auto-indent
      if (e.key === 'Enter') {
        e.preventDefault();

        const lineStart = value.lastIndexOf('\n', selectionStart - 1) + 1;
        const currentLine = value.substring(lineStart, selectionStart);
        const indent = currentLine.match(/^\s*/)?.[0] || '';
        const lastChar = value[selectionStart - 1];
        let extraIndent = '';

        if (['{', '(', '[', ':'].includes(lastChar)) {
          extraIndent = '    ';
        }

        const newIndent = indent + extraIndent;
        let insertion = '\n' + newIndent;

        // Auto-close brackets: place cursor between them
        if (lastChar === '{' && value[selectionStart] === '}') {
          insertion = '\n' + newIndent + '\n' + indent;
          const newValue =
            value.substring(0, selectionStart) + insertion + value.substring(selectionEnd);
          onChange(newValue);
          requestAnimationFrame(() => {
            textarea.selectionStart = textarea.selectionEnd =
              selectionStart + newIndent.length + 1;
            updateCursorPosition();
          });
        } else {
          const newValue =
            value.substring(0, selectionStart) + insertion + value.substring(selectionEnd);
          onChange(newValue);
          requestAnimationFrame(() => {
            textarea.selectionStart = textarea.selectionEnd =
              selectionStart + insertion.length;
            updateCursorPosition();
          });
        }
        return;
      }

      // Auto-close brackets and quotes
      const autoCloseMap: Record<string, string> = {
        '{': '}', '(': ')', '[': ']', '"': '"', "'": "'", '`': '`',
      };

      if (autoCloseMap[e.key]) {
        if (['"', "'", '`'].includes(e.key)) {
          if (value[selectionStart - 1] === e.key) return;
        }
        e.preventDefault();
        const newValue =
          value.substring(0, selectionStart) +
          e.key +
          autoCloseMap[e.key] +
          value.substring(selectionEnd);
        onChange(newValue);
        requestAnimationFrame(() => {
          textarea.selectionStart = textarea.selectionEnd = selectionStart + 1;
          updateCursorPosition();
        });
        return;
      }

      // Skip closing bracket
      if (['}', ')', ']', '"', "'", '`'].includes(e.key)) {
        if (value[selectionStart] === e.key) {
          e.preventDefault();
          requestAnimationFrame(() => {
            textarea.selectionStart = textarea.selectionEnd = selectionStart + 1;
            updateCursorPosition();
          });
          return;
        }
      }

      // Backspace - remove paired bracket
      if (e.key === 'Backspace') {
        const charBefore = value[selectionStart - 1];
        const charAfter = value[selectionStart];
        const pairMap: Record<string, string> = {
          '{': '}', '(': ')', '[': ']', '"': '"', "'": "'", '`': '`',
        };
        if (pairMap[charBefore] === charAfter && selectionStart === selectionEnd) {
          e.preventDefault();
          const newValue =
            value.substring(0, selectionStart - 1) + value.substring(selectionStart + 1);
          onChange(newValue);
          requestAnimationFrame(() => {
            textarea.selectionStart = textarea.selectionEnd = selectionStart - 1;
            updateCursorPosition();
          });
          return;
        }
      }
    },
    [value, onChange]
  );

  const lines = value.split('\n');
  const minLines = Math.max(lines.length, 18);
  const ext = LANGUAGE_EXTENSIONS[language] || 'txt';
  const fileName = `solution.${ext}`;

  return (
    <div
      className={`flex flex-col rounded-xl overflow-hidden border border-slate-800 bg-[#070b14] shadow-card font-mono text-xs sm:text-sm ${className}`}
    >
      {/* Top IDE Toolbar */}
      <div className="bg-[#0b1120] border-b border-slate-800/80 px-3.5 py-2 flex items-center justify-between shrink-0 select-none">
        <div className="flex items-center gap-2">
          {/* Active File Tab */}
          <div className="flex items-center gap-2 px-3 py-1 bg-[#131b2e] rounded-md border border-slate-700/60 text-slate-200 text-xs font-medium">
            <FiCode className="w-3.5 h-3.5 text-primary-400" />
            <span>{fileName}</span>
            <span className="text-[10px] uppercase font-semibold text-slate-500 tracking-wider ml-1">
              {language}
            </span>
          </div>

          {/* Upload Button if enabled */}
          
        </div>

        {/* Right Tools: Line counter & Copy */}
        <div className="flex items-center gap-3">
          <div className="text-[11px] text-slate-500 hidden sm:block">
            Line {activeLine}, Col 1 &bull; {lines.length} {lines.length === 1 ? 'line' : 'lines'}
          </div>

          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs text-slate-400 hover:text-slate-200 bg-[#0f172a] hover:bg-slate-800 border border-slate-800 rounded-md transition-colors"
            title="Copy code"
          >
            {copied ? (
              <>
                <FiCheck className="w-3 h-3 text-emerald-400" />
                <span className="text-emerald-400 font-medium">Copied</span>
              </>
            ) : (
              <>
                <FiCopy className="w-3 h-3" />
                <span className="hidden sm:inline">Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Auxiliary Attached Files Bar */}
      

      {/* Code Text Area with Line Numbers */}
      <div className="flex-1 flex overflow-hidden relative min-h-[320px]">
        {/* Line numbers gutter */}
        <div
          ref={lineNumbersRef}
          className="shrink-0 w-11 sm:w-12 bg-[#090d18] border-r border-slate-800/80 overflow-hidden select-none py-3 font-mono text-xs"
          style={{ scrollbarWidth: 'none' }}
        >
          {Array.from({ length: minLines }).map((_, i) => {
            const lineNum = i + 1;
            const isCurrent = lineNum === activeLine;
            const isCommented = commentedLines.has(lineNum);
            return (
              <div
                key={i}
                className={`text-right pr-3 leading-6 h-6 transition-colors ${
                  isCurrent
                    ? 'text-primary-400 font-semibold bg-primary-500/10'
                    : isCommented
                    ? 'text-slate-500 bg-slate-900/30'
                    : 'text-slate-600'
                }`}
              >
                {lineNum <= lines.length ? lineNum : ''}
              </div>
            );
          })}
        </div>

        {/* Textarea */}
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            updateCursorPosition();
          }}
          onClick={updateCursorPosition}
          onKeyUp={updateCursorPosition}
          onKeyDown={handleKeyDown}
          onScroll={syncScroll}
          className="flex-1 bg-transparent text-slate-100 p-3 font-mono text-xs sm:text-sm leading-6 resize-none focus:outline-none placeholder-slate-600 selection:bg-primary-900/60 selection:text-white"
          style={{ tabSize: 4 }}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          data-gramm="false"
          placeholder={placeholder}
        />
      </div>
    </div>
  );
}

const LANGUAGE_EXTENSIONS: Record<string, string> = {
  python: 'py',
  javascript: 'js',
  typescript: 'ts',
  java: 'java',
  c: 'c',
  "c++": 'cpp',
  "c#": 'cs',
  go: 'go',
  rust: 'rs',
  ruby: 'rb',
  php: 'php',
  swift: 'swift',
  kotlin: 'kt',
  scala: 'scala',
  r: 'r',
  perl: 'pl',
  lua: 'lua',
  haskell: 'hs',
  dart: 'dart',
  elixir: 'ex',
  bash: 'sh',
  julia: 'jl',
  groovy: 'groovy',
  powershell: 'ps1',
  fortran: 'f90',
  pascal: 'pas',
  ocaml: 'ml',
  clojure: 'clj',
  zig: 'zig',
  nim: 'nim',
  coffeescript: 'coffee',
  "objective-c": 'm',
  sql: 'sql',
};

export { DEFAULT_TEMPLATES };

