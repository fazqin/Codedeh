import { useEffect, useRef } from 'react';
import { EditorState } from '@codemirror/state';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags } from '@lezer/highlight';
import { EditorView, basicSetup } from 'codemirror';
import { python } from '@codemirror/lang-python';
import { PostgreSQL, sql } from '@codemirror/lang-sql';

interface Props {
  value: string;
  onChange: (value: string) => void;
  ariaLabel?: string;
  language?: 'python' | 'sql';
  fillHeight?: boolean;
  readOnly?: boolean;
}

const pixelSyntaxStyle = HighlightStyle.define([
  { tag: [tags.keyword, tags.operatorKeyword], color: 'var(--pixel-accent)', fontWeight: '600' },
  { tag: [tags.string, tags.special(tags.string)], color: 'var(--pixel-primary)' },
  { tag: [tags.number, tags.bool, tags.null], color: 'var(--pixel-rune-text)' },
  { tag: [tags.comment, tags.lineComment, tags.blockComment], color: 'var(--pixel-muted)', fontStyle: 'italic' },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], color: 'var(--pixel-accent-soft)' },
  { tag: [tags.typeName, tags.className, tags.definition(tags.typeName)], color: 'var(--pixel-rune-text)' },
  { tag: [tags.operator, tags.punctuation, tags.bracket], color: 'var(--pixel-text-secondary)' },
  { tag: [tags.variableName, tags.propertyName], color: 'var(--pixel-text)' },
]);

/** CodeMirror 6 editor with dark pixel theme matching workspace CSS tokens. */
export default function CodeEditor({
  value,
  onChange,
  ariaLabel = 'Editor kode Python',
  language = 'python',
  fillHeight = false,
  readOnly = false,
}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!container.current) return;
    const extensions = [
      basicSetup,
      language === 'sql' ? sql({ dialect: PostgreSQL }) : python(),
      syntaxHighlighting(pixelSyntaxStyle),
      EditorView.lineWrapping,
      EditorView.updateListener.of((update) => {
        if (update.docChanged) onChangeRef.current(update.state.doc.toString());
      }),
      EditorView.theme(
        {
          '&': {
            fontSize: '14px',
            minHeight: '180px',
            backgroundColor: 'var(--pixel-editor)',
            color: 'var(--pixel-text)',
            ...(fillHeight ? { height: '100%' } : {}),
          },
          '.cm-scroller': {
            overflow: 'auto',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
          },
          '.cm-content': {
            paddingBlock: '10px',
            caretColor: 'var(--pixel-accent)',
          },
          '.cm-cursor, .cm-dropCursor': {
            borderLeftColor: 'var(--pixel-accent)',
            borderLeftWidth: '2px',
          },
          '.cm-gutters': {
            backgroundColor: 'var(--pixel-bg)',
            color: 'var(--pixel-muted)',
            borderRight: '2px solid var(--pixel-border)',
          },
          '.cm-activeLineGutter': {
            backgroundColor: 'var(--pixel-surface)',
            color: 'var(--pixel-accent)',
          },
          '.cm-activeLine': {
            backgroundColor: 'color-mix(in srgb, var(--pixel-rune) 12%, transparent)',
          },
          '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': {
            backgroundColor: 'var(--accent)',
          },
          '.cm-matchingBracket': {
            backgroundColor: 'color-mix(in srgb, var(--pixel-accent) 24%, transparent)',
            outline: '1px solid var(--pixel-accent)',
          },
          '&.cm-focused': {
            outline: '2px solid var(--pixel-rune)',
            outlineOffset: '-2px',
          },
        },
        { dark: true },
      ),
      EditorView.contentAttributes.of({ 'aria-label': ariaLabel }),
    ];
    if (readOnly) extensions.push(EditorState.readOnly.of(true));

    view.current = new EditorView({
      state: EditorState.create({
        doc: value,
        extensions,
      }),
      parent: container.current,
    });
    return () => {
      view.current?.destroy();
      view.current = null;
    };
  }, [ariaLabel, fillHeight, language, readOnly]);

  useEffect(() => {
    const editor = view.current;
    if (editor && editor.state.doc.toString() !== value) {
      editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: value } });
    }
  }, [value]);

  return (
    <div
      ref={container}
      className={`overflow-hidden border-2 border-[var(--pixel-border)] bg-[var(--pixel-editor)] ${fillHeight ? 'h-full min-h-[180px]' : ''}`}
    />
  );
}
