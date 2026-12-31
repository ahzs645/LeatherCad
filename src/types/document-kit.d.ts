/**
 * The parts of document-kit that are used here (vendor/document-kit). The kit
 * comes as built JavaScript with no types of its own. Measures are in points.
 */
declare module 'document-kit' {
  export type FontCharacters = { has(codePoint: number): boolean }
  export function fontCharacters(bytes: Uint8Array): FontCharacters
  export function lazyResource<T>(load: () => Promise<T>): () => Promise<T>
  export type Line = number | { exact: number }
  export type TextLook = { font?: string; size?: number; color?: string; bold?: boolean; italic?: boolean }
  export type TextRun = TextLook & { type: 'text'; text: string }
  export type Inline = TextRun | { type: 'tab' } | { type: 'field'; field: 'page' | 'pages' }
  export type Inlines = string | Inline[]
  export type Align = 'left' | 'center' | 'right'
  export type Border = { style?: 'none' | 'single'; width?: number; color?: string }
  export type BlockLook = TextLook & { align?: Align; before?: number; after?: number; line?: Line; keepWithNext?: boolean }
  export type Block = { type: string }
  export type Picture = { bytes: Uint8Array; svg?: string; width?: number; height?: number }
  type Sides<T> = { top?: T; right?: T; bottom?: T; left?: T }
  export type Cell = { content?: Inlines | null; blocks?: Block[] }
  export type CellOptions = { blocks?: Block[]; align?: Align; verticalAlign?: 'top' | 'center' | 'bottom'; text?: TextLook; borders?: Sides<Border>; padding?: Sides<number>; colSpan?: number }
  export type Row = { cells: Cell[] }
  export type Section = { body: Block[] }
  export type Document = { sections: Section[] }
  type ParagraphOptions = {
    style?: string; text?: TextLook; align?: Align; keepWithNext?: boolean; keepLinesTogether?: boolean
    spacing?: { before?: number; after?: number; line?: Line }; indent?: { left?: number; hanging?: number }; tabs?: Array<{ at: number | 'end'; align?: Align }>
  }
  type Theme = {
    body?: BlockLook; title?: BlockLook; headings?: BlockLook[]; footer?: BlockLook
    table?: { size?: number; line?: Line }
  }

  export function text(value: string, look?: TextLook): TextRun
  export function tab(): Inline
  export function pageNumber(): Inline
  export function pageCount(): Inline
  export function paragraph(content: Inlines, options?: ParagraphOptions): Block
  export function title(content: Inlines, options?: ParagraphOptions): Block
  export function heading(level: number, content: Inlines): Block
  export function list(items: Inlines[]): Block
  export function image(bytes: Uint8Array, options?: Omit<Picture, 'bytes'>): Picture
  export function figure(picture: Picture, options?: { fit?: { width?: number; height?: number; upscale?: boolean }; align?: Align; alt?: string }): Block
  export function cell(content: Inlines | null, options?: CellOptions): Cell
  export function row(cells: Cell[], options?: { cantSplit?: boolean; keepWithNext?: boolean; repeat?: boolean }): Row
  export function table(rows: Row[], options?: {
    columnWidths?: number[]; size?: number; line?: Line; spaceAfter?: number; cellPadding?: Sides<number>
    borders?: Sides<Border> & { insideHorizontal?: Border; insideVertical?: Border }
  }): Block
  export function section(body: Block[], options?: { page?: { paper: { width: number; height: number }; margins: Required<Sides<number>> & { header: number; footer: number } }; footer?: Block[] }): Section
  export function document(sections: Section[], options?: {
    metadata?: { title?: string; subject?: string }
    theme?: Theme
  }): Document
}

declare module 'document-kit/docx' {
  import type { Document } from 'document-kit'
  export function writeDocx(document: Document, options?: { creator?: string; embedFonts?: Array<{ family: string; bytes: Uint8Array; weight?: number }> }): Promise<Uint8Array<ArrayBuffer>>
}

declare module 'document-kit/layout' {
  export type LaidOut = {
    pageCount: number
    pageSizes: Array<{ widthPt: number; heightPt: number }>
    pageText: string[]
    pageLines: Array<Array<{ text: string; x: number; y: number }>>
    toPages(): { pages: string[] }
    toPdf(options?: { info?: { title?: string; subject?: string; creator?: string; producer?: string; creationDate?: Date } }): { bytes: Uint8Array<ArrayBuffer> }
  }
  export function layoutDocx(docx: Uint8Array, options?: { namedFonts?: Array<{ family: string; bytes: Uint8Array; weight?: number }>; cacheNamedFonts?: boolean; tagged?: boolean }): Promise<LaidOut>
}
