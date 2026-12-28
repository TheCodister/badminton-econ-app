import {
  useContext,
  useEffect,
  useState,
  createContext,
  type ReactNode,
} from 'react'

type Toast = { id: number; title: string; type?: 'error' | 'success' }
const ToastContext = createContext<
  (title: string, type?: Toast['type']) => void
>(() => undefined)
let sequence = 0

function Notice({
  toast,
  dismiss,
}: {
  toast: Toast
  dismiss: (id: number) => void
}) {
  useEffect(() => {
    const timer = window.setTimeout(() => dismiss(toast.id), 4000)
    return () => window.clearTimeout(timer)
  }, [toast.id, dismiss])
  return (
    <div className="toast" data-type={toast.type}>
      {toast.title}
    </div>
  )
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const [dismiss] = useState(
    () => (id: number) =>
      setToasts((items) => items.filter((item) => item.id !== id)),
  )
  return (
    <ToastContext.Provider
      value={(title, type) => {
        const toast = { id: ++sequence, title, type }
        setToasts((items) => [...items.slice(-2), toast])
      }}
    >
      {children}
      <div className="toast-list" role="status">
        {toasts.map((toast) => (
          <Notice key={toast.id} toast={toast} dismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
