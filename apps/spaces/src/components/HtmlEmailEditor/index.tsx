import { useEffect, useMemo, useRef, useState } from 'react'
import { basicSetup } from 'codemirror'
import { EditorState, Prec } from '@codemirror/state'
import { Decoration, DecorationSet, EditorView, keymap, ViewPlugin, ViewUpdate } from '@codemirror/view'
import { html } from '@codemirror/lang-html'
import { setDiagnostics } from '@codemirror/lint'
import { parser } from '@lezer/html'
import { htmlSyntaxIssues } from '../../utils/htmlSyntaxValidation'
import { getEmailTextLength } from '../../utils/emailTextLength'
import { CharacterCount, ExplanationButton, GeneralTooltip, styled } from '@horizontal-org/shira-ui'
import { useTranslation } from 'react-i18next'
import { useStore } from '../../store'
import { subscribe, unsubscribe } from '../../utils/customEvent'
import {
  getAnnotatableHtmlElement,
  getExplanationMarkRanges,
  getHtmlExplanationAtSelection,
  removeHtmlExplanation,
} from '../../utils/htmlExplanationMarks'

interface Props {
  initialContent?: string
  onChange: (source: string) => void
  maxLength?: number
  characterLimitErrorText?: string
}

export const HtmlEmailEditor = ({
  initialContent = '',
  onChange,
  maxLength,
  characterLimitErrorText,
}: Props) => {
  const { t } = useTranslation()
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)

  // Keeps the latest callback without recreating the editor
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  const [source, setSource] = useState(initialContent ?? '')
  const [canAddExplanation, setCanAddExplanation] = useState(false)
  const [activeExplanation, setActiveExplanation] = useState<number | null>(null)
  const [showExplanationButtonTooltip, setShowExplanationButtonTooltip] = useState(false)
  const selectedExplanation = useStore(state => state.selectedExplanation)
  const explanationIndexesRef = useRef(
    new Set(getExplanationMarkRanges(initialContent ?? '').map(({ index }) => index))
  )

  // Recheck syntax issues and text length when content changes
  const issues = useMemo(() => htmlSyntaxIssues(source), [source])
  const count = useMemo(() => getEmailTextLength(source), [source])

  useEffect(() => {
    // Updates the explanation controls from the current selection
    const updateExplanationSelection = (editor: EditorView) => {
      const selection = editor.state.selection.main
      const value = editor.state.doc.toString()
      const explanation = getHtmlExplanationAtSelection(value, selection.from, selection.to)
      const element = getAnnotatableHtmlElement(value, selection.from, selection.to)

      // Enables creation only for valid text outside an existing explanation
      setActiveExplanation(explanation)
      setCanAddExplanation(
        explanation === null && (
          canWrapSelection(value, selection.from, selection.to) ||
          (element !== null && element.explanationIndex === null)
        )
      )

      // Keeps the globally selected explanation in sync with the editor
      const { selectedExplanation, changeSelected } = useStore.getState()
      if (explanation !== selectedExplanation) changeSelected(explanation)
    }

    // Creates CodeMirror once with HTML support and line wrapping
    const editor = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: initialContent ?? '',
        extensions: [
          basicSetup,
          html(),
          disableEditorPanels,
          explanationHighlights,
          EditorView.lineWrapping,
          EditorView.contentAttributes.of({
            'aria-label': t('create_question.html_editor.title'),
          }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              const value = update.state.doc.toString()
              const currentExplanationIndexes = new Set(
                getExplanationMarkRanges(value).map(({ index }) => index)
              )
              // Remove explanation entries whose annotated HTML element was deleted.
              explanationIndexesRef.current.forEach((index) => {
                if (!currentExplanationIndexes.has(index)) {
                  useStore.getState().deleteExplanation(index)
                }
              })
              explanationIndexesRef.current = currentExplanationIndexes

              setSource(value)
              onChangeRef.current(value)
            }
            // Refreshes explanation state after content or selection changes
            if (update.docChanged || update.selectionSet) {
              updateExplanationSelection(update.view)
            }
          }),
        ],
      }),
    })

    // Exposes the instance to the remaining effects and initializes selection state
    view.current = editor
    explanationIndexesRef.current = new Set(
      getExplanationMarkRanges(editor.state.doc.toString()).map(({ index }) => index)
    )
    updateExplanationSelection(editor)

    return () => {
      view.current = null
      editor.destroy()
    }
  }, [])

  useEffect(() => {
    // Removes an explanation mark requested elsewhere in the application
    const handleDeleteExplanation = (event: CustomEvent<{ deleteIndex: number }>) => {
      const editor = view.current
      if (!editor) return

      const value = editor.state.doc.toString()
      const nextValue = removeHtmlExplanation(value, event.detail.deleteIndex)
      if (nextValue === value) return

      editor.dispatch({
        changes: { from: 0, to: editor.state.doc.length, insert: nextValue },
      })
    }

    // Subscribes while mounted and releases the custom event listener on cleanup
    subscribe('delete-explanation', handleDeleteExplanation)
    return () => unsubscribe('delete-explanation', handleDeleteExplanation)
  }, [])

  useEffect(() => {
    // Mirrors external content changes into CodeMirror
    const editor = view.current
    if (
      editor &&
      initialContent != null &&
      editor.state.doc.toString() !== initialContent
    ) {
      editor.dispatch({
        changes: {
          from: 0,
          to: editor.state.doc.length,
          insert: initialContent,
        },
      })
    }
  }, [initialContent])

  useEffect(() => {
    // Displays the current HTML syntax issues
    const editor = view.current
    if (editor)
      editor.dispatch(
        setDiagnostics(
          editor.state,
          issues.map((issue) => ({
            from: Math.min(issue.from, editor.state.doc.length),
            to: Math.min(issue.to, editor.state.doc.length),
            severity: 'error' as const,
            message: t(`create_question.html_editor.errors.${issue.code}`),
          }))
        )
      )
  }, [issues, t])

  useEffect(() => {
    // Refreshes the active mark when an explanation is selected from the side panel
    view.current?.dispatch({})
  }, [selectedExplanation])

  const blockEditorShortcut = () => true

  // Disables CodeMirror search navigation and its search and lint panels
  const disableEditorPanels = Prec.highest(keymap.of([
    { key: 'Mod-f', run: blockEditorShortcut },
    { key: 'Mod-g', run: blockEditorShortcut, shift: blockEditorShortcut },
    { key: 'F3', run: blockEditorShortcut, shift: blockEditorShortcut },
    { key: 'Mod-Shift-m', run: blockEditorShortcut },
  ]))

  const buildExplanationHighlights = (editor: EditorView) => {
    const source = editor.state.doc.toString()
    const activeIndex = useStore.getState().selectedExplanation

    return Decoration.set(
      getExplanationMarkRanges(source).map(({ from, to, index }) =>
        Decoration.mark({
          class: index === activeIndex
            ? 'cm-explanationMark cm-explanationMark-active'
            : 'cm-explanationMark',
        }).range(from, to)
      ),
      true
    )
  }

  // Highlights explanation content and refreshes it after edits or selection changes
  const explanationHighlights = ViewPlugin.fromClass(class {
    decorations: DecorationSet

    constructor(editor: EditorView) {
      this.decorations = buildExplanationHighlights(editor)
    }

    update(update: ViewUpdate) {
      this.decorations = buildExplanationHighlights(update.view)
    }
  }, {
    decorations: plugin => plugin.decorations,
  })

  const getTextNodeAt = (source: string, position: number, bias: -1 | 1) => {
    // Resolves a position only when it belongs to plain HTML text
    const node = parser.parse(source).resolve(position, bias)
    return node.name === 'Text' ? node : null
  }

  const canWrapSelection = (source: string, from: number, to: number) => {
    // Rejects empty or whitespace-only selections
    if (from === to || !source.slice(from, to).trim()) return false

    // Requires the whole selection to remain inside one text node
    const startText = getTextNodeAt(source, from, 1)
    const endText = getTextNodeAt(source, to, -1)
    if (!startText || !endText || startText.from !== endText.from || startText.to !== endText.to) {
      return false
    }

    // Prevents nested explanations and marks in non-visible content
    let ancestor = startText.parent
    while (ancestor) {
      if (ancestor.name === 'Element') {
        const openTag = ancestor.getChild('OpenTag')
        const tagName = openTag?.getChild('TagName')
        const name = tagName ? source.slice(tagName.from, tagName.to).toLowerCase() : ''
        if (['mark', 'script', 'style', 'title'].includes(name)) return false
      }
      ancestor = ancestor.parent
    }

    return true
  }

  return (
    <Wrapper>
      <EditorRow>
        <EditorHost ref={host} />
        <GeneralTooltip
          enabled={!canAddExplanation && activeExplanation === null}
          show={showExplanationButtonTooltip}
          setShow={setShowExplanationButtonTooltip}
          label={t('create_question.html_editor.explanation_tooltip')}
        >
          <ExplanationButton
            isText
            hasExplanation={activeExplanation !== null}
            active={activeExplanation !== null}
            disabled={!canAddExplanation || activeExplanation !== null}
            onClick={() => {
              const editor = view.current
              if (!editor) return

              // Reads and validates the selected text before wrapping it
              const { from, to } = editor.state.selection.main
              const value = editor.state.doc.toString()
              const canWrapText = canWrapSelection(value, from, to)
              const element = getAnnotatableHtmlElement(value, from, to)
              if (!canWrapText && !element) return

              // Allocates the next explanation identifier
              const store = useStore.getState()
              const newIndex = store.explanationIndex + 1
              if (canWrapText) {
                const openingMark = `<mark data-explanation="${newIndex}">`

                // Wraps selected visible text and preserves its selection range
                editor.dispatch({
                  changes: [
                    { from, insert: openingMark },
                    { from: to, insert: '</mark>' },
                  ],
                  selection: {
                    anchor: from + openingMark.length,
                    head: to + openingMark.length,
                  },
                })
              } else {
                editor.dispatch({
                  changes: {
                    from: element.insertionPosition,
                    insert: ` data-explanation="${newIndex}"`,
                  },
                })
              }
              // Registers the new explanation in the shared store.
              store.addExplanation(newIndex)
            }}
          />
        </GeneralTooltip>
      </EditorRow>

      {maxLength && (
        <CharacterCount currentLength={count} maxLength={maxLength} />
      )}
      {maxLength && count > maxLength && (
        <p role="alert">{characterLimitErrorText}</p>
      )}

    </Wrapper>
  )
}

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 16px;
  min-width: 0;

  .cm-editor {
    border: 1px solid ${props => props.theme.colors.dark.mediumGrey};
    text-align: left;
  }

  .cm-scroller {
    min-height: 240px;
    max-height: 480px;
    overflow: auto;
  }

  .cm-editor .cm-activeLine {
    background-color: color-mix(in srgb, ${props => props.theme.colors.light.paleGreen} 30%, transparent);
  }

  .cm-editor .cm-activeLineGutter {
    background-color: ${props => props.theme.colors.green2};
  }

  .cm-editor .cm-selectionMatch {
    background-color: ${props => props.theme.colors.green1};
  }

  .cm-editor .cm-explanationMark {
    background-color: ${props => props.theme.colors.green2};
    border-radius: 2px;
  }

  .cm-editor .cm-explanationMark-active {
    background-color: ${props => props.theme.colors.warning2};
  }
`

const EditorRow = styled.div`
  display: flex;
  align-items: flex-start;
  width: 100%;
`

const EditorHost = styled.div`
  flex: 1;
  min-width: 0;
`
