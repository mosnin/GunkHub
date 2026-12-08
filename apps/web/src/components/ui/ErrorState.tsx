import { Warning } from '@/components/jiggicons'

interface ErrorStateProps {
  title: string
  message?: string
  retry?: () => void
}

export function ErrorState({ title, message, retry }: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      <div className="w-10 h-10 rounded-full bg-destructive-900 border border-destructive-700 flex items-center justify-center mb-4">
        <Warning size={16} animate="none" className="text-destructive-400" />
      </div>
      <h3 className="text-sm font-semibold text-neutral-300">{title}</h3>
      {message && (
        <p className="mt-1.5 text-sm text-neutral-500 max-w-sm leading-relaxed">{message}</p>
      )}
      {retry && (
        <button
          onClick={retry}
          className="mt-5 inline-flex items-center px-3.5 py-2 text-sm font-medium rounded-md bg-neutral-800 hover:bg-neutral-700 text-neutral-100 border border-neutral-700 transition-colors duration-100"
        >
          Try again
        </button>
      )}
    </div>
  )
}
