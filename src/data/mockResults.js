export const sampleSuggestions = [
  "Apple Vision Pro spatial computing architecture",
  "Design systems in iOS and macOS",
  "Typography principles of Swiss style",
  "Quantum entanglement computing breakthroughs",
  "Minimalist industrial design language"
];

export const emptyStateSuggestions = [
  "Human Interface Guidelines",
  "Quantum computing algorithms",
  "Micro-interactions & CSS physics",
  "Minimalist design language"
];

export const autocompleteSuggestions = [
  "Artificial intelligence",
  "Artificial neural network",
  "Machine learning",
  "Deep learning",
  "Natural language processing",
  "Computer vision",
  "Reinforcement learning",
  "Large language model",
  "Quantum computing",
  "Quantum entanglement",
  "Quantum mechanics",
  "C++",
  "C#",
  "Python (programming language)",
  "Java (programming language)",
  "JavaScript",
  "TypeScript",
  "React (software)",
  "Node.js",
  "Spring Boot",
  "Linux",
  "Operating system",
  "Computer architecture",
  "Data structure",
  "Algorithm",
  "Binary search",
  "Sorting algorithm",
  "Graph theory",
  "Database management system",
  "SQL",
  "MySQL",
  "TCP/IP",
  "HTTP",
  "Internet",
  "World Wide Web",
  "Cloud computing",
  "Cybersecurity",
  "Cryptography",
  "Blockchain",
  "NASA",
  "SpaceX",
  "Apollo 11",
  "Solar System",
  "Black hole",
  "Milky Way",
  "Big Bang",
  "General relativity",
  "Albert Einstein",
  "Isaac Newton",
  "Nikola Tesla",
  "Alan Turing",
  "Ada Lovelace",
  "DNA",
  "CRISPR",
  "Evolution",
  "Photosynthesis",
  "Human brain",
  "Climate change",
  "Renewable energy",
  "Solar power",
  "Industrial Revolution",
  "World War II",
  "Renaissance",
  "Ancient Egypt",
  "Roman Empire",
  "Economics",
  "Macroeconomics",
  "Psychology",
  "Philosophy"
];

export const getMockSearchResults = (rawQuery) => {
  const query = rawQuery.trim().toLowerCase();

  // Explicit or gibberish unmatchable patterns that yield realistic empty state
  const isGibberish =
    query === 'empty' ||
    query === 'none' ||
    query === '404' ||
    query.includes('no result') ||
    query.includes('xyz123') ||
    (query.length >= 7 && !/[aeiouy]/i.test(query));

  if (isGibberish) {
    return [];
  }

  // Curated domain templates
  const resultsData = [
    {
      keywords: ["apple", "vision", "pro", "spatial", "macos", "ios", "design", "system", "human"],
      results: [
        {
          id: "res-apple-1",
          title: "Human Interface Guidelines — Spatial Design and Continuity",
          url: "https://developer.apple.com/design/human-interface-guidelines",
          displayUrl: "developer.apple.com/design/spatial-continuity",
          category: "Design Architecture",
          snippet: "Explore the core principles of designing for depth, scale, and subtle physical response. Learn how natural materials, physical lighting models, and responsive gestures harmonize with modern displays.",
          date: "Updated Oct 2026",
          badge: "Official Spec"
        },
        {
          id: "res-apple-2",
          title: "The Typography and Optical Sizing of San Francisco",
          url: "https://developer.apple.com/fonts/",
          displayUrl: "developer.apple.com/fonts/san-francisco-pro",
          category: "Typography",
          snippet: "San Francisco is a dynamic neo-grotesque typeface designed specifically for clarity across varying distances and display densities. Features automatic tracking, inline kerning, and micro-legibility adaptations.",
          date: "Reference Guide"
        },
        {
          id: "res-apple-3",
          title: "Fluid Motion: Crafting Physical Spring and Cubic Interpolations",
          url: "https://apple.com/design/motion-philosophy",
          displayUrl: "apple.com/design/motion-philosophy",
          category: "Motion & Physics",
          snippet: "Why easing curves mimic natural inertia. An exhaustive breakdown of how mass, friction, and responsive cancellation prevent artificial stiffness across user interfaces.",
          date: "Sep 2026"
        },
        {
          id: "res-apple-4",
          title: "Glassmorphism & Diffuse Specular Lighting in Modern Operating Systems",
          url: "https://designjournal.io/glass-lighting-principles",
          displayUrl: "designjournal.io/glass-lighting-principles",
          category: "Visual Aesthetics",
          snippet: "How subtle specular highlights, background saturation boosts, and sub-pixel borders elevate flat surfaces into tangible, lightweight floating substrates.",
          date: "2 days ago"
        },
        {
          id: "res-apple-5",
          title: "Minimalist Product Architecture: Dieter Rams to Modern Computing",
          url: "https://journal.minimalism.org/apple-heritage",
          displayUrl: "journal.minimalism.org/apple-heritage",
          category: "Industrial Design",
          snippet: "Less, but better. Examining the evolutionary lineage from Braun audio equipment to contemporary edge-to-edge unibody consumer technology.",
          date: "Archive"
        },
        {
          id: "res-apple-6",
          title: "Input Physics: Inertial Scrolling and Rubber Band Elasticity",
          url: "https://developer.apple.com/documentation/uikit/animation",
          displayUrl: "developer.apple.com/documentation/uikit/animation-physics",
          category: "Engineering",
          snippet: "Deep dive into deceleration rates, velocity clamping, and boundary resistance algorithms that make touch surfaces feel tactile and predictable.",
          date: "Reference"
        },
        {
          id: "res-apple-7",
          title: "Color Fidelity and Dynamic P3 Gamut in Modern UI Rendering",
          url: "https://colorresearch.org/wide-gamut-interfaces",
          displayUrl: "colorresearch.org/wide-gamut-interfaces",
          category: "Color Theory",
          snippet: "Harnessing Display P3 for rich, natural tonalities without oversaturating typography or causing visual fatigue over extended viewing sessions.",
          date: "Oct 2026"
        },
        {
          id: "res-apple-8",
          title: "Micro-Architectures of Spatial Audio and Haptic Feedback",
          url: "https://audio-engineering.io/spatial-immersion",
          displayUrl: "audio-engineering.io/spatial-immersion",
          category: "Sensory Design",
          snippet: "Synchronizing auditory ticks and subtle linear motor vibrations to match visual scale transitions in real-time user interfaces.",
          date: "Recent"
        }
      ]
    },
    {
      keywords: ["quantum", "physics", "computing", "entanglement"],
      results: [
        {
          id: "res-quantum-1",
          title: "Coherence Time Stabilization in Neutral-Atom Quantum Processors",
          url: "https://nature.com/articles/quantum-coherence-advances",
          displayUrl: "nature.com/articles/quantum-coherence-advances",
          category: "Scientific Research",
          snippet: "Recent experiments demonstrate arbitrary topological state protection through optical tweezer arrays, surpassing previous fault-tolerance thresholds by a factor of 4.2.",
          date: "Published Yesterday",
          badge: "Peer-Reviewed"
        },
        {
          id: "res-quantum-2",
          title: "Quantum Algorithms in Cryptographic Key Distribution",
          url: "https://arxiv.org/abs/2610.04891",
          displayUrl: "arxiv.org/abs/2610.04891",
          category: "Preprint",
          snippet: "A framework for zero-leakage continuous-variable key exchange across urban free-space optical links with atmospheric turbulence compensation.",
          date: "Oct 2026"
        },
        {
          id: "res-quantum-3",
          title: "The Mathematical Foundations of Many-Body Quantum State Simulation",
          url: "https://physicsreview.org/quantum-simulation",
          displayUrl: "physicsreview.org/quantum-simulation",
          category: "Applied Mathematics",
          snippet: "Tensor network decompositions and matrix product states formulated for scalable simulation on hybrid classical-quantum clusters.",
          date: "Oct 12, 2026"
        },
        {
          id: "res-quantum-4",
          title: "Superconducting Qubit Decoherence Mitigation via Phononic Crystals",
          url: "https://quantum-journal.org/papers/q-2026-phononic",
          displayUrl: "quantum-journal.org/papers/q-2026-phononic",
          category: "Materials Science",
          snippet: "Acoustic metamaterial substrates suppress environmental thermal excitation, extending T1 relaxation times past the 1-millisecond mark.",
          date: "Oct 2026"
        },
        {
          id: "res-quantum-5",
          title: "Error Mitigation Techniques for Noisy Intermediate-Scale Quantum Systems",
          url: "https://ieeexplore.ieee.org/document/quantum-nisq-error",
          displayUrl: "ieeexplore.ieee.org/document/quantum-nisq-error",
          category: "Computer Science",
          snippet: "Zero-noise extrapolation combined with probabilistic error cancellation to achieve near-unitary fidelity in shallow-depth quantum circuits.",
          date: "Sep 2026"
        },
        {
          id: "res-quantum-6",
          title: "Quantum Supremacy in Graph Property Verification Benchmarks",
          url: "https://frontier-quantum.org/graph-verification",
          displayUrl: "frontier-quantum.org/graph-verification",
          category: "Benchmarks",
          snippet: "Demonstration of polynomial speedup in certifying non-isomorphism across dense regular graphs using boson sampling architectures.",
          date: "Archive"
        }
      ]
    },
    {
      keywords: ["react", "vite", "tailwind", "frontend", "javascript", "css", "web", "micro", "interaction", "lazy"],
      results: [
        {
          id: "res-frontend-1",
          title: "Micro-interactions and Hardware-Accelerated CSS Transitions",
          url: "https://web.dev/articles/fluid-motion-css",
          displayUrl: "web.dev/articles/fluid-motion-css",
          category: "Engineering",
          snippet: "Achieving unbroken 120 FPS transitions through transform composite layers, will-change hints, and sub-millisecond event delegation in modern web browsers.",
          date: "Tech Guide",
          badge: "Web Standards"
        },
        {
          id: "res-frontend-2",
          title: "Designing Spatial Layouts with Fluid Viewport Anchors in Tailwind CSS",
          url: "https://tailwindcss.com/blog/fluid-spatial-design",
          displayUrl: "tailwindcss.com/blog/fluid-spatial-design",
          category: "Frameworks",
          snippet: "How utility-first design systems unlock pixel-perfect spatial balance while preserving clean semantic separation and responsive elasticity.",
          date: "Oct 2026"
        },
        {
          id: "res-frontend-3",
          title: "State Machines for Multi-Phase Morphing UI Components",
          url: "https://overreacted.io/state-machines-morphing-ui",
          displayUrl: "overreacted.io/state-machines-morphing-ui",
          category: "Architecture",
          snippet: "Decoupling transition lifecycles, coordinate calculations, and input focus to guarantee zero layout flicker during continuous morphing transformations.",
          date: "Featured Article"
        },
        {
          id: "res-frontend-4",
          title: "IntersectionObserver & Fluid Virtualized Infinite Lists in React",
          url: "https://frontendmasters.com/blog/intersection-observer-virtualization",
          displayUrl: "frontendmasters.com/blog/lazy-loading-infinite-lists",
          category: "Performance",
          snippet: "Eliminating jank and memory spikes during rapid scrolling by orchestrating offscreen DOM detachment and dynamic batch streaming.",
          date: "Oct 2026"
        },
        {
          id: "res-frontend-5",
          title: "Code Splitting & Dynamic Imports with React.lazy and Suspense",
          url: "https://react.dev/reference/react/lazy",
          displayUrl: "react.dev/reference/react/lazy",
          category: "Core React",
          snippet: "Optimizing initial JavaScript parse time by deferring secondary overlays and modals until interactive user intent is recognized.",
          date: "Documentation"
        },
        {
          id: "res-frontend-6",
          title: "Accessible Focus Management During Dynamic Content Insertion",
          url: "https://a11y-project.org/patterns/focus-announcements",
          displayUrl: "a11y-project.org/patterns/focus-announcements",
          category: "Accessibility",
          snippet: "Using live regions and semantic status boundaries so screen readers smoothly ingest lazily loaded search results without disorientation.",
          date: "Guide"
        }
      ]
    }
  ];

  // Check matching domain
  for (const group of resultsData) {
    if (group.keywords.some((kw) => query.includes(kw))) {
      return group.results;
    }
  }

  // Generative realistic fallback for any user query with 9 detailed items
  const queryCapitalized = rawQuery.charAt(0).toUpperCase() + rawQuery.slice(1);
  return [
    {
      id: "res-gen-1",
      title: `${queryCapitalized}: Complete Architecture, Principles & Overview`,
      url: `https://encyclopedia.org/topics/${encodeURIComponent(query)}`,
      displayUrl: `encyclopedia.org/topics/${encodeURIComponent(query)}`,
      category: "In-Depth Guide",
      snippet: `A comprehensive distillation of ${rawQuery}. Analyzes core methodologies, evolutionary timeline, fundamental trade-offs, and future trajectories within modern research.`,
      date: "Oct 2026",
      badge: "Curated"
    },
    {
      id: "res-gen-2",
      title: `The Science and Design Philosophy Behind ${queryCapitalized}`,
      url: `https://journal.appliedthought.com/papers/${encodeURIComponent(query)}`,
      displayUrl: `journal.appliedthought.com/papers/${encodeURIComponent(query)}`,
      category: "Research Digest",
      snippet: `Examining empirical observations and structured analyses surrounding "${rawQuery}". Evaluates practical applications and verified benchmarks across modern implementations.`,
      date: "3 days ago"
    },
    {
      id: "res-gen-3",
      title: `${queryCapitalized} — Standards, Reference Manual & Best Practices`,
      url: `https://standards.io/docs/${encodeURIComponent(query)}`,
      displayUrl: `standards.io/docs/${encodeURIComponent(query)}`,
      category: "Documentation",
      snippet: `Official specification, usage guidelines, and semantic conventions for ${rawQuery}. Recommended configurations and common design patterns.`,
      date: "Updated Weekly"
    },
    {
      id: "res-gen-4",
      title: `Critical Perspectives and Emerging Trends in ${queryCapitalized}`,
      url: `https://frontier-review.org/analysis/${encodeURIComponent(query)}`,
      displayUrl: `frontier-review.org/analysis/${encodeURIComponent(query)}`,
      category: "Perspectives",
      snippet: `How next-generation thinking is reshaping standard assumptions about ${rawQuery}. Interdisciplinary connections, case studies, and field notes.`,
      date: "Sep 2026"
    },
    {
      id: "res-gen-5",
      title: `Practical Case Studies: Implementing ${queryCapitalized} at Scale`,
      url: `https://scale-engineering.net/cases/${encodeURIComponent(query)}`,
      displayUrl: `scale-engineering.net/cases/${encodeURIComponent(query)}`,
      category: "Engineering Analysis",
      snippet: `Detailed post-mortem and production learnings deploying systems built on ${rawQuery}. Throughput metrics, reliability observations, and architectural iterations.`,
      date: "Aug 2026"
    },
    {
      id: "res-gen-6",
      title: `A Minimalist Introduction to Understanding ${queryCapitalized}`,
      url: `https://thoughtnotes.io/essays/${encodeURIComponent(query)}`,
      displayUrl: `thoughtnotes.io/essays/${encodeURIComponent(query)}`,
      category: "Essay",
      snippet: `A clean, jargon-free examination of the essential insights governing ${rawQuery}. Written for creators, engineers, and curious researchers.`,
      date: "Archive"
    },
    {
      id: "res-gen-7",
      title: `Algorithmic Optimizations & Computational Models in ${queryCapitalized}`,
      url: `https://acm-review.org/computational-models/${encodeURIComponent(query)}`,
      displayUrl: `acm-review.org/computational-models/${encodeURIComponent(query)}`,
      category: "Computer Science",
      snippet: `Benchmarking asymptotic complexity, memory footprint, and parallel scheduling paradigms optimized for modern heterogeneous hardware.`,
      date: "Jul 2026"
    },
    {
      id: "res-gen-8",
      title: `Global Case Studies & Historical Development of ${queryCapitalized}`,
      url: `https://heritage-records.org/historical/${encodeURIComponent(query)}`,
      displayUrl: `heritage-records.org/historical/${encodeURIComponent(query)}`,
      category: "Historical Record",
      snippet: `Traces the early origins, formative debates, and milestones that established standard paradigms around ${rawQuery} across the last two decades.`,
      date: "Jun 2026"
    }
  ];
};
