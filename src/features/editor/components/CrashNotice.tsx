import { useTranslate } from '../hooks/useTranslate'

/** What stands where a part of the window has failed. */
export function CrashNotice({ message }: { message: string }) {
  const t = useTranslate()
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem',
        gap: '1rem',
        minHeight: '120px',
        color: '#b91c1c',
        backgroundColor: '#fef2f2',
        border: '1px solid #fecaca',
        borderRadius: '8px',
        margin: '0.5rem',
      }}
    >
      <p style={{ margin: 0, fontWeight: 600 }}>{t('Something went wrong')}</p>
      <p style={{ margin: 0, fontSize: '0.85rem', color: '#991b1b', maxWidth: '400px', textAlign: 'center' }}>
        {message}
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        style={{
          padding: '0.4rem 1rem',
          border: '1px solid #b91c1c',
          borderRadius: '4px',
          background: '#fff',
          color: '#b91c1c',
          cursor: 'pointer',
          fontWeight: 500,
        }}
      >
        {t('Reload')}
      </button>
    </div>
  )
}
