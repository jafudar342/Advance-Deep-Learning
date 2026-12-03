# Project Blueprint: Advanced Deep Learning (CAI602C) Living Textbook

## Mission
Build a graduate-level (MIT / Stanford CS330, CS224W, CS236 caliber) interactive web textbook for M.Tech AI — Advanced Deep Learning (CAI602C), pairing rock-solid first-principles theory and zero-skip mathematics with modern 2024–2026 frontier architectures.

## Site Architecture & Design System
- Host target: GitHub Pages (static HTML/CSS/JS, no build step required).
- Shared assets:
  - `assets/styles.css` — clean academic-modern theme (bright, crisp light mode, clear visual hierarchy, color-coded math symbols, responsive mobile + projector layout).
  - `assets/app.js` — shared sticky navbar, live Study Timer (auto-start, Pause/Resume, Reset, auto-pause on tab switch), reading progress bar, expandable proof drawers, and copy-code buttons.
- Math rendering: Use KaTeX via CDN (`katex.min.css`, `katex.min.js`, `auto-render.min.js`) so every equation renders sharply.
- Strict UI rule: NEVER add a "GitHub Repo" link or button anywhere in the navbar or footer. Every chapter links back to `../index.html` ("← Back to Course Hub").

## Mandatory 6-Layer Pedagogical Standard (Every Chapter Must Include All 6)
1. **First-Principles Motivation**: Explain the exact failure mode of earlier DL methods before introducing a single formula.
2. **Intuitive Geometry First**: Clean inline SVG diagrams showing vector spaces, manifolds, or loss landscapes before matrix notation.
3. **Zero-Skip Mathematical Derivations**: Color-code equation terms to explain physical meaning; put full rigorous proofs inside collapsible `<details class="proof">` drawers.
4. **Byte-by-Byte Worked Numerical Example**: Compute real small tensors/matrices (e.g., 2x2 or 3x4) step by step by hand so every shape and gradient is verifiable.
5. **Interactive Simulator (Pure Vanilla JS / HTML5 Canvas)**: Embed at least one hands-on simulator where the reader adjusts hyperparameters/inputs and watches equations & plots update live.
6. **Minimal PyTorch From-Scratch Code + Graduate Viva Checkpoints**: Clean, readable PyTorch code blocks with one-click copy, followed by 5–6 deep conceptual/math checkpoints with expandable model answers.

## Complete 5-Unit Roadmap (CAI602C + Modern Frontier)
- `unit1/01-meta-learning-foundations.html`: Few/One/Zero-Shot Learning, Matching & Prototypical Networks.
- `unit1/02-maml-and-meta-rl.html`: MAML bi-level math (inner/outer loops, Hessian-vector product, FOMAML), Meta-RL, Continuous Adaptation & Domain Generalization.
- `unit1/03-nas-hpo-and-modern-icl.html`: Neural Architecture Search (DARTS), HPO, plus Modern Frontier: In-Context Learning as implicit gradient descent, Test-Time Training (TTT), LoRA/PEFT.
- `unit2/01-attention-from-scratch.html`: Scaled Dot-Product Attention (variance proof for 1/sqrt(d_k)), Multi-Head Attention, Self-Attention, Sinusoidal Positional Encoding.
- `unit2/02-transformers-and-vit.html`: Encoder-Decoder architecture, NLP Transformers, Vision Transformers (ViT) fine-tuning, LLMs & applications.
- `unit2/03-modern-llms-frontier.html`: Modern Frontier: RoPE, GQA/MLA, FlashAttention (IO-awareness), Mixture of Experts (MoE), Mamba / State-Space Models.
- `unit3/01-gan-theory-and-math.html`: Minimax game, optimal discriminator D*(x) proof, Jensen–Shannon divergence derivation, mode collapse & training stability.
- `unit3/02-gan-zoo-and-metrics.html`: DCGAN, CGAN, InfoGAN, CycleGAN, StyleGAN, BigGAN, RadialGAN, Relativistic Discriminator, IS & FID math.
- `unit3/03-diffusion-and-flow-matching.html`: Modern Frontier: WGAN-GP, DDPM variational bound, Score Matching, Flow Matching / Rectified Flows.
- `unit4/01-graph-embeddings-and-spectral.html`: Graph representations, DeepWalk/node2vec, Graph Laplacian & Spectral Graph Theory.
- `unit4/02-gnn-architectures.html`: Spatial Message Passing, GCN, Semi-Supervised GCN, GGNN, GAT, GraphSAGE, DiffPool, GraphRNN, Applications (Social, RecSys, Fraud).
- `unit4/03-graph-transformers-and-wl.html`: Modern Frontier: 1-WL Expressivity limits, Graph Transformers & Laplacian PEs, GraphRAG.
- `unit5/01-post-hoc-xai-math.html`: Feature & Permutation Importance, PDPs, LIME local surrogate math, SHAP & Shapley Value axioms.
- `unit5/02-vision-nlp-and-tcav.html`: Saliency Maps, Grad-CAM, NLP Attention Interpretability, TCAV, Confidence Profiles.
- `unit5/03-mechanistic-interpretability.html`: Modern Frontier: Circuits, Polysemanticity & Superposition, Sparse Autoencoders (SAEs), Activation Patching.

## Visual Design & Color System
- **Theme**: Vibrant, bright, crisp light mode (zero external CSS frameworks, projector- and mobile-friendly).
- **Sticky Navbar**: Frosted-glass white bar, vibrant gradient `ADL` emblem (`#4f46e5 -> #0d9488 -> #f97316`), bold title ("Advanced Deep Learning • CAI602C"), and a colorful gradient pill for the live **Study Timer** (pulsing green live dot, Pause/Resume, Reset, auto-pause on tab switch). NEVER add any GitHub Repo button or link anywhere.
- **Vibrant Hero Banner**: Full rounded gradient hero (`125deg, #312e81 -> #4f46e5 -> #0d9488 -> #f97316`) with subtle glowing decorative orbs, white bold typography, live syllabus progress bar, and elevated crisp-white Search + Unit Filter Chip toolbar.
- **Distinct Color Identity Per Unit** (applied to unit headers, 6px card top accent bars, tags, badges, and chapter callouts):
  - **Unit I (Meta-Learning)**: Electric Indigo & Violet (`#4f46e5` → `#9333ea`, soft tint `#eef2ff`)
  - **Unit II (Attention & Transformers)**: Ocean Cyan & Teal (`#0284c7` → `#0d9488`, soft tint `#ecfeff`)
  - **Unit III (GANs, Diffusion & Flow Matching)**: Vibrant Coral & Rose (`#f97316` → `#e11d48`, soft tint `#fff7ed`)
  - **Unit IV (Graph Neural Networks)**: Emerald & Lime (`#059669` → `#65a30d`, soft tint `#ecfdf5`)
  - **Unit V (XAI & Mechanistic Interpretability)**: Amber & Magenta (`#d97706` → `#db2777`, soft tint `#fffbeb`)
- **Chapter Pedagogical Callout Tints**:
  - First-Principles Motivation: Indigo tint
  - Geometric Intuition: Teal tint
  - Key Equation / Theorem: Violet border + color-coded KaTeX variable legend
  - Worked Numerical Example: Amber/Gold tint
  - Collapsible Proof Drawer (`<details class="proof">`): Slate/Indigo interactive accordion
  - Modern Frontier Bridge: Coral/Rose gradient highlight
  - Code Blocks: Dark-slate (`#0f172a`) with colored header bar and one-click Copy Code button

## Engineering Rules
- Never fabricate citations, benchmarks, or theorem claims; state exact assumptions clearly.
- Keep all JS self-contained and error-free so every file opens cleanly via local preview or GitHub Pages.
- Update `index.html` status badges whenever a new chapter is completed.

## Autonomous Git Publish Workflow
After finishing ANY task (creating/updating chapters, CSS, or `index.html`), ALWAYS:
1. Verify there are no broken relative links or JS syntax errors.
2. Check `git config user.email` to confirm it uses a `@users.noreply.github.com` address (never expose a private email).
3. Run `git add -A`, commit with a clear descriptive message, and run `git push origin main` automatically without waiting for manual git commands.

