import { useAuth } from '../hooks/useAuth.js'
import Card from '../components/ui/Card.jsx'

export default function DashboardPage() {
  const { user } = useAuth()
  return (
    <Card>
      <h1 className="text-page wrap-anywhere">Welcome, {user.name}!</h1>
      <p className="mt-3 text-secondary">You’re signed in to your Sweety blood glucose tracker.</p>
    </Card>
  )
}
