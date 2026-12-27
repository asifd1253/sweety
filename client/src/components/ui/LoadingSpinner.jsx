import { LoaderCircle } from 'lucide-react'

export default function LoadingSpinner({ small = false }) {
  return <LoaderCircle size={small ? 18 : 28} className="motion-safe:animate-spin" aria-hidden="true" />
}
