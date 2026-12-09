import React from 'react';
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Droplets,
  HelpCircle,
  Wrench,
} from 'lucide-react';

interface PublicMeta {
  totals: {
    tipsCount: number;
    pledgesCount: number;
    resolvedLeaksCount: number;
    activeCampaignsCount: number;
  };
}

interface HomePageProps {
  meta?: PublicMeta | null;
  onStartLogin: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onStartLogin }) => {
  return (
    <div className="min-h-screen flex flex-col bg-[#020E14] text-white">
      {/* Full-Bleed Split-Water Hero: Surface & Upper Abyss */}
      <section
        id="top"
        className="relative min-h-[88vh] sm:min-h-[700px] flex flex-col justify-between overflow-hidden bg-[#041821] text-white"
      >
        {/* SVG optical ripple filter applied only to the lake surface band */}
        <svg className="pointer-events-none absolute w-0 h-0 overflow-hidden" aria-hidden="true">
          <defs>
            <filter id="home-surface-ripple" x="-5%" y="-5%" width="110%" height="110%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.012 0.055"
                numOctaves="2"
                seed="4"
                result="noise"
              >
                <animate
                  attributeName="baseFrequency"
                  dur="10s"
                  values="0.012 0.055;0.018 0.072;0.012 0.055"
                  repeatCount="indefinite"
                />
              </feTurbulence>
              <feDisplacementMap
                in="SourceGraphic"
                in2="noise"
                scale="10"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
        </svg>

        <img
          src="/assets/aistudio/image_00007890.png"
          alt="Split view of serene mountain lake surface and deep translucent underwater abyss"
          className="absolute inset-0 w-full h-full object-cover object-center scale-[1.01]"
        />

        {/* Rippling optical overlay masked strictly onto the lake surface & waterline */}
        <img
          src="/assets/aistudio/image_00007890.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center scale-[1.02] home-water-surface-filter"
        />

        {/* Top scrim for header legibility + seamless abyssal fade into the first scroll zone */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#03141C]/50 via-[#03141C]/10 to-[#062430]"
        />

        {/* Visible Moving Surface Wave Crests & Specular Ripples (Homepage Hero Water Surface) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[8%] bottom-0 overflow-hidden z-[5]"
        >
          {/* Upper lake surface sunlit shimmer streaks */}
          <div className="absolute top-[6%] left-0 w-[200%] h-16 flex animate-home-surface-glint mix-blend-screen">
            <svg
              viewBox="0 0 1440 80"
              preserveAspectRatio="none"
              className="w-1/2 h-full shrink-0"
            >
              <path
                fill="none"
                stroke="rgba(186,230,253,0.45)"
                strokeWidth="2"
                d="M0,36 Q180,24 360,36 T720,34 T1080,38 T1440,36"
              />
              <path
                fill="none"
                stroke="rgba(142,227,239,0.32)"
                strokeWidth="1.5"
                d="M0,54 Q220,64 440,52 T880,56 T1320,50 L1440,54"
              />
            </svg>
            <svg
              viewBox="0 0 1440 80"
              preserveAspectRatio="none"
              className="w-1/2 h-full shrink-0"
            >
              <path
                fill="none"
                stroke="rgba(186,230,253,0.45)"
                strokeWidth="2"
                d="M0,36 Q180,24 360,36 T720,34 T1080,38 T1440,36"
              />
              <path
                fill="none"
                stroke="rgba(142,227,239,0.32)"
                strokeWidth="1.5"
                d="M0,54 Q220,64 440,52 T880,56 T1320,50 L1440,54"
              />
            </svg>
          </div>

          {/* Primary surface wave swell along the lake surface & split waterline */}
          <div className="absolute top-[18%] left-0 w-[200%] h-24 flex animate-home-water-pan mix-blend-screen opacity-75">
            <svg
              viewBox="0 0 1440 100"
              preserveAspectRatio="none"
              className="w-1/2 h-full shrink-0"
            >
              <path
                fill="rgba(142,227,239,0.22)"
                d="M0,48 C180,26 360,66 540,44 C720,22 900,64 1080,44 C1260,24 1350,54 1440,48 L1440,100 L0,100 Z"
              />
              <path
                fill="none"
                stroke="rgba(224,242,254,0.5)"
                strokeWidth="2"
                d="M0,48 C180,26 360,66 540,44 C720,22 900,64 1080,44 C1260,24 1350,54 1440,48"
              />
            </svg>
            <svg
              viewBox="0 0 1440 100"
              preserveAspectRatio="none"
              className="w-1/2 h-full shrink-0"
            >
              <path
                fill="rgba(142,227,239,0.22)"
                d="M0,48 C180,26 360,66 540,44 C720,22 900,64 1080,44 C1260,24 1350,54 1440,48 L1440,100 L0,100 Z"
              />
              <path
                fill="none"
                stroke="rgba(224,242,254,0.5)"
                strokeWidth="2"
                d="M0,48 C180,26 360,66 540,44 C720,22 900,64 1080,44 C1260,24 1350,54 1440,48"
              />
            </svg>
          </div>

          {/* Reverse surface swell layer 2 along the split waterline */}
          <div className="absolute top-[28%] inset-x-0 h-28 animate-home-water-swell opacity-75 overflow-hidden">
            <div className="w-[200%] h-full flex animate-home-water-pan-reverse">
              <svg
                viewBox="0 0 1440 120"
                preserveAspectRatio="none"
                className="w-1/2 h-full shrink-0"
              >
                <path
                  fill="rgba(29,159,184,0.20)"
                  d="M0,56 C200,82 420,28 660,56 C900,84 1140,32 1440,56 L1440,120 L0,120 Z"
                />
                <path
                  fill="none"
                  stroke="rgba(142,227,239,0.45)"
                  strokeWidth="1.5"
                  d="M0,56 C200,82 420,28 660,56 C900,84 1140,32 1440,56"
                />
              </svg>
              <svg
                viewBox="0 0 1440 120"
                preserveAspectRatio="none"
                className="w-1/2 h-full shrink-0"
              >
                <path
                  fill="rgba(29,159,184,0.20)"
                  d="M0,56 C200,82 420,28 660,56 C900,84 1140,32 1440,56 L1440,120 L0,120 Z"
                />
                <path
                  fill="none"
                  stroke="rgba(142,227,239,0.45)"
                  strokeWidth="1.5"
                  d="M0,56 C200,82 420,28 660,56 C900,84 1140,32 1440,56"
                />
              </svg>
            </div>
          </div>

          {/* Swaying underwater sunbeams / caustics */}
          <div
            className="absolute top-[36%] left-1/2 w-[900px] h-[520px] animate-home-caustic bg-[radial-gradient(ellipse_at_top,rgba(142,227,239,0.22),rgba(29,159,184,0.08)_48%,transparent_76%)]"
          />

          {/* Subtle rising bubbles in the underwater zone */}
          {[
            { left: '14%', bottom: '10%', size: 'w-2 h-2', delay: '0s', dur: '10s' },
            { left: '28%', bottom: '18%', size: 'w-1.5 h-1.5', delay: '2.4s', dur: '12s' },
            { left: '46%', bottom: '8%', size: 'w-2.5 h-2.5', delay: '4.1s', dur: '11s' },
            { left: '64%', bottom: '14%', size: 'w-1.5 h-1.5', delay: '1.3s', dur: '9.5s' },
            { left: '81%', bottom: '12%', size: 'w-2 h-2', delay: '3.5s', dur: '13s' },
            { left: '91%', bottom: '20%', size: 'w-1.5 h-1.5', delay: '5.2s', dur: '10.5s' },
          ].map((b, idx) => (
            <span
              key={idx}
              style={{
                left: b.left,
                bottom: b.bottom,
                animationDelay: b.delay,
                animationDuration: b.dur,
              }}
              className={`absolute ${b.size} rounded-full border border-cyan-200/60 bg-cyan-200/20 animate-home-bubble`}
            />
          ))}
        </div>

        {/* Seamless moving abyss transition wave at bottom of Hero */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 w-[200%] h-20 flex z-10 animate-home-water-pan opacity-85"
        >
          <svg
            viewBox="0 0 1440 90"
            preserveAspectRatio="none"
            className="w-1/2 h-full shrink-0"
          >
            <path
              fill="#062430"
              d="M0,48 C240,84 480,14 720,48 C960,82 1200,16 1440,48 L1440,90 L0,90 Z"
            />
          </svg>
          <svg
            viewBox="0 0 1440 90"
            preserveAspectRatio="none"
            className="w-1/2 h-full shrink-0"
          >
            <path
              fill="#062430"
              d="M0,48 C240,84 480,14 720,48 C960,82 1200,16 1440,48 L1440,90 L0,90 Z"
            />
          </svg>
        </div>

        {/* Floating Translucent 3-Zone Top Bar */}
        <div className="relative z-20 pt-5 sm:pt-7 px-4 sm:px-8">
          <header className="max-w-6xl mx-auto rounded-full bg-[#06222D]/45 backdrop-blur-md border border-white/20 px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
            <a
              href="#top"
              className="flex items-center gap-2.5 font-display text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
            >
              <span className="w-7 h-7 rounded-full bg-white text-[#062430] flex items-center justify-center shrink-0">
                <Droplets className="w-4 h-4" aria-hidden="true" />
              </span>
              <span>HydroNexus</span>
            </a>

            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-6 text-sm font-medium text-white/85"
            >
              <a
                href="#top"
                className="px-3.5 py-1 rounded-full bg-white/90 text-[#062430] font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                Home
              </a>
              <a
                href="#why-water"
                className="hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                About
              </a>
              <a
                href="#capabilities"
                className="hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Capabilities
              </a>
              <a
                href="#how-it-works"
                className="hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                How It Works
              </a>
            </nav>

            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={onStartLogin}
                className="px-5 py-1.5 text-sm font-medium text-white bg-transparent hover:bg-white/15 border border-white/45 hover:border-white/80 rounded-full backdrop-blur-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Login
              </button>
            </div>
          </header>
        </div>

        {/* Bottom-Aligned Hero Headline & Transparent Action Row */}
        <div className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-8 pb-14 sm:pb-20 pt-28 sm:pt-36">
          <p className="text-xs sm:text-sm font-medium text-cyan-100/85 mb-3 tracking-wide">
            GLA University, Mathura · Campus Water Conservation Portal
          </p>

          <h1
            className="font-display font-medium tracking-tight text-white max-w-3xl"
            style={{
              fontSize: 'clamp(2.4rem, 5.2vw, 4.25rem)',
              lineHeight: 1.06,
              textWrap: 'balance',
            }}
          >
            Every Drop Counts,
            <br />
            Preserve Our Campus
          </h1>

          <div className="mt-7 flex flex-col sm:flex-row sm:items-center gap-6 sm:gap-10">
            <p className="text-sm sm:text-base text-slate-100/90 leading-relaxed max-w-md">
              Join GLA University residents on HydroNexus to learn practical water-saving
              actions, record pledges, and route hostel leaks directly to repair teams.
            </p>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onStartLogin}
                className="inline-flex items-center gap-3 pl-5 pr-2 py-2 bg-white/10 hover:bg-white/20 text-white border border-white/50 hover:border-white rounded-full backdrop-blur-md transition-colors text-xs sm:text-sm font-semibold tracking-wide whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span>LOGIN TO PORTAL</span>
                <span className="w-8 h-8 rounded-full bg-white/15 border border-white/35 flex items-center justify-center">
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </button>

              <a
                href="#how-it-works"
                className="inline-flex items-center px-5 py-2.5 bg-transparent hover:bg-white/10 text-white/90 hover:text-white border border-white/30 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0"
              >
                How It Works
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Continuous Deep-Dive Abyss Descent as the User Scrolls Down */}
      <div className="relative overflow-hidden bg-gradient-to-b from-[#062430] via-[#041922] via-60% to-[#01070B]">
        {/* Animated underwater sunlight shaft & deep current caustics */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 w-[960px] h-[540px] animate-home-caustic bg-[radial-gradient(ellipse_at_top,rgba(34,211,238,0.18),rgba(14,116,144,0.08)_45%,transparent_75%)]"
        />
        <div
          aria-hidden="true"
          style={{ animationDelay: '3s' }}
          className="pointer-events-none absolute top-[45%] left-1/2 w-[780px] h-[460px] animate-home-caustic bg-[radial-gradient(ellipse_at_center,rgba(34,211,238,0.12),transparent_70%)]"
        />
        {/* Slow flowing abyss current wave bands */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[28%] left-0 w-[200%] h-28 flex animate-home-water-pan-reverse opacity-25"
        >
          <svg
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
            className="w-1/2 h-full shrink-0"
          >
            <path
              fill="rgba(142,227,239,0.20)"
              d="M0,60 C240,20 480,100 720,60 C960,20 1200,100 1440,60 L1440,120 L0,120 Z"
            />
          </svg>
          <svg
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
            className="w-1/2 h-full shrink-0"
          >
            <path
              fill="rgba(142,227,239,0.20)"
              d="M0,60 C240,20 480,100 720,60 C960,20 1200,100 1440,60 L1440,120 L0,120 Z"
            />
          </svg>
        </div>
        {/* Deep zone gentle rising micro-bubbles */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {[
            { left: '10%', top: '34%', size: 'w-2 h-2', delay: '0.5s', dur: '13s' },
            { left: '24%', top: '62%', size: 'w-1.5 h-1.5', delay: '3.2s', dur: '11s' },
            { left: '52%', top: '76%', size: 'w-2 h-2', delay: '1.8s', dur: '14s' },
            { left: '78%', top: '44%', size: 'w-1.5 h-1.5', delay: '4.4s', dur: '12s' },
            { left: '88%', top: '82%', size: 'w-2.5 h-2.5', delay: '2.1s', dur: '15s' },
          ].map((b, idx) => (
            <span
              key={idx}
              style={{
                left: b.left,
                top: b.top,
                animationDelay: b.delay,
                animationDuration: b.dur,
              }}
              className={`absolute ${b.size} rounded-full border border-cyan-300/40 bg-cyan-300/15 animate-home-bubble`}
            />
          ))}
        </div>

        <main className="relative z-10 flex-1">
          {/* Upper Twilight Zone: Centered Editorial Mission Statement */}
          <section id="why-water" className="py-20 sm:py-28 px-4 sm:px-8">
            <div className="max-w-4xl mx-auto text-center">
              <p className="text-xs font-semibold tracking-[0.18em] text-cyan-300/90 uppercase mb-6">
                Guiding Our Campus
              </p>

              <h2
                className="font-display text-2xl sm:text-4xl font-normal text-white leading-[1.38] tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                Turn everyday habits into lasting impact.{' '}
                <span className="text-cyan-100/80">
                  Discover practical ways to save water, take meaningful conservation
                  pledges, and report leaks before they become bigger problems.
                </span>{' '}
                Together, let&apos;s make every hostel and every corner of our campus more
                water-conscious.
              </h2>

              <div className="mt-10 flex justify-center">
                <button
                  type="button"
                  onClick={onStartLogin}
                  className="inline-flex items-center gap-2.5 px-6 py-2.5 bg-transparent hover:bg-white/10 text-white border border-white/40 hover:border-white rounded-full text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap backdrop-blur-sm"
                >
                  <span>Open Role Login</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </section>

          {/* Mid-Depth Zone: Two Focused Sourced Water Facts */}
          <section id="campus-facts" className="py-16 sm:py-20 px-4 sm:px-8">
            <div className="max-w-6xl mx-auto">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
                <div>
                  <p className="text-xs font-semibold tracking-[0.16em] text-cyan-300/90 uppercase mb-2">
                    Sourced Campus Facts
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                    Why every tap check in Mathura matters
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onStartLogin}
                  className="px-5 py-2 bg-transparent hover:bg-white/10 text-white border border-white/35 hover:border-white/75 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto backdrop-blur-sm"
                >
                  View Hostel Tips
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-7 rounded-2xl bg-white/[0.04] border border-white/15 backdrop-blur-md">
                  <p className="text-xs font-medium text-cyan-200/90">
                    Dripping Tap Loss (USGS)
                  </p>
                  <p className="font-mono text-3xl sm:text-4xl font-semibold text-white tabular-nums mt-2.5">
                    30+ L/day
                  </p>
                  <p className="text-sm text-slate-300 mt-2">
                    Lost from 1 drip per second in a hostel basin
                  </p>
                </div>

                <div className="p-7 rounded-2xl bg-white/[0.04] border border-white/15 backdrop-blur-md">
                  <p className="text-xs font-medium text-cyan-200/90">
                    Tap Off While Brushing (EPA WaterSense)
                  </p>
                  <p className="font-mono text-3xl sm:text-4xl font-semibold text-white tabular-nums mt-2.5">
                    3,000 gal/year
                  </p>
                  <p className="text-sm text-slate-300 mt-2">
                    Turn off the tap while brushing saves 3000 gallons of water annually.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Deeper Bathypelagic Zone: What You Can Do */}
          <section id="capabilities" className="py-16 sm:py-20 px-4 sm:px-8">
            <div className="max-w-6xl mx-auto">
              <div className="max-w-2xl mb-10">
                <p className="text-xs font-semibold tracking-[0.16em] text-cyan-300/85 uppercase mb-2">
                  Core Portal Actions
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  What you can do inside HydroNexus
                </h2>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                {[
                  {
                    num: '01. Learn Practical Tips',
                    icon: <BookOpen className="w-5 h-5" aria-hidden="true" />,
                    text: 'Choose your hostel to view tap-saving actions, filter by fixture (tap, shower, flush, laundry, garden), and pledge directly from any tip.',
                  },
                  {
                    num: '02. Take Conservation Quizzes',
                    icon: <HelpCircle className="w-5 h-5" aria-hidden="true" />,
                    text: 'Answer campus water MCQs one question at a time, read explanations for every choice, save quiz history, and earn points.',
                  },
                  {
                    num: '03. Record & Complete Pledges',
                    icon: <CheckCircle2 className="w-5 h-5" aria-hidden="true" />,
                    text: 'Commit to everyday conservation habits with start dates, mark pledges complete when fulfilled, and prevent duplicate active pledges.',
                  },
                  {
                    num: '04. Report a Hostel Leak',
                    icon: <Wrench className="w-5 h-5" aria-hidden="true" />,
                    text: 'Log dripping taps, leaking pipes, or overflowing tanks with hostel, exact location, description, and an optional photo.',
                  },
                ].map((item) => (
                  <div
                    key={item.num}
                    className="p-6 rounded-2xl bg-white/[0.035] border border-white/12 backdrop-blur-sm flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-full border border-cyan-300/35 text-cyan-200 flex items-center justify-center shrink-0">
                          {item.icon}
                        </div>
                        <h3 className="font-display text-lg font-bold text-white">
                          {item.num}
                        </h3>
                      </div>
                      <p className="text-sm text-slate-300 leading-relaxed">{item.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Abyssal Floor: How It Works in Four Steps (Role Callout Removed) */}
          <section id="how-it-works" className="py-16 sm:py-24 px-4 sm:px-8">
            <div className="max-w-6xl mx-auto">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
                <div>
                  <p className="text-xs font-semibold tracking-[0.16em] text-cyan-300/80 uppercase mb-2">
                    Complaint-to-Repair Lifecycle
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                    How HydroNexus resolves campus leaks in four steps
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onStartLogin}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-transparent hover:bg-white/10 text-white border border-white/35 hover:border-white rounded-full text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto backdrop-blur-sm"
                >
                  <span>Sign in by Role</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {[
                  {
                    step: 'Step 01',
                    title: 'Reported (Pending)',
                    role: 'Resident / Volunteer',
                    desc: 'Submit hostel, exact location, description, and an optional photo.',
                  },
                  {
                    step: 'Step 02',
                    title: 'Assigned',
                    role: 'Hostel Warden',
                    desc: 'Warden reviews hostel complaints and assigns a maintenance technician.',
                  },
                  {
                    step: 'Step 03',
                    title: 'In Progress',
                    role: 'Maintenance Staff',
                    desc: 'Technician inspects the fixture, begins repair, and logs notes.',
                  },
                  {
                    step: 'Step 04',
                    title: 'Resolved',
                    role: 'Verified Closure',
                    desc: 'Staff closes the complaint with completion notes and optional photo.',
                  },
                ].map((item) => (
                  <div
                    key={item.step}
                    className="p-5 rounded-2xl bg-white/[0.03] border border-white/10"
                  >
                    <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
                      <span className="font-mono font-semibold text-cyan-300">
                        {item.step}
                      </span>
                      <span>{item.role}</span>
                    </div>
                    <h3 className="font-display text-base font-bold text-white mb-2">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-300/90 leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </main>

        <footer className="relative z-10 border-t border-white/10 py-8 px-4 sm:px-8">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-slate-400">
            <div>
              <p className="font-display font-bold text-white">HydroNexus</p>
              <p className="text-xs text-slate-400 mt-1">
                GLA University, Mathura · Department of Computer Engineering and Applications
              </p>
            </div>
            <p className="text-xs text-slate-400">
              Super 300 Promptathon · Water Conservation Awareness Portal
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
};
