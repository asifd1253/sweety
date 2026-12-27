import Logo from '../brand/Logo.jsx'
import artwork from '../../assets/glucose-meter.svg'

export default function AuthLayout({ children }) {
  return (
    <main className="grid min-h-dvh bg-surface min-[900px]:grid-cols-2">
      <aside className="hidden flex-col bg-[#e5f8f3] px-[4vw] py-10 min-[900px]:flex">
        <Logo className="self-start text-[1.75rem]" />
        <div className="my-auto flex flex-col items-center py-8 text-center">
          <img src={artwork} alt="" className="w-full max-w-[min(34rem,67vh)]" />
          <p className="mt-7 text-[clamp(1.75rem,2.55vw,2.5rem)] leading-tight font-bold tracking-[-0.04em]">
            Your glucose, <span className="text-primary">at a glance.</span>
          </p>
          <p className="mt-4 max-w-[24rem] text-[1.0625rem] leading-relaxed text-pretty text-secondary">
            Record daily readings and understand your glucose patterns over time.
          </p>
        </div>
      </aside>
      <div className="flex flex-col justify-center px-5 py-7 sm:px-10 sm:py-12">
        <div className="mx-auto w-full max-w-[26rem]">
          <div className="mb-9 min-[900px]:hidden"><Logo className="text-[1.625rem]" /></div>
          {children}
        </div>
      </div>
    </main>
  )
}
