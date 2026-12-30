import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type {
  TemplateRepositoryEntry,
  TemplateRepositoryFolder,
  TemplateRepositoryMoveDirection,
  TemplateRepositorySortKey,
} from '../templates/template-repository'
import {
  getCatalogItemCount,
  type CatalogGroupPatch,
  type CatalogItemPatch,
  type CatalogRepositoryItem,
  type CatalogRepositoryMoveDirection,
  type CatalogRepositoryShop,
  type CatalogRepositorySortKey,
  type CatalogShopPatch,
} from '../templates/catalog-repository'
import { decodeCatalogZipBmpToObjectUrl } from '../templates/catalog-image-preview'
import { PRESET_META } from '../data/sample-doc-meta'
import { CatalogEditorPanel } from './CatalogEditorPanel'
import { ModalWindow } from './ModalWindow'
import './TemplateRepositoryModal.css'

type TemplateRepositoryTab = 'templates' | 'catalog' | 'presets'
type CatalogItemSort = 'group' | 'name' | 'category' | 'image'

type TemplateRepositoryModalProps = {
  open: boolean
  onClose: () => void
  templateRepository: TemplateRepositoryEntry[]
  templateRepositoryFolders: TemplateRepositoryFolder[]
  catalogRepository: CatalogRepositoryShop[]
  selectedTemplateEntryId: string | null
  selectedTemplateEntry: TemplateRepositoryEntry | null
  selectedTemplateFolderId: string | null
  selectedCatalogShopId: string | null
  selectedPresetId: string
  onSelectTemplateEntry: (entryId: string) => void
  onSelectTemplateFolder: (folderId: string | null) => void
  onSelectCatalogShop: (shopId: string) => void
  onSelectPreset: (presetId: string) => void
  onSaveTemplate: () => void
  onExportRepository: () => void
  onImportRepository: () => void
  onImportCatalog: () => void
  onExportCatalog: (shopId: string) => void
  onLoadPreset: () => void
  onLoadAsDocument: () => void
  onInsertIntoDocument: () => void
  onSeparateIntoShapes: () => void
  onStampAlongSelectedShape?: () => void
  onFlipTemplate?: (entryId: string, axis: 'horizontal' | 'vertical') => void
  onDeleteTemplate: (entryId: string) => void
  onMoveTemplate: (entryId: string, direction: TemplateRepositoryMoveDirection) => void
  onSortTemplates: (sortKey: TemplateRepositorySortKey) => void
  onCreateTemplateFolder: () => void
  onRenameTemplateFolder: (folderId: string) => void
  onDeleteTemplateFolder: (folderId: string) => void
  onMoveTemplateToFolder: (entryId: string, folderId: string | null) => void
  onMoveTemplateFolderToFolder: (folderId: string, parentFolderId: string | null) => void
  onDeleteCatalogShop: (shopId: string) => void
  onCreateCatalogShop: () => void
  onMoveCatalogShop: (shopId: string, direction: CatalogRepositoryMoveDirection) => void
  onSortCatalogShops: (sortKey: CatalogRepositorySortKey) => void
  onUpdateCatalogShop: (shopId: string, patch: CatalogShopPatch) => void
  onUpdateCatalogGroup: (shopId: string, groupId: string, patch: CatalogGroupPatch) => void
  onUpdateCatalogItem: (shopId: string, groupId: string, itemId: string, patch: CatalogItemPatch) => void
  onCreateCatalogGroup: (shopId: string) => void
  onDeleteCatalogGroup: (shopId: string, groupId: string) => void
  onDuplicateCatalogGroup: (shopId: string, groupId: string) => void
  onMoveCatalogGroup: (shopId: string, groupId: string, direction: CatalogRepositoryMoveDirection) => void
  onCreateCatalogItem: (shopId: string, groupId: string) => void
  onDuplicateCatalogItem: (shopId: string, groupId: string, itemId: string) => void
  onDeleteCatalogItem: (shopId: string, groupId: string, itemId: string) => void
  onMoveCatalogItemToGroup: (shopId: string, sourceGroupId: string, itemId: string, targetGroupId: string) => void
}

type CatalogPreviewEntry = {
  key: string
  groupIndex: number
  itemIndex: number
  groupName: string
  item: CatalogRepositoryItem
}

function joinCatalogItemDetails(item: CatalogRepositoryItem): string {
  const details: string[] = []
  if (item.category) {
    details.push(item.category)
  }
  const priceWithUnit = [item.unitPrice, item.unitStr].filter((value) => value.trim().length > 0).join(' ')
  if (priceWithUnit) {
    details.push(priceWithUnit)
  }
  if (item.hasImage) {
    details.push(item.imageDpi ? `image @ ${item.imageDpi} dpi` : 'image included')
  }
  return details.join(' · ')
}

function buildTemplateFolderPath(folders: TemplateRepositoryFolder[], folderId: string): string {
  const byId = new Map(folders.map((folder) => [folder.id, folder]))
  const parts: string[] = []
  const seen = new Set<string>()
  let cursor: TemplateRepositoryFolder | undefined = byId.get(folderId)
  while (cursor && !seen.has(cursor.id)) {
    seen.add(cursor.id)
    parts.unshift(cursor.name)
    cursor = cursor.parentFolderId ? byId.get(cursor.parentFolderId) : undefined
  }
  return parts.join(' / ') || 'Folder'
}

export function TemplateRepositoryModal({
  open,
  onClose,
  templateRepository,
  templateRepositoryFolders,
  catalogRepository,
  selectedTemplateEntryId,
  selectedTemplateEntry,
  selectedTemplateFolderId,
  selectedCatalogShopId,
  selectedPresetId,
  onSelectTemplateEntry,
  onSelectTemplateFolder,
  onSelectCatalogShop,
  onSelectPreset,
  onSaveTemplate,
  onExportRepository,
  onImportRepository,
  onImportCatalog,
  onExportCatalog,
  onLoadPreset,
  onLoadAsDocument,
  onInsertIntoDocument,
  onSeparateIntoShapes,
  onStampAlongSelectedShape,
  onFlipTemplate,
  onDeleteTemplate,
  onMoveTemplate,
  onSortTemplates,
  onCreateTemplateFolder,
  onRenameTemplateFolder,
  onDeleteTemplateFolder,
  onMoveTemplateToFolder,
  onMoveTemplateFolderToFolder,
  onDeleteCatalogShop,
  onCreateCatalogShop,
  onMoveCatalogShop,
  onSortCatalogShops,
  onUpdateCatalogShop,
  onUpdateCatalogGroup,
  onUpdateCatalogItem,
  onCreateCatalogGroup,
  onDeleteCatalogGroup,
  onDuplicateCatalogGroup,
  onMoveCatalogGroup,
  onCreateCatalogItem,
  onDuplicateCatalogItem,
  onDeleteCatalogItem,
  onMoveCatalogItemToGroup,
}: TemplateRepositoryModalProps) {
  const [activeTab, setActiveTab] = useState<TemplateRepositoryTab>('templates')
  const [selectedCatalogItemKey, setSelectedCatalogItemKey] = useState<string | null>(null)
  const [catalogPreviewImageUrlsByKey, setCatalogPreviewImageUrlsByKey] = useState<Record<string, string>>({})
  const [catalogPreviewImageErrorsByKey, setCatalogPreviewImageErrorsByKey] = useState<Record<string, string>>({})
  const [catalogPreviewImageSizesByKey, setCatalogPreviewImageSizesByKey] = useState<
    Record<string, { width: number; height: number }>
  >({})
  const [catalogItemSort, setCatalogItemSort] = useState<CatalogItemSort>('group')
  const [catalogSearch, setCatalogSearch] = useState('')
  const [catalogThumbnailGrid, setCatalogThumbnailGrid] = useState(false)
  const catalogPreviewImageObjectUrlsRef = useRef<Set<string>>(new Set())
  const catalogPreviewImagePendingRef = useRef<Set<string>>(new Set())
  const selectedCatalogShop = catalogRepository.find((shop) => shop.id === selectedCatalogShopId) ?? null
  const selectedTemplateFolder =
    selectedTemplateFolderId === null
      ? null
      : templateRepositoryFolders.find((folder) => folder.id === selectedTemplateFolderId) ?? null
  const filteredTemplateRepository = templateRepository.filter(
    (entry) => (entry.parentFolderId ?? null) === selectedTemplateFolderId,
  )
  const templateFolderDepths = (() => {
    const depths = new Map<string, number>()
    const resolveDepth = (folder: TemplateRepositoryFolder): number => {
      if (depths.has(folder.id)) {
        return depths.get(folder.id) ?? 0
      }
      const parent = folder.parentFolderId ? templateRepositoryFolders.find((entry) => entry.id === folder.parentFolderId) : null
      const depth = parent ? resolveDepth(parent) + 1 : 0
      depths.set(folder.id, depth)
      return depth
    }
    templateRepositoryFolders.forEach(resolveDepth)
    return depths
  })()
  const sortedTemplateFolders = templateRepositoryFolders
    .slice()
    .sort((left, right) => {
      const leftPath = buildTemplateFolderPath(templateRepositoryFolders, left.id)
      const rightPath = buildTemplateFolderPath(templateRepositoryFolders, right.id)
      return leftPath.localeCompare(rightPath)
    })
  const selectedCatalogShopGroupCount =
    selectedCatalogShop === null
      ? 0
      : typeof selectedCatalogShop.groupCount === 'number'
        ? selectedCatalogShop.groupCount
        : selectedCatalogShop.groups.length
  const selectedCatalogShopItemCount = selectedCatalogShop === null ? 0 : getCatalogItemCount(selectedCatalogShop)
  const catalogPreviewItems: CatalogPreviewEntry[] = (() => {
    if (!selectedCatalogShop) {
      return []
    }
    const entries = selectedCatalogShop.groups.flatMap((group, groupIndex) =>
      group.items.map((item, itemIndex) => ({
        key: `${group.id}:${item.id}:${itemIndex}`,
        groupIndex,
        itemIndex,
        groupName: group.name,
        item,
      })),
    )
    const search = catalogSearch.trim().toLowerCase()
    const filtered = search
      ? entries.filter((entry) =>
          [entry.item.name, entry.item.category, entry.item.memo, entry.groupName].some((value) =>
            value.toLowerCase().includes(search),
          ),
        )
      : entries
    return filtered.sort((left, right) => {
      if (catalogItemSort === 'name') {
        return left.item.name.localeCompare(right.item.name)
      }
      if (catalogItemSort === 'category') {
        return (
          (left.item.category || '').localeCompare(right.item.category || '') ||
          left.item.name.localeCompare(right.item.name)
        )
      }
      if (catalogItemSort === 'image') {
        return Number(right.item.hasImage) - Number(left.item.hasImage) || left.item.name.localeCompare(right.item.name)
      }
      return left.groupIndex - right.groupIndex || left.itemIndex - right.itemIndex
    })
  })()
  const catalogCategories = Array.from(
    new Set(selectedCatalogShop?.groups.flatMap((group) => group.items.map((item) => item.category).filter(Boolean)) ?? []),
  ).sort((left, right) => left.localeCompare(right))
  const resolvedSelectedCatalogItemKey =
    selectedCatalogItemKey && catalogPreviewItems.some((entry) => entry.key === selectedCatalogItemKey)
      ? selectedCatalogItemKey
      : catalogPreviewItems[0]?.key ?? null
  const selectedCatalogPreviewItem =
    resolvedSelectedCatalogItemKey === null
      ? null
      : catalogPreviewItems.find((entry) => entry.key === resolvedSelectedCatalogItemKey) ?? null
  const selectedCatalogPreviewImagePayload = selectedCatalogPreviewItem?.item.zipBmpBase64 ?? null
  const selectedCatalogPreviewGroup = selectedCatalogPreviewItem
    ? selectedCatalogShop?.groups[selectedCatalogPreviewItem.groupIndex] ?? null
    : null
  const selectedCatalogIsEditable = Boolean(selectedCatalogShop && !selectedCatalogShop.isBundled)

  useEffect(() => {
    const createdObjectUrls = catalogPreviewImageObjectUrlsRef.current
    const pending = catalogPreviewImagePendingRef.current
    return () => {
      pending.clear()
      createdObjectUrls.forEach((objectUrl) => URL.revokeObjectURL(objectUrl))
      createdObjectUrls.clear()
    }
  }, [])

  useEffect(() => {
    if (!selectedCatalogPreviewItem || !selectedCatalogPreviewImagePayload) {
      return
    }

    if (catalogPreviewImageUrlsByKey[selectedCatalogPreviewItem.key] || catalogPreviewImagePendingRef.current.has(selectedCatalogPreviewItem.key)) {
      return
    }

    catalogPreviewImagePendingRef.current.add(selectedCatalogPreviewItem.key)

    void decodeCatalogZipBmpToObjectUrl(selectedCatalogPreviewImagePayload)
      .then((objectUrl) => {
        if (!catalogPreviewImagePendingRef.current.has(selectedCatalogPreviewItem.key)) {
          URL.revokeObjectURL(objectUrl)
          return
        }
        catalogPreviewImagePendingRef.current.delete(selectedCatalogPreviewItem.key)
        catalogPreviewImageObjectUrlsRef.current.add(objectUrl)
        setCatalogPreviewImageUrlsByKey((previous) => ({
          ...previous,
          [selectedCatalogPreviewItem.key]: objectUrl,
        }))
        setCatalogPreviewImageErrorsByKey((previous) => {
          if (!(selectedCatalogPreviewItem.key in previous)) {
            return previous
          }
          const next = { ...previous }
          delete next[selectedCatalogPreviewItem.key]
          return next
        })
      })
      .catch((error) => {
        if (!catalogPreviewImagePendingRef.current.has(selectedCatalogPreviewItem.key)) {
          return
        }
        catalogPreviewImagePendingRef.current.delete(selectedCatalogPreviewItem.key)
        setCatalogPreviewImageErrorsByKey((previous) => ({
          ...previous,
          [selectedCatalogPreviewItem.key]: error instanceof Error ? error.message : 'Failed to decode thumbnail image',
        }))
      })
  }, [catalogPreviewImageUrlsByKey, selectedCatalogPreviewImagePayload, selectedCatalogPreviewItem])

  const selectedCatalogPreviewImageUrl =
    selectedCatalogPreviewItem === null
      ? null
      : selectedCatalogPreviewItem.item.imageDataUrl ?? catalogPreviewImageUrlsByKey[selectedCatalogPreviewItem.key] ?? null
  const isCatalogPreviewImageLoading =
    selectedCatalogPreviewItem !== null &&
    Boolean(selectedCatalogPreviewItem.item.zipBmpBase64) &&
    !selectedCatalogPreviewImageUrl &&
    !catalogPreviewImageErrorsByKey[selectedCatalogPreviewItem.key]
  const catalogPreviewImageError =
    selectedCatalogPreviewItem === null ? null : catalogPreviewImageErrorsByKey[selectedCatalogPreviewItem.key] ?? null

  if (!open) {
    return null
  }

  const templateId = selectedTemplateEntry?.id
  const catalogId = selectedCatalogShop?.id
  const groupId = selectedCatalogPreviewGroup?.id
  // Runs something on the selected catalog's group, and on its item.
  const onGroup = (action: (shopId: string, groupId: string) => void) => () => {
    if (catalogId && groupId) action(catalogId, groupId)
  }
  const onItem = (action: (shopId: string, groupId: string, itemId: string) => void) => () => {
    if (catalogId && groupId && selectedCatalogPreviewItem) action(catalogId, groupId, selectedCatalogPreviewItem.item.id)
  }
  const groupLocked = !selectedCatalogIsEditable || !selectedCatalogPreviewGroup

  const tab = (value: TemplateRepositoryTab, label: string) => (
    <button type="button" className={activeTab === value ? 'active' : ''} role="tab" aria-selected={activeTab === value} onClick={() => setActiveTab(value)}>{label}</button>
  )

  return (
    <ModalWindow
      title="Template repository" size="xl" className="repository-window" onClose={onClose}
      subtitle="Save reusable patterns, import/export catalogs, or insert template pieces into the current document."
      footerStart={activeTab === 'templates'
        ? <button type="button" className="button-danger" onClick={() => templateId && onDeleteTemplate(templateId)} disabled={!templateId}>Delete template</button>
        : activeTab === 'catalog'
          ? <button type="button" className="button-danger" onClick={() => catalogId && onDeleteCatalogShop(catalogId)} disabled={!selectedCatalogShop || selectedCatalogShop.isBundled}>Delete catalog</button>
          : undefined}
      footer={activeTab === 'templates' ? <>
        <button type="button" onClick={onClose}>Cancel</button>
        <button type="button" onClick={onInsertIntoDocument} disabled={!selectedTemplateEntry}>Insert into current</button>
        <button type="button" className="button-primary" onClick={onLoadAsDocument} disabled={!selectedTemplateEntry}>Load as document</button>
      </> : activeTab === 'presets'
        ? <button type="button" className="button-primary" onClick={onLoadPreset}>Load preset</button>
        : undefined}
    >
      <div className="segmented" role="tablist" aria-label="Template repository tabs">
        {tab('templates', 'Templates')}
        {tab('catalog', 'Catalog')}
        {tab('presets', 'Presets')}
      </div>

      {activeTab === 'templates' ? (
        <>
          <div className="button-row">
            <button type="button" onClick={onSaveTemplate}>Save current as template</button>
            <button type="button" onClick={onImportRepository}>Import repository</button>
            <button type="button" onClick={onExportRepository} disabled={templateRepository.length === 0}>Export repository</button>
          </div>
          <div className="repository-templates">
            <div className="window-section">
              <h3>Folders</h3>
              <div className="window-list" role="group" aria-label="Template folders">
                <button type="button" className="repository-folder" aria-pressed={selectedTemplateFolderId === null} onClick={() => onSelectTemplateFolder(null)}>
                  <span className="window-list-name">Repository root</span>
                  <small>{templateRepository.filter((entry) => (entry.parentFolderId ?? null) === null).length}</small>
                </button>
                {sortedTemplateFolders.map((folder) => (
                  <button
                    key={folder.id}
                    type="button"
                    className="repository-folder"
                    aria-pressed={selectedTemplateFolderId === folder.id}
                    style={{ '--depth': templateFolderDepths.get(folder.id) ?? 0 } as CSSProperties}
                    onClick={() => onSelectTemplateFolder(folder.id)}
                  >
                    <span className="window-list-name">{folder.name}</span>
                    <small>{templateRepository.filter((entry) => (entry.parentFolderId ?? null) === folder.id).length}</small>
                  </button>
                ))}
              </div>
              <label className="field-stack">
                <span>Folder parent</span>
                <select
                  value={selectedTemplateFolder?.parentFolderId ?? ''}
                  disabled={!selectedTemplateFolder}
                  onChange={(event) => selectedTemplateFolder && onMoveTemplateFolderToFolder(selectedTemplateFolder.id, event.target.value || null)}
                >
                  <option value="">Repository root</option>
                  {sortedTemplateFolders
                    .filter((folder) => folder.id !== selectedTemplateFolder?.id)
                    .map((folder) => (
                      <option key={folder.id} value={folder.id}>
                        {buildTemplateFolderPath(templateRepositoryFolders, folder.id)}
                      </option>
                    ))}
                </select>
              </label>
              <div className="button-row">
                <button type="button" onClick={onCreateTemplateFolder}>New folder</button>
                <button type="button" onClick={() => selectedTemplateFolderId && onRenameTemplateFolder(selectedTemplateFolderId)} disabled={!selectedTemplateFolderId}>Rename folder</button>
                <button type="button" className="button-danger" onClick={() => selectedTemplateFolderId && onDeleteTemplateFolder(selectedTemplateFolderId)} disabled={!selectedTemplateFolderId}>Delete folder</button>
              </div>
            </div>

            <div className="window-column">
              <div className="window-section">
                <h3>Templates</h3>
                {templateRepository.length === 0 ? (
                  <p className="hint">No templates saved yet.</p>
                ) : filteredTemplateRepository.length === 0 ? (
                  <p className="hint">
                    No templates in {selectedTemplateFolder ? `"${selectedTemplateFolder.name}"` : 'the repository root'}.
                  </p>
                ) : (
                  <div className="window-list">
                    {filteredTemplateRepository.map((entry) => (
                      <label key={entry.id}>
                        <input type="radio" name="template-entry" checked={selectedTemplateEntryId === entry.id} onChange={() => onSelectTemplateEntry(entry.id)} />
                        <span className="window-list-name">{entry.name}</span>
                        <small>{entry.doc.objects.length} shapes, {entry.doc.layers.length} layers</small>
                      </label>
                    ))}
                  </div>
                )}
                <div className="button-row">
                  <button type="button" onClick={() => templateId && onMoveTemplate(templateId, 'up')} disabled={!templateId}>Move up</button>
                  <button type="button" onClick={() => templateId && onMoveTemplate(templateId, 'down')} disabled={!templateId}>Move down</button>
                  <button type="button" onClick={() => onSortTemplates('name')} disabled={templateRepository.length < 2}>Sort A–Z</button>
                  <button type="button" onClick={() => onSortTemplates('updated')} disabled={templateRepository.length < 2}>Sort newest</button>
                </div>
              </div>
              <div className="window-section">
                <h3>Selected template</h3>
                <label className="field-row">
                  <span>Move to folder</span>
                  <select
                    value={selectedTemplateEntry?.parentFolderId ?? ''}
                    disabled={!templateId}
                    onChange={(event) => templateId && onMoveTemplateToFolder(templateId, event.target.value || null)}
                  >
                    <option value="">Repository root</option>
                    {sortedTemplateFolders.map((folder) => (
                      <option key={folder.id} value={folder.id}>
                        {buildTemplateFolderPath(templateRepositoryFolders, folder.id)}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="button-row">
                  <button type="button" onClick={() => templateId && onFlipTemplate?.(templateId, 'horizontal')} disabled={!templateId || !onFlipTemplate} title="Mirror this template's shapes left↔right">Flip horizontal</button>
                  <button type="button" onClick={() => templateId && onFlipTemplate?.(templateId, 'vertical')} disabled={!templateId || !onFlipTemplate} title="Mirror this template's shapes top↔bottom">Flip vertical</button>
                  {onStampAlongSelectedShape ? (
                    <button
                      type="button"
                      onClick={onStampAlongSelectedShape}
                      disabled={!templateId}
                      title="Stamp this template along the currently selected host shape, rotating each copy to the local tangent"
                    >
                      Stamp along selected shape…
                    </button>
                  ) : null}
                  <button type="button" onClick={onSeparateIntoShapes} title="Explode an inserted template into individual shapes">Separate template into shapes</button>
                </div>
              </div>
            </div>
          </div>
        </>
      ) : activeTab === 'catalog' ? (
        <>
          <div className="button-row">
            <button type="button" onClick={onImportCatalog}>Import catalog</button>
            <button type="button" onClick={onCreateCatalogShop}>New catalog</button>
            <button type="button" onClick={() => catalogId && onExportCatalog(catalogId)} disabled={!selectedCatalogShop || selectedCatalogShop.groups.length === 0}>Export catalog</button>
            <button type="button" onClick={() => onSortCatalogShops('name')} disabled={catalogRepository.length < 2}>Sort A–Z</button>
            <button type="button" onClick={() => onSortCatalogShops('imported')} disabled={catalogRepository.length < 2}>Sort newest</button>
            <button type="button" onClick={() => catalogId && onMoveCatalogShop(catalogId, 'up')} disabled={!selectedCatalogShop || selectedCatalogShop.isBundled}>Move up</button>
            <button type="button" onClick={() => catalogId && onMoveCatalogShop(catalogId, 'down')} disabled={!selectedCatalogShop || selectedCatalogShop.isBundled}>Move down</button>
          </div>
          <div className="repository-catalog">
            <div className="window-section repository-picker">
              <h3>Shops</h3>
              {catalogRepository.length === 0 ? (
                <p className="hint">No catalogs available yet.</p>
              ) : (
                <div className="window-list">
                  {catalogRepository.map((shop) => (
                    <label key={shop.id}>
                      <input type="radio" name="catalog-shop" checked={selectedCatalogShopId === shop.id} onChange={() => onSelectCatalogShop(shop.id)} />
                      <span className="window-list-name">
                        {shop.name}<br />
                        <small>{typeof shop.groupCount === 'number' ? shop.groupCount : shop.groups.length} groups, {getCatalogItemCount(shop)} items</small>
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>
            {!selectedCatalogShop ? (
              <p className="hint">Select a shop to browse its items.</p>
            ) : catalogPreviewItems.length === 0 && !catalogSearch.trim() ? (
              <p className="hint">
                This catalog only includes summary metadata. Import the source `.ctlg` file to preview individual items.
              </p>
            ) : (
              <>
                <div className="window-section repository-picker">
                  <h3>Items</h3>
                  <label className="field-stack">
                    <span>Search</span>
                    <input type="search" value={catalogSearch} onChange={(event) => setCatalogSearch(event.target.value)} placeholder="Name, group, category" />
                  </label>
                  <label className="field-stack">
                    <span>Item sort</span>
                    <select value={catalogItemSort} onChange={(event) => setCatalogItemSort(event.target.value as CatalogItemSort)}>
                      <option value="group">Group order</option>
                      <option value="name">Name</option>
                      <option value="category">Category</option>
                      <option value="image">Images first</option>
                    </select>
                  </label>
                  <label className="check-row">
                    <input type="checkbox" checked={catalogThumbnailGrid} onChange={(event) => setCatalogThumbnailGrid(event.target.checked)} />
                    <span>Thumbnail grid</span>
                  </label>
                  {catalogPreviewItems.length === 0 ? <p className="hint">No items match the search.</p> : (
                    <div className={`window-list${catalogThumbnailGrid ? ' repository-thumbs' : ''}`} role="listbox" aria-label="Catalog items">
                      {catalogPreviewItems.map((entry) => {
                        const itemDetails = joinCatalogItemDetails(entry.item)
                        return (
                          <button key={entry.key} type="button" role="option" onClick={() => setSelectedCatalogItemKey(entry.key)} aria-selected={resolvedSelectedCatalogItemKey === entry.key}>
                            {catalogThumbnailGrid ? <span className="repository-thumb">{entry.item.hasImage ? 'Image' : 'No image'}</span> : null}
                            <span className="window-list-name">
                              {entry.item.name}<br />
                              <small>{entry.groupName}{itemDetails ? ` • ${itemDetails}` : ''}</small>
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
                <div className="window-column">
                  <div className="window-section">
                    <h3>{selectedCatalogShop.name}</h3>
                    <p className="hint">{selectedCatalogShopGroupCount} groups, {selectedCatalogShopItemCount} items</p>
                    <div className="button-row">
                      <button type="button" onClick={() => catalogId && onCreateCatalogGroup(catalogId)} disabled={!selectedCatalogIsEditable}>New group</button>
                      <button type="button" onClick={onGroup(onDuplicateCatalogGroup)} disabled={groupLocked}>Duplicate group</button>
                      <button type="button" onClick={onGroup((shop, group) => onMoveCatalogGroup(shop, group, 'up'))} disabled={groupLocked || !selectedCatalogPreviewItem || selectedCatalogPreviewItem.groupIndex <= 0}>Group up</button>
                      <button type="button" onClick={onGroup((shop, group) => onMoveCatalogGroup(shop, group, 'down'))} disabled={groupLocked || !selectedCatalogPreviewItem || selectedCatalogPreviewItem.groupIndex >= selectedCatalogShop.groups.length - 1}>Group down</button>
                      <button type="button" className="button-danger" onClick={onGroup(onDeleteCatalogGroup)} disabled={groupLocked || selectedCatalogShop.groups.length <= 1}>Delete group</button>
                    </div>
                    <div className="button-row">
                      <button type="button" onClick={onGroup(onCreateCatalogItem)} disabled={groupLocked}>New item</button>
                      <button type="button" onClick={onItem(onDuplicateCatalogItem)} disabled={groupLocked || !selectedCatalogPreviewItem}>Duplicate item</button>
                      <button type="button" className="button-danger" onClick={onItem(onDeleteCatalogItem)} disabled={groupLocked || !selectedCatalogPreviewItem}>Delete item</button>
                    </div>
                    <label className="field-row">
                      <span>Move item to</span>
                      <select
                        value={groupId ?? ''}
                        disabled={groupLocked || !selectedCatalogPreviewItem}
                        onChange={(event) => onItem((shop, group, item) => onMoveCatalogItemToGroup(shop, group, item, event.target.value))()}
                      >
                        {selectedCatalogShop.groups.map((group) => (
                          <option key={group.id} value={group.id}>{group.name}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  {selectedCatalogPreviewItem ? (
                    <>
                      <CatalogEditorPanel
                        shop={selectedCatalogShop}
                        groupIndex={selectedCatalogPreviewItem.groupIndex}
                        item={selectedCatalogPreviewItem.item}
                        itemKey={selectedCatalogPreviewItem.key}
                        groupName={selectedCatalogPreviewItem.groupName}
                        imageUrl={selectedCatalogPreviewImageUrl}
                        imageLoading={isCatalogPreviewImageLoading}
                        imageError={catalogPreviewImageError}
                        canEdit={!selectedCatalogShop.isBundled}
                        onImageSize={(key, size) =>
                          setCatalogPreviewImageSizesByKey((previous) => ({
                            ...previous,
                            [key]: size,
                          }))
                        }
                        onUpdateShop={onUpdateCatalogShop}
                        onUpdateGroup={onUpdateCatalogGroup}
                        onUpdateItem={onUpdateCatalogItem}
                        categories={catalogCategories}
                      />
                      <div className="window-section">
                        <h3>Details</h3>
                        <dl className="fact-list">
                          <dt>Category</dt>
                          <dd>{selectedCatalogPreviewItem.item.category || 'Uncategorized'}</dd>
                          <dt>Price / Unit</dt>
                          <dd>
                            {[selectedCatalogPreviewItem.item.unitPrice, selectedCatalogPreviewItem.item.unitStr]
                              .filter((value) => value.trim().length > 0)
                              .join(' ') || 'Not specified'}
                          </dd>
                          <dt>Image</dt>
                          <dd>
                            {selectedCatalogPreviewItem.item.hasImage
                              ? selectedCatalogPreviewItem.item.imageDpi
                                ? `Included (${selectedCatalogPreviewItem.item.imageDpi} dpi)`
                                : 'Included'
                              : 'No image'}
                          </dd>
                          <dt>Preview</dt>
                          <dd>
                            {catalogPreviewImageSizesByKey[selectedCatalogPreviewItem.key]
                              ? `${catalogPreviewImageSizesByKey[selectedCatalogPreviewItem.key].width} x ${
                                  catalogPreviewImageSizesByKey[selectedCatalogPreviewItem.key].height
                                } px`
                              : selectedCatalogPreviewItem.item.hasImage
                                ? 'Pending'
                                : 'N/A'}
                          </dd>
                          <dt>Source</dt>
                          <dd>{selectedCatalogShop.sourceFileName || 'Unknown'}</dd>
                          <dt>GUID</dt>
                          <dd>{selectedCatalogPreviewItem.item.guid || 'N/A'}</dd>
                        </dl>
                        {selectedCatalogPreviewItem.item.memo ? <p>{selectedCatalogPreviewItem.item.memo}</p> : null}
                        {selectedCatalogPreviewItem.item.url ? (
                          <a href={selectedCatalogPreviewItem.item.url} target="_blank" rel="noreferrer">Open product URL</a>
                        ) : null}
                      </div>
                    </>
                  ) : (
                    <p className="hint">No items to preview in this catalog.</p>
                  )}
                </div>
              </>
            )}
          </div>
        </>
      ) : (
        <div className="window-section">
          <h3>Workspace presets</h3>
          <p className="hint">Load a starter layout into the current document.</p>
          <label className="field-row">
            <span>Preset</span>
            <select aria-label="Workspace preset" value={selectedPresetId} onChange={(event) => onSelectPreset(event.target.value)}>
              {PRESET_META.map((preset) => (
                <option key={preset.id} value={preset.id}>{preset.label}</option>
              ))}
            </select>
          </label>
        </div>
      )}
    </ModalWindow>
  )
}
