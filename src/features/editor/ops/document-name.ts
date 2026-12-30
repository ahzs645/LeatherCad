/** What a saved drawing is called on disk: its own name, without what a file name may not hold. */
export function documentFileName(name: string | null | undefined, extension: string): string {
  const safe = [...(name ?? '').replace(/(\.doc)?\.(json|lcad|lcc)$/i, '').replace(/[<>:"/\\|?*]/g, '-')]
    .filter((character) => character.charCodeAt(0) >= 32).join('').trim().replace(/^\.+|\.+$/g, '')
  return `${safe || 'leathercraft-doc'}.${extension}`
}
