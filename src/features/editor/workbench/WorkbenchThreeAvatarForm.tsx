import { useState, type Dispatch, type SetStateAction } from 'react'
import type {
  AvatarSpec,
  ThreePreviewSettings,
} from '../cad/cad-types'
import { useTranslate } from '../hooks/useTranslate'

function defaultAvatarForm() {
  return {
    id: '',
    name: 'Avatar',
    sourceUrl: '',
    scaleMm: 1700,
  } satisfies AvatarSpec
}

function getAvatarFormValue(activeAvatarId: string, avatars: AvatarSpec[]) {
  const activeAvatar = avatars.find((entry) => entry.id === activeAvatarId)
  return activeAvatar ? { ...activeAvatar } : defaultAvatarForm()
}

type AvatarFormFieldsProps = {
  activeAvatarId: string
  avatars: AvatarSpec[]
  onSetAvatars: Dispatch<SetStateAction<AvatarSpec[]>>
  onSetThreePreviewSettings: Dispatch<SetStateAction<ThreePreviewSettings>>
}

export function AvatarFormFields({
  activeAvatarId,
  avatars,
  onSetAvatars,
  onSetThreePreviewSettings,
}: AvatarFormFieldsProps) {
  const t = useTranslate()
  const [avatarForm, setAvatarForm] = useState<AvatarSpec>(() => getAvatarFormValue(activeAvatarId, avatars))

  const handleSaveAvatar = () => {
    const trimmedId = avatarForm.id.trim()
    const trimmedName = avatarForm.name.trim()
    if (!trimmedId || !trimmedName) {
      return
    }

    const nextAvatar: AvatarSpec = {
      id: trimmedId,
      name: trimmedName,
      sourceUrl: avatarForm.sourceUrl.trim(),
      scaleMm: Math.max(200, avatarForm.scaleMm),
    }

    onSetAvatars((previous) => {
      const existingIndex = previous.findIndex((entry) => entry.id === nextAvatar.id)
      if (existingIndex === -1) {
        return [...previous, nextAvatar]
      }
      return previous.map((entry, index) => (index === existingIndex ? nextAvatar : entry))
    })
    onSetThreePreviewSettings((previous) => ({
      ...previous,
      avatarId: nextAvatar.id,
    }))
  }

  const handleDeleteAvatar = () => {
    if (!activeAvatarId) {
      return
    }

    onSetAvatars((previous) => previous.filter((entry) => entry.id !== activeAvatarId))
    onSetThreePreviewSettings((previous) => ({
      ...previous,
      avatarId: previous.avatarId === activeAvatarId ? undefined : previous.avatarId,
    }))
  }

  return (
    <>
      <label className="field-row">
        <span>{t('Avatar ID')}</span>
        <input
          value={avatarForm.id}
          placeholder={t('mannequin-a')}
          onChange={(event) => setAvatarForm((previous) => ({ ...previous, id: event.target.value }))}
        />
      </label>
      <label className="field-row">
        <span>{t('Name')}</span>
        <input
          value={avatarForm.name}
          placeholder={t('Workshop mannequin')}
          onChange={(event) => setAvatarForm((previous) => ({ ...previous, name: event.target.value }))}
        />
      </label>
      <label className="field-row">
        <span>{t('glTF/glb URL')}</span>
        <input
          value={avatarForm.sourceUrl}
          placeholder="https://.../avatar.glb"
          onChange={(event) => setAvatarForm((previous) => ({ ...previous, sourceUrl: event.target.value }))}
        />
      </label>
      <label className="field-row">
        <span>{t('Height (mm)')}</span>
        <input
          type="number"
          min={200}
          step={10}
          value={avatarForm.scaleMm}
          onChange={(event) =>
            setAvatarForm((previous) => ({
              ...previous,
              scaleMm: Number(event.target.value),
            }))
          }
        />
      </label>
      <div className="button-row">
        <button onClick={handleSaveAvatar}>{t('Save avatar')}</button>
        <button onClick={handleDeleteAvatar} disabled={!activeAvatarId}>
          {t('Delete avatar')}
        </button>
      </div>
      <p className="hint">{t('Avatar mode loads the selected glTF/GLB asset when a URL is configured. Otherwise the built-in mannequin is used.')}</p>
    </>
  )
}
