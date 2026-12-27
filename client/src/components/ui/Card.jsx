export default function Card({ children }) {
  return (
    <section className="rounded-card border bg-surface p-6 shadow-xs sm:p-8">
      {children}
    </section>
  )
}
