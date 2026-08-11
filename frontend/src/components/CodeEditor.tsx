import React, { useRef, useCallback, useState, useEffect } from 'react';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language?: string;
  placeholder?: string;
  className?: string;
}

const DEFAULT_TEMPLATES: Record<string, string> = {
  python: `# Write your Python code here

def main():
    pass

if __name__ == "__main__":
    main()
`,
  javascript: `// Write your JavaScript code here

function main() {
  
}

main();
`,
  typescript: `// Write your TypeScript code here

function main(): void {
  
}

main();
`,
  java: `// Write your Java code here

public class Main {
    public static void main(String[] args) {
        
    }
}
`,
  c: `// Write your C code here
#include <stdio.h>

int main() {
    
    return 0;
}
`,
  "c++": `// Write your C++ code here
#include <iostream>
using namespace std;

int main() {
    
    return 0;
}
`,
  "c#": `// Write your C# code here
using System;

class Program {
    static void Main() {
        
    }
}
`,
  go: `// Write your Go code here
package main

import "fmt"

func main() {
    
}
`,
  rust: `// Write your Rust code here
fn main() {
    
}
`,
  ruby: `# Write your Ruby code here

def main
    
end

main
`,
  php: `<?php
// Write your PHP code here

?>`,
  swift: `// Write your Swift code here

import Foundation

print("Hello, World!")
`,
  kotlin: `// Write your Kotlin code here

fun main() {
    
}
`,
  scala: `// Write your Scala code here

object Main extends App {
    
}
`,
  r: `# Write your R code here

`,
  perl: `#!/usr/bin/perl
# Write your Perl code here

use strict;
use warnings;
`,
  lua: `-- Write your Lua code here

`,
  haskell: `-- Write your Haskell code here

main :: IO ()
main = do
    
`,
  dart: `// Write your Dart code here

void main() {
    
}
`,
  elixir: `# Write your Elixir code here

`,
  bash: `#!/bin/bash
# Write your Bash script here

`,
  julia: `# Write your Julia code here

`,
  groovy: `// Write your Groovy code here

`,
  powershell: `# Write your PowerShell script here

`,
  fortran: `! Write your Fortran code here
program main
    
end program main
`,
  pascal: `program Main;
begin
    
end.
`,
  ocaml: `(* Write your OCaml code here *)

`,
  clojure: `;; Write your Clojure code here

`,
  zig: `// Write your Zig code here
const std = @import("std");

pub fn main() void {
    
}
`,
  nim: `# Write your Nim code here

`,
  coffeescript: `# Write your CoffeeScript here

`,
  "objective-c": `// Write your Objective-C code here
#import <Foundation/Foundation.h>

int main() {
    @autoreleasepool {
        
    }
    return 0;
}
`,
};

export default function CodeEditor({
  value,
  onChange,
  language = 'python',
  placeholder = '// Write your code here...',
  className = '',
}: CodeEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [lineCount, setLineCount] = useState(20);

  useEffect(() => {
    setLineCount(Math.max(value.split('\n').length + 5, 20));
  }, [value]);

  const syncScroll = useCallback(() => {
    if (textareaRef.current && lineNumbersRef.current) {
      lineNumbersRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  }, []);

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
          });
        } else {
          const newValue =
            value.substring(0, selectionStart) + insertion + value.substring(selectionEnd);
          onChange(newValue);
          requestAnimationFrame(() => {
            textarea.selectionStart = textarea.selectionEnd =
              selectionStart + insertion.length;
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
        });
        return;
      }

      // Skip closing bracket
      if (['}', ')', ']', '"', "'", '`'].includes(e.key)) {
        if (value[selectionStart] === e.key) {
          e.preventDefault();
          requestAnimationFrame(() => {
            textarea.selectionStart = textarea.selectionEnd = selectionStart + 1;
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
          });
          return;
        }
      }
    },
    [value, onChange]
  );

  const lines = value.split('\n');

  return (
    <div
      ref={containerRef}
      className={`flex rounded-xl overflow-hidden border border-dark-700 bg-dark-950 font-mono text-sm ${className}`}
    >
      {/* Line numbers */}
      <div
        ref={lineNumbersRef}
        className="shrink-0 w-12 bg-dark-900/50 border-r border-dark-700 overflow-hidden select-none py-4"
        style={{ scrollbarWidth: 'none' }}
      >
        {lines.map((_, i) => (
          <div key={i} className="text-right pr-3 text-dark-600 text-xs leading-6 h-6">
            {i + 1}
          </div>
        ))}
        {lines.length < 20 &&
          Array.from({ length: 20 - lines.length }).map((_, i) => (
            <div key={`e-${i}`} className="text-right pr-3 text-dark-700 text-xs leading-6 h-6">
              {lines.length + i + 1}
            </div>
          ))}
      </div>

      {/* Textarea */}
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        onScroll={syncScroll}
        className="flex-1 bg-transparent text-dark-100 p-4 font-mono text-sm leading-6 resize-none focus:outline-none placeholder-dark-600"
        style={{ tabSize: 4 }}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        data-gramm="false"
        placeholder={placeholder}
      />
    </div>
  );
}

export { DEFAULT_TEMPLATES };
