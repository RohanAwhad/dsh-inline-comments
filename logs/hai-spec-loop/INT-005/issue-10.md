## Current Behavior
Follow-up to #7. Selections containing rendered HTTP links now offer **Add comment**, but selections that include other rendered inline references still do not:

- **File-path chips** — inline-code file paths and relative file links that render as clickable file references. Dragging across the text and the chip highlights the passage, but **Add comment** never appears.
- **Inline math** — `$...$` expressions (for example `$x^2$`) rendered in an assistant response or a rendered Markdown preview. A selection spanning the math highlights the passage, but **Add comment** never appears.

Plain text next to these elements still works. The same gap appears in assistant responses and in rendered Markdown sidebar previews.

## Desired Behavior
- A genuine native selection that includes rendered file-path chips and/or rendered math in an assistant response or a rendered Markdown preview offers **Add comment** near the selected text.
- The rendered file-path chip (its label and icon) and rendered math are part of the commentable passage, with the exact quote and the existing source attribution (assistant message/sequence; filename only for rendered previews, with no invented line numbers).
- Existing exclusions stay unchanged: images/media, form fields, code-block toolbars, other interactive controls, and other surfaces still do not offer Add comment.
- No regressions for plain text, Code, Plain text, rendered Markdown (links and non-links), PDF/Office previews, the editor/draft/Save flow, or pending-Add invalidation.
