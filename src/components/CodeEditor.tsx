import { useEffect, useRef } from 'react';
import { EditorState } from '@codemirror/state';
import { EditorView, basicSetup } from 'codemirror';
import { python } from '@codemirror/lang-python';
import { PostgreSQL, sql } from '@codemirror/lang-sql';

interface Props {
  value: string;
  onChange: (value: string) => void;
  ariaLabel?: string;
  language?: 'python' | 'sql';
}

export default function CodeEditor({ value, onChange, ariaLabel = 'Editor kode Python', language = 'python' }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!container.current) return;
    view.current = new EditorView({
      state: EditorState.create({
        doc: value,
        extensions: [
          basicSetup,
          language === 'sql' ? sql({ dialect: PostgreSQL }) : python(),
          EditorView.lineWrapping,
          EditorView.updateListener.of((update) => {
            if (update.docChanged) onChangeRef.current(update.state.doc.toString());
          }),
          EditorView.theme({
            '&': { fontSize: '14px', minHeight: '180px' },
            '.cm-content': { paddingBlock: '8px' },
            '.cm-focused': { outline: '2px solid #1d4ed8', outlineOffset: '2px' },
          }),
          EditorView.contentAttributes.of({ 'aria-label': ariaLabel }),
        ],
      }),
      parent: container.current,
    });
    return () => {
      view.current?.destroy();
      view.current = null;
    };
  }, [ariaLabel, language]);

  useEffect(() => {
    const editor = view.current;
    if (editor && editor.state.doc.toString() !== value) {
      editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: value } });
    }
  }, [value]);

  return <div ref={container} className="overflow-hidden rounded border border-slate-300" />;
}
