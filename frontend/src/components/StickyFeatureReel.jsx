import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, BookOpen, BriefcaseBusiness, GraduationCap } from 'lucide-react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useAuth } from '../context/AuthContext';

gsap.registerPlugin(ScrollTrigger);

const FEATURE_PATHS = [
  {
    step: '01',
    type: 'student',
    icon: GraduationCap,
    kicker: 'FOR STUDENTS',
    title: 'Find work that fits your life.',
    text: 'Search real openings, save a role, and track every application from one dashboard.',
    cta: 'Find opportunities',
  },
  {
    step: '02',
    type: 'exchange',
    icon: BookOpen,
    kicker: 'SKILL EXCHANGE',
    title: 'Turn what you know into a session.',
    text: 'Book focused peer sessions or create one yourself — from React basics to portfolio design.',
    cta: 'Explore sessions',
  },
  {
    step: '03',
    type: 'recruiter',
    icon: BriefcaseBusiness,
    kicker: 'FOR RECRUITERS',
    title: 'Meet students ready to contribute.',
    text: 'Post a flexible role, review applicant portfolios, and keep your hiring organised.',
    cta: 'Hire student talent',
  },
];

const CARD_TRANSITIONS = [
  { start: 0.14, textIn: 0.2 },
  { start: 0.6, textIn: 0.66 },
];

/**
 * Sticky scroll-driven showcase for the landing page "One place, three paths" cards.
 */
export default function StickyFeatureReel({ introDone = true }) {
  const sectionRef = useRef(null);
  const cardRefs = useRef([]);
  const progressRef = useRef(null);
  const lastActiveRef = useRef(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const { isAuthenticated, user } = useAuth();
  const targetPath = isAuthenticated ? (user?.role === 'Recruiter' ? '/recruiter' : '/student') : '/register';

  useEffect(() => {
    const section = sectionRef.current;
    const cards = cardRefs.current.filter(Boolean);
    if (!section || cards.length !== FEATURE_PATHS.length) return undefined;

    const mm = gsap.matchMedia();

    const buildScrollReel = (isMobile) => {
      const inactiveScale = isMobile ? 0.92 : 0.9;
      const inactiveOpacity = isMobile ? 0 : 0.36;
      const inactiveTextOpacity = isMobile ? 0 : 0.22;

      const textGroups = cards.map((card) => card.querySelectorAll('.sticky-reel-text-item'));

      cards.forEach((card, index) => {
        const isFirst = index === 0;
        gsap.set(card, {
          scale: isFirst ? 1 : inactiveScale,
          opacity: isFirst ? 1 : inactiveOpacity,
          y: isFirst ? 0 : isMobile ? 22 : 14,
          zIndex: isFirst ? 3 : 1,
          pointerEvents: isMobile && !isFirst ? 'none' : 'auto',
          transformOrigin: 'center center',
        });
        gsap.set(textGroups[index], {
          y: isFirst ? 0 : 18,
          opacity: isFirst ? 1 : inactiveTextOpacity,
        });
      });

      if (progressRef.current) {
        gsap.set(progressRef.current, { scaleX: 0.06, transformOrigin: 'left center' });
      }

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.55,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const p = self.progress;
            const next = p < 0.35 ? 0 : p < 0.72 ? 1 : 2;
            if (lastActiveRef.current !== next) {
              lastActiveRef.current = next;
              setActiveIndex(next);
            }
          },
        },
      });

      if (progressRef.current) {
        tl.to(progressRef.current, { scaleX: 1, duration: 1.06, ease: 'none' }, 0);
      }

      // Brief initial beat on card 0 before transitions start.
      tl.to({}, { duration: 0.14 }, 0);

      CARD_TRANSITIONS.forEach(({ start, textIn }, stepIdx) => {
        const outgoingCard = cards[stepIdx];
        const incomingCard = cards[stepIdx + 1];

        tl.to(
          outgoingCard,
          {
            scale: inactiveScale,
            opacity: inactiveOpacity,
            y: isMobile ? -18 : 14,
            zIndex: 1,
            pointerEvents: isMobile ? 'none' : 'auto',
            duration: 0.32,
            ease: 'power2.inOut',
          },
          start
        )
          .to(
            textGroups[stepIdx],
            {
              y: -12,
              opacity: inactiveTextOpacity,
              duration: 0.22,
              ease: 'power2.inOut',
            },
            start
          )
          .to(
            incomingCard,
            {
              scale: 1,
              opacity: 1,
              y: 0,
              zIndex: 3,
              pointerEvents: 'auto',
              duration: 0.32,
              ease: 'power2.out',
            },
            start
          )
          .to(
            textGroups[stepIdx + 1],
            {
              y: 0,
              opacity: 1,
              duration: 0.24,
              stagger: 0.04,
              ease: 'power2.out',
            },
            textIn
          );
      });

      // Short dwell at the end so the final card stays steady right before unpinning.
      tl.to({}, { duration: 0.14 }, 0.92);
    };

    mm.add('(min-width: 861px) and (prefers-reduced-motion: no-preference)', () => {
      buildScrollReel(false);
    });

    mm.add('(max-width: 860px) and (prefers-reduced-motion: no-preference)', () => {
      buildScrollReel(true);
    });

    return () => mm.revert();
  }, []);

  useEffect(() => {
    if (!introDone) return undefined;
    const rafId = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [introDone]);

  const scrollToCard = (index) => {
    const section = sectionRef.current;
    if (!section) return;
    const sectionTop = section.getBoundingClientRect().top + window.scrollY;
    const scrollDistance = Math.max(0, section.offsetHeight - window.innerHeight);
    const targetProgress = [0.02, 0.5, 0.96][index] ?? 0;
    window.scrollTo({
      top: sectionTop + scrollDistance * targetProgress,
      behavior: 'smooth',
    });
  };

  return (
    <section
      id="for-everyone"
      ref={sectionRef}
      className="landing-pillars sticky-reel-section"
      aria-label="One place, three paths"
    >
      <div className="sticky-reel-viewport">
        <div className="sticky-reel-inner">
          <div className="sticky-reel-header">
            <div className="landing-section-intro">
              <p className="landing-eyebrow">ONE PLACE, THREE PATHS</p>
              <h2>Built around the way students grow.</h2>
              <p>
                Whether you are looking for a role, teaching something you know, or hiring early talent, Kairos keeps the path simple.
              </p>
            </div>

            <div className="sticky-reel-steps" role="group" aria-label="Jump to feature path">
              {FEATURE_PATHS.map((item, idx) => (
                <button
                  key={item.type}
                  type="button"
                  className={`sticky-reel-step-pill${activeIndex === idx ? ' is-active' : ''}`}
                  onClick={() => scrollToCard(idx)}
                  aria-pressed={activeIndex === idx}
                >
                  <span>{item.step}</span>
                  <strong>{item.kicker}</strong>
                </button>
              ))}
            </div>
          </div>

          <div className="landing-pillar-grid sticky-reel-grid">
            {FEATURE_PATHS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.type}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  onClick={(e) => {
                    if (e.target.closest('a')) return;
                    scrollToCard(idx);
                  }}
                  className={`landing-pillar ${item.type} sticky-reel-card${activeIndex === idx ? ' is-active' : ''}`}
                >
                  <div className="sticky-reel-card-top">
                    <span className="pillar-icon"><Icon size={23} /></span>
                    <span className="sticky-reel-card-badge">{item.step}</span>
                  </div>
                  <p className="sticky-reel-text-item">{item.kicker}</p>
                  <h3 className="sticky-reel-text-item">{item.title}</h3>
                  <span className="sticky-reel-desc sticky-reel-text-item">{item.text}</span>
                  <Link
                    to={targetPath}
                    className="sticky-reel-text-item sticky-reel-card-cta"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {isAuthenticated ? 'Open workspace' : item.cta} <ArrowRight size={15} />
                  </Link>
                </article>
              );
            })}
          </div>

          <div className="sticky-reel-progress-track" aria-hidden="true">
            <div ref={progressRef} className="sticky-reel-progress-fill" />
          </div>
        </div>
      </div>
    </section>
  );
}
