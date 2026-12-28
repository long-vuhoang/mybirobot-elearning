/** Trình soạn code: tô màu JavaScript, gợi ý lệnh robot, tô dòng lỗi. Tải riêng vì chỉ bài viết code mới cần. */
import { autocompletion, type Completion, type CompletionContext, completionKeymap, snippetCompletion } from '@codemirror/autocomplete';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { javascript } from '@codemirror/lang-javascript';
import { bracketMatching, HighlightStyle, indentOnInput, syntaxHighlighting } from '@codemirror/language';
import { EditorState, StateEffect, StateField } from '@codemirror/state';
import { Decoration, type DecorationSet, drawSelection, EditorView, keymap, lineNumbers } from '@codemirror/view';
import { tags } from '@lezer/highlight';
import { COMMANDS, type RobotKind } from 'mybirobot-sdk';
import { useEffect, useRef } from 'react';
import { TEXT } from './text.ts';

const markLine = StateEffect.define<number | null>();
const markedLine = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(marks, transaction) {
    let next = transaction.docChanged ? Decoration.none : marks;
    for (const effect of transaction.effects) if (effect.is(markLine)) {
      const { doc } = transaction.state;
      next = effect.value && effect.value <= doc.lines ? Decoration.set([Decoration.line({ class: 'cm-bad-line' }).range(doc.line(effect.value).from)]) : Decoration.none;
    }
    return next;
  },
  provide: (field) => EditorView.decorations.from(field),
});

const colors = HighlightStyle.define([
  { tag: [tags.keyword, tags.bool, tags.null], color: 'var(--brand-text)' },
  { tag: [tags.number, tags.string], color: 'var(--force-text)' },
  { tag: tags.comment, color: 'var(--text-faint)' },
]);

/** #{…} là chỗ con trỏ nhảy tới để điền. */
const HELPERS: Completion[] = [
  snippetCompletion('cm(#{số})', { label: 'cm', type: 'function', detail: 'xăng-ti-mét sang mét' }),
  snippetCompletion('deg(#{số})', { label: 'deg', type: 'function', detail: 'độ sang radian' }),
  snippetCompletion('toDegrees(#{góc})', { label: 'toDegrees', type: 'function', detail: 'radian sang độ' }),
  snippetCompletion('wrapAngle(#{góc})', { label: 'wrapAngle', type: 'function', detail: 'đưa góc về từ −π đến π' }),
  snippetCompletion('log(#{giá trị})', { label: 'log', type: 'function', detail: 'in ra khung tin nhắn' }),
  { label: 'robot', type: 'variable', detail: 'các lệnh robot' },
];
/** Gợi ý lấy thẳng từ danh sách lệnh của SDK, nên không bao giờ gợi ý lệnh robot này không có. */
const commandsOf = (robot: RobotKind): Completion[] => Object.entries(COMMANDS).filter(([, spec]) => (spec.robots as readonly RobotKind[]).includes(robot)).map(([name, { params, summary }]) =>
  snippetCompletion(`${name}(${Object.entries(params).filter(([, param]) => !('default' in param)).map(([param]) => `#{${param}}`).join(', ')})`, { label: name, type: 'method', detail: `(${Object.keys(params).join(', ')})`, info: summary }));

function suggest(robot: RobotKind): (context: CompletionContext) => { from: number; options: Completion[]; validFor: RegExp } | null {
  const commands = commandsOf(robot);
  return (context) => {
    const command = context.matchBefore(/\brobot\.\w*/), word = context.matchBefore(/\w+/);
    if (command) return { from: command.from + 'robot.'.length, options: commands, validFor: /^\w*$/ };
    return word && context.state.sliceDoc(word.from - 1, word.from) !== '.' ? { from: word.from, options: HELPERS, validFor: /^\w*$/ } : null;
  };
}

export default function CodeEditor({ code, robot, badLine, onChange, onShown }: { code: string; robot: RobotKind; badLine: number | null; onChange(code: string): void; /** Trình soạn code đã hiện. */ onShown(): void }) {
  const holder = useRef<HTMLDivElement>(null), editor = useRef<EditorView>(null), changed = useRef(onChange), shown = useRef(onShown), initial = useRef(code);
  useEffect(() => { changed.current = onChange; }, [onChange]);
  useEffect(() => {
    const view = new EditorView({
      parent: holder.current!,
      state: EditorState.create({
        doc: initial.current,
        extensions: [
          lineNumbers(), history(), drawSelection(), indentOnInput(), bracketMatching(), javascript(), syntaxHighlighting(colors), markedLine, EditorView.lineWrapping,
          autocompletion({ override: [suggest(robot)], icons: false }),
          // Phím Tab để nguyên cho việc di chuyển bằng bàn phím, không bắt nó thụt dòng.
          keymap.of([...completionKeymap, ...defaultKeymap, ...historyKeymap]),
          EditorView.contentAttributes.of({ 'aria-label': TEXT.code, tabindex: '0', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false' }),
          EditorView.updateListener.of((update) => { if (update.docChanged) changed.current(update.state.doc.toString()); }),
        ],
      }),
    });
    editor.current = view;
    shown.current();
    return () => view.destroy();
  }, [robot]);
  useEffect(() => {
    const view = editor.current!;
    view.dispatch({ effects: [markLine.of(badLine), ...(badLine && badLine <= view.state.doc.lines ? [EditorView.scrollIntoView(view.state.doc.line(badLine).from, { y: 'nearest' })] : [])] });
  }, [badLine]);
  return <div ref={holder} className="bot-code" />;
}
