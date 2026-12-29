 * Resolves inline-code references against one turn's produced or delivered
 * paths and explicit mutation arguments. A reference resolves only when every
 * exact or basename match identifies one target. Ambiguous and unknown tokens stay inert.
 * @param paths - The turn's produced or delivered paths, already deduplicated.
 * @param openFile - The chat view's file opener.
 * @param label - Localizes the accessible open-label for a resolved path.
 * @param operations - successful mutations whose literal arguments may name the same canonical targets.
 * @param getFileTriggerProps - optional gesture bindings for the resolved original path.
 * @returns The resolver MarkdownText consumes; the full path rides `title`,
 * the same disambiguator the row's chips carry.
 */
export function producedFileMentions(
  paths: readonly string[],
  openFile: (path: string) => void,
  label: (path: string) => string,
  operations: readonly Pick<ProducedPath, 'path' | 'argumentPath'>[] = [],
  getFileTriggerProps?: (path: string) => NonNullable<ReturnType<MarkdownFileMentions['resolve']>>['contextMenuProps'],
): MarkdownFileMentions {
  return {
    resolve(value) {
      const matches = new Set(paths.filter(path => path === value || basename(path) === value))
      for (const operation of operations) {
        if (operation.argumentPath === value) matches.add(operation.path)
      }
      const path = matches.size === 1 ? matches.values().next().value : undefined
      if (path === undefined) return undefined
      const contextMenuProps = getFileTriggerProps?.(path)
      return { open: () => { openFile(path) }, label: label(path), title: path,
        ...(contextMenuProps === undefined ? {} : { contextMenuProps }) }
    },
  }
