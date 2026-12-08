/**
 * Jafar's Deep Notes — Shared Textbook & Hub Runtime
 * - Persistent Obsidian Dark / Crisp Light Theme Toggle (localStorage: 'jdn-theme')
 * - Global Ctrl+K / 🔍 Search Modal across all 27 Chapters & Papers
 * - Live Study Timer (auto-start, Pause/Resume, Reset, auto-pause on tab switch)
 * - Reading Progress Bar
 * - One-Click Copy-Code Buttons
 * - Active TOC Scroll Spy
 * - Interactive Glossary Tooltips (with viewport clamping)
 * - KaTeX Auto-Render Initialization
 */

(function () {
  'use strict';

  /* ========================================================================
     1. Persistent 4-Theme Engine (Obsidian · Daylight · 2077 · Modern Warfare)
     ======================================================================== */
  const THEME_KEY = 'jdn-theme';
  const THEMES = ['dark', 'light', 'cyberpunk', 'mw'];
  const MW_RETICLE_SVG =
    '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">' +
      '<circle cx="8" cy="8" r="5" />' +
      '<line x1="8" y1="1.2" x2="8" y2="4.2" />' +
      '<line x1="8" y1="11.8" x2="8" y2="14.8" />' +
      '<line x1="1.2" y1="8" x2="4.2" y2="8" />' +
      '<line x1="11.8" y1="8" x2="14.8" y2="8" />' +
      '<circle cx="8" cy="8" r="1" fill="currentColor" stroke="none" />' +
    '</svg>';
  const THEME_META = {
    dark:      { idx: 0, icon: '🌙',           label: 'Obsidian Dark',          toast: '// OBSIDIAN DARK' },
    light:     { idx: 1, icon: '☀️',           label: 'Daylight Light',         toast: '// DAYLIGHT MODE' },
    cyberpunk: { idx: 2, icon: '⚡',           label: 'Night City 2077',        toast: '// NETLINK: NIGHT CITY 2077' },
    mw:        { idx: 3, icon: MW_RETICLE_SVG, label: 'Modern Warfare (TF-141)', toast: '// BRAVO SIX, GOING DARK · TF-141' }
  };

  let hudToastEl = null;
  let hudToastTimer = null;

  function resolveTheme(theme) {
    return THEMES.indexOf(theme) >= 0 ? theme : 'dark';
  }

  function showThemeToast(theme) {
    if (!document.body) return;
    if (!hudToastEl) {
      hudToastEl = document.createElement('div');
      hudToastEl.className = 'theme-hud-toast';
      hudToastEl.setAttribute('role', 'status');
      hudToastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(hudToastEl);
    }
    hudToastEl.textContent = THEME_META[theme].toast;
    hudToastEl.setAttribute('data-toast-theme', theme);
    hudToastEl.classList.add('is-visible');
    if (hudToastTimer) window.clearTimeout(hudToastTimer);
    hudToastTimer = window.setTimeout(() => {
      if (hudToastEl) hudToastEl.classList.remove('is-visible');
    }, 1400);
  }

  function triggerCyberGlitch() {
    if (!document.body) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const fx = document.createElement('div');
    fx.className = 'cyber-glitch-flash';
    document.body.appendChild(fx);
    window.setTimeout(() => {
      if (fx.parentNode) fx.parentNode.removeChild(fx);
    }, 340);
  }

  function triggerMwNvg() {
    if (!document.body) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const fx = document.createElement('div');
    fx.className = 'mw-nvg-flash';
    document.body.appendChild(fx);
    window.setTimeout(() => {
      if (fx.parentNode) fx.parentNode.removeChild(fx);
    }, 380);
  }

  function commitThemeDOM(resolved) {
    document.documentElement.setAttribute('data-theme', resolved);
    try {
      localStorage.setItem(THEME_KEY, resolved);
    } catch (_) {}

    const idx = THEME_META[resolved].idx;
    document.querySelectorAll('.theme-switcher[data-theme-toggle]').forEach((sw) => {
      sw.setAttribute('data-active-idx', String(idx));
      sw.querySelectorAll('[data-theme-pick]').forEach((btn) => {
        const active = btn.getAttribute('data-theme-pick') === resolved;
        btn.setAttribute('aria-checked', active ? 'true' : 'false');
      });
    });

    window.dispatchEvent(new CustomEvent('jdn-theme-change', { detail: { theme: resolved } }));
  }

  function applyTheme(theme, opts) {
    const resolved = resolveTheme(theme);
    const options = opts || {};
    const prev = resolveTheme(document.documentElement.getAttribute('data-theme') || 'dark');
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (options.interactive) {
      const tx = typeof options.x === 'number' ? options.x + 'px' : '50vw';
      const ty = typeof options.y === 'number' ? options.y + 'px' : '36px';
      document.documentElement.style.setProperty('--tx', tx);
      document.documentElement.style.setProperty('--ty', ty);
    }

    if (options.interactive && !reduced && typeof document.startViewTransition === 'function' && resolved !== prev) {
      document.startViewTransition(() => {
        commitThemeDOM(resolved);
      });
    } else {
      commitThemeDOM(resolved);
    }

    if (options.interactive) {
      if (resolved === 'cyberpunk' && prev !== 'cyberpunk') triggerCyberGlitch();
      if (resolved === 'mw' && prev !== 'mw') triggerMwNvg();
      showThemeToast(resolved);
    }
  }

  function cycleTheme(coords) {
    const cur = resolveTheme(document.documentElement.getAttribute('data-theme') || 'dark');
    const next = THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length];
    applyTheme(next, { interactive: true, x: coords && coords.x, y: coords && coords.y });
  }

  function initThemeToggle() {
    let saved = 'dark';
    try {
      saved = localStorage.getItem(THEME_KEY) || 'dark';
    } catch (_) {}

    document.querySelectorAll('[data-theme-toggle]').forEach((el) => {
      const switcher = document.createElement('div');
      switcher.className = 'theme-switcher';
      switcher.setAttribute('data-theme-toggle', '');
      switcher.setAttribute('role', 'radiogroup');
      switcher.setAttribute('aria-label', 'Color theme');
      switcher.innerHTML =
        '<span class="theme-thumb" aria-hidden="true"></span>' +
        THEMES.map((t) =>
          '<button type="button" class="theme-pick-btn" data-theme-pick="' + t + '" role="radio" aria-checked="false" aria-label="Switch to ' + THEME_META[t].label + '" title="' + THEME_META[t].label + ' (Alt+T)">' +
            '<span aria-hidden="true">' + THEME_META[t].icon + '</span>' +
          '</button>'
        ).join('');

      if (el.parentNode) el.parentNode.replaceChild(switcher, el);

      switcher.querySelectorAll('[data-theme-pick]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          const picked = btn.getAttribute('data-theme-pick');
          const cur = resolveTheme(document.documentElement.getAttribute('data-theme') || 'dark');
          const rect = btn.getBoundingClientRect();
          const x = e.clientX || (rect.left + rect.width / 2);
          const y = e.clientY || (rect.top + rect.height / 2);
          if (picked === cur) {
            cycleTheme({ x, y });
          } else {
            applyTheme(picked, { interactive: true, x, y });
          }
        });
      });
    });

    applyTheme(saved, { interactive: false });

    document.addEventListener('keydown', (e) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 't') {
        const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select' || (document.activeElement && document.activeElement.isContentEditable)) {
          return;
        }
        e.preventDefault();
        cycleTheme();
      }
    });
  }

  /* ========================================================================
     2. Global Ctrl+K Search Modal (All 27 Chapters & Papers)
     ======================================================================== */
  const CHAPTER_INDEX = [
    // Unit 1
    { title: 'Meta-Learning Foundations: Few/One/Zero-Shot, Matching & Prototypical Networks', unit: 'Unit 01 · Ch 1.1', path: 'unit1/01-meta-learning-foundations.html', status: 'live', tags: 'meta-learning prototypical matching bregman few-shot one-shot zero-shot' },
    { title: 'MAML Bi-Level Optimization, Meta-RL & Domain Generalization', unit: 'Unit 01 · Ch 1.2', path: 'unit1/02-maml-and-meta-rl.html', status: 'live', tags: 'maml fomaml reptile hessian bi-level meta-rl mldg' },
    { title: 'NAS (DARTS), HPO & Modern Frontier: ICL, TTT & LoRA/PEFT', unit: 'Unit 01 · Ch 1.3', path: 'unit1/03-nas-hpo-and-modern-icl.html', status: 'live', tags: 'nas darts hpo bayesian hyperband icl ttt lora peft frontier' },
    // Unit 2 (9-Lesson Slow-Tutor Track)
    { title: 'Self-Attention & Q, K, V From Ground Zero', unit: 'Unit 02 · Lesson 2.1', path: 'unit2/01-attention-from-scratch.html', status: 'live', tags: 'self-attention qkv query key value dot product stable softmax scaling score normalize mix' },
    { title: 'Multi-Head Attention & Positional Encoding', unit: 'Unit 02 · Lesson 2.2', path: 'unit2/02-multi-head-and-positional-encoding.html', status: 'live', tags: 'multi-head attention view transpose positional encoding sinusoidal binary counter relative bias toeplitz rope permutation equivariance' },
    { title: 'Inside the Transformer Block & Encoder', unit: 'Unit 02 · Lesson 2.3', path: 'unit2/03-transformer-block-and-encoder.html', status: 'live', tags: 'embeddings sqrt scaling layernorm batchnorm residuals pre-ln post-ln position-wise ffn relu padding mask pad encoder block' },
    { title: 'Decoder, Causal Mask, Cross-Attention, Loss & KV Cache', unit: 'Unit 02 · Lesson 2.4', path: 'unit2/04-decoder-cross-attention-and-kv-cache.html', status: 'live', tags: 'decoder teacher forcing causal mask cross-attention logits cross-entropy gradient kv-cache staircase tiny transformer reverse walkthrough' },
    { title: 'Pretraining, Three Families & The Modern Block', unit: 'Unit 02 · Lesson 2.5', path: 'unit2/05-pretraining-and-modern-block.html', status: 'live', tags: 'bpe byte-pair encoding subword pretraining bert mlm gpt causal lm t5 span corruption sft pre-ln residual stream rmsnorm sigmoid gelu silu swiglu tied embeddings' },
    { title: 'Long Contexts & Efficient Attention (RoPE, ALiBi, GQA, Flash, MLA)', unit: 'Unit 02 · Lesson 2.6', path: 'unit2/06-long-context-and-efficient-attention.html', status: 'live', tags: 'rope multi-frequency alibi position interpolation ntk yarn gqa mqa hbm sram online softmax flashattention sliding window receptive field mla deepseek matrix absorption decoupled rope' },
    { title: 'Vision Transformers (ViT) & Fine-Tuning', unit: 'Unit 02 · Lesson 2.7', path: 'unit2/07-vision-transformers.html', status: 'live', tags: 'vit vision transformer patchify patch embedding conv2d cls token mean pooling 2d bicubic interpolation inductive bias cnn linear probing fine-tuning tiny vit' },
    { title: 'Vision-Language Models (VLMs): CLIP & Generative Connectors', unit: 'Unit 02 · Lesson 2.8', path: 'unit2/08-vision-language-models.html', status: 'live', tags: 'vlm clip dual encoder cosine similarity zero-shot infonce mlp projector visual prefix llava gated cross-attention flamingo learned queries resampler blip2 anyres tiling 2x2 spatial token merge' },
    { title: 'Beyond Dense Transformers: Sparse MoE & Mamba', unit: 'Unit 02 · Lesson 2.9', path: 'unit2/09-moe-and-mamba-frontier.html', status: 'live', tags: 'moe sparse mixture of experts top-k router collapse load-balancing switch mixtral deepseek shared expert mamba ssm selective state space zoh parallel scan hybrid jamba' },
    // Unit 3
    { title: 'GAN Theory & Math: Minimax Game, D*(x) Proof & Jensen–Shannon Divergence', unit: 'Unit 03 · Ch 3.1', path: 'unit3/01-gan-theory-and-math.html', status: 'planned', tags: 'gan minimax jensen-shannon divergence mode collapse' },
    { title: 'The GAN Zoo & Evaluation Metrics: StyleGAN, CycleGAN, IS & FID', unit: 'Unit 03 · Ch 3.2', path: 'unit3/02-gan-zoo-and-metrics.html', status: 'planned', tags: 'dcgan cgan infogan cyclegan stylegan biggan fid is' },
    { title: 'Modern Frontier: WGAN-GP, DDPM, Score Matching & Flow Matching', unit: 'Unit 03 · Ch 3.3', path: 'unit3/03-diffusion-and-flow-matching.html', status: 'planned', tags: 'wgan ddpm diffusion score matching flow matching rectified flows frontier' },
    // Unit 4
    { title: 'Graph Embeddings & Spectral Graph Theory', unit: 'Unit 04 · Ch 4.1', path: 'unit4/01-graph-embeddings-and-spectral.html', status: 'planned', tags: 'graph deepwalk node2vec laplacian spectral fourier' },
    { title: 'GNN Architectures: Message Passing, GCN, GAT, GraphSAGE & DiffPool', unit: 'Unit 04 · Ch 4.2', path: 'unit4/02-gnn-architectures.html', status: 'planned', tags: 'gnn gcn gat graphsage diffpool graphrnn message passing' },
    { title: 'Modern Frontier: 1-WL Expressivity, Graph Transformers & GraphRAG', unit: 'Unit 04 · Ch 4.3', path: 'unit4/03-graph-transformers-and-wl.html', status: 'planned', tags: '1-wl gin graph transformer graphrag frontier' },
    // Unit 5
    { title: 'Post-Hoc XAI Math: Permutation Importance, PDPs, LIME & SHAP Axioms', unit: 'Unit 05 · Ch 5.1', path: 'unit5/01-post-hoc-xai-math.html', status: 'planned', tags: 'xai lime shap shapley pdp permutation importance' },
    { title: 'Vision, NLP & Concept Interpretability: Grad-CAM, Attention & TCAV', unit: 'Unit 05 · Ch 5.2', path: 'unit5/02-vision-nlp-and-tcav.html', status: 'planned', tags: 'saliency grad-cam tcav nlp interpretability' },
    { title: 'Modern Frontier: Mechanistic Interpretability, Superposition & SAEs', unit: 'Unit 05 · Ch 5.3', path: 'unit5/03-mechanistic-interpretability.html', status: 'planned', tags: 'mechanistic circuits superposition sae sparse autoencoder patching frontier' },
    // Special Unit A
    { title: 'Neural Language Models & Word Embeddings (N-Grams, Bengio 2003, Word2Vec, GloVe)', unit: 'Track A · Ch 01', path: 'special-foundations/01-neural-language-models-and-embeddings.html', status: 'live', tags: 'n-gram bengio word2vec skip-gram cbow glove pmi negative sampling embeddings' },
    { title: 'Vanilla RNNs, BPTT & Vanishing/Exploding Gradients', unit: 'Track A · Ch 02', path: 'special-foundations/02-rnns-and-bptt.html', status: 'live', tags: 'rnn bptt jacobian vanishing exploding gradient clipping truncated' },
    { title: 'LSTMs & GRUs: The Cell-State Gradient Highway', unit: 'Track A · Ch 03', path: 'special-foundations/03-lstms-and-grus.html', status: 'live', tags: 'lstm gru gates cell state highway forget input output update reset hadamard' },
    { title: 'Seq2Seq & Classical Attention (Bahdanau & Luong)', unit: 'Track A · Ch 04', path: 'special-foundations/04-seq2seq-and-classical-attention.html', status: 'live', tags: 'seq2seq bahdanau luong classical attention alignment beam search teacher forcing exposure bias' },
    { title: 'Transformers: From Scratch to Full Depth (Capstone Monograph)', unit: 'Track A · Ch 05', path: 'special-foundations/05-transformers-from-scratch-to-full-depth.html', status: 'live', tags: 'transformers monograph from scratch bpe tokenization residual stream qk ov circuits pre-ln rmsnorm swiglu perplexity 6nd flops kv-cache prefill decode sampling top-p nucleus' },
    // Special Unit B
    { title: 'Attention Is All You Need (Vaswani et al., 2017)', unit: 'Track B · Paper 01', path: 'special-papers/01-attention-is-all-you-need.html', status: 'live', tags: 'vaswani 2017 transformer scaled dot-product multi-head noam table 1 table 3' },
    { title: 'Deep Residual Learning (ResNet — He et al., 2015)', unit: 'Track B · Paper 02', path: 'special-papers/02-deep-residual-learning-resnet.html', status: 'planned', tags: 'he 2015 resnet residual skip connection' },
    { title: 'Generative Adversarial Nets (Goodfellow et al., 2014)', unit: 'Track B · Paper 03', path: 'special-papers/03-generative-adversarial-nets.html', status: 'planned', tags: 'goodfellow 2014 gan minimax paper' },
    { title: 'Model-Agnostic Meta-Learning (MAML — Finn et al., 2017)', unit: 'Track B · Paper 04', path: 'special-papers/04-maml-paper-dissection.html', status: 'planned', tags: 'finn 2017 maml paper' },
    { title: 'Semi-Supervised GCN (Kipf & Welling, 2017)', unit: 'Track B · Paper 05', path: 'special-papers/05-gcn-kipf-welling.html', status: 'planned', tags: 'kipf welling 2017 gcn chebyshev' },
    { title: 'Denoising Diffusion Probabilistic Models (DDPM — Ho et al., 2020)', unit: 'Track B · Paper 06', path: 'special-papers/06-ddpm-diffusion-paper.html', status: 'planned', tags: 'ho 2020 ddpm diffusion elbo' },
    { title: 'LoRA: Low-Rank Adaptation of LLMs (Hu et al., 2021)', unit: 'Track B · Paper 07', path: 'special-papers/07-lora-low-rank-adaptation.html', status: 'planned', tags: 'hu 2021 lora low-rank peft' },
    { title: 'Language Models are Few-Shot Learners (GPT-3 — Brown et al., 2020)', unit: 'Track B · Paper 08', path: 'special-papers/08-gpt3-few-shot-learners.html', status: 'live', tags: 'brown 2020 gpt-3 few-shot in-context scaling laws chinchilla contamination' },
    { title: 'An Image is Worth 16×16 Words (ViT — Dosovitskiy et al., 2021)', unit: 'Track B · Paper 09', path: 'special-papers/09-vit-an-image-is-worth-16x16-words.html', status: 'planned', tags: 'dosovitskiy 2021 vit vision transformer patch embedding inductive bias iclr' },
    { title: 'Training Compute-Optimal LLMs (Chinchilla — Hoffmann et al., 2022)', unit: 'Track B · Paper 10', path: 'special-papers/10-chinchilla-compute-optimal-llms.html', status: 'planned', tags: 'hoffmann 2022 chinchilla compute-optimal scaling laws isoflop 20 tokens per parameter' },
    { title: 'FlashAttention: Fast and Memory-Efficient Exact Attention (Dao et al., 2022)', unit: 'Track B · Paper 11', path: 'special-papers/11-flashattention-io-aware.html', status: 'planned', tags: 'dao 2022 flashattention io-aware sram hbm tiling online softmax neurips' },
    { title: 'Toy Models of Superposition (Elhage et al., 2022)', unit: 'Track B · Paper 12', path: 'special-papers/12-toy-models-of-superposition.html', status: 'planned', tags: 'elhage 2022 anthropic superposition polysemanticity mechanistic interpretability sparsity' },
    { title: 'Flow Matching for Generative Modeling (Lipman et al., 2023)', unit: 'Track B · Paper 13', path: 'special-papers/13-flow-matching-generative-modeling.html', status: 'planned', tags: 'lipman 2023 flow matching continuous normalizing flows cnf optimal transport rectified flow iclr' },
    { title: 'Direct Preference Optimization (DPO — Rafailov et al., 2023)', unit: 'Track B · Paper 14', path: 'special-papers/14-dpo-direct-preference-optimization.html', status: 'planned', tags: 'rafailov 2023 dpo direct preference optimization rlhf bradley-terry kl alignment neurips' },
    { title: 'Mamba: Linear-Time Sequence Modeling with Selective State Spaces (Gu & Dao, 2023)', unit: 'Track B · Paper 15', path: 'special-papers/15-mamba-selective-state-spaces.html', status: 'planned', tags: 'gu dao 2023 mamba ssm state space model selective scan linear time hardware aware' },
    { title: 'DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via RL (DeepSeek-AI, 2025)', unit: 'Track B · Paper 16', path: 'special-papers/16-deepseek-r1-reasoning-rl.html', status: 'planned', tags: 'deepseek r1 2025 nature grpo reinforcement learning reasoning chain of thought aha moment' },
    // Deep Reinforcement Learning (CAI601C — 5 Units, 15 Slow-Tutor Lessons)
    { title: 'RL Foundations & Core Loop (Agent, Environment, Reward, Return)', unit: 'DRL · Unit 01 · Lesson 1.1', path: 'drl-unit1/01-rl-foundations-and-components.html', status: 'planned', tags: 'drl cai601c rl reinforcement learning agent environment state action reward return episodic continuing' },
    { title: 'The Multi-Armed Bandit Problem (Action-Value, Incremental Updates, Regret)', unit: 'DRL · Unit 01 · Lesson 1.2', path: 'drl-unit1/02-multi-armed-bandits.html', status: 'planned', tags: 'drl cai601c multi-armed bandit mab action value incremental sample average nonstationary regret' },
    { title: 'MDPs, Markov Property, Dynamics & Returns (Delivery Drone)', unit: 'DRL · Unit 1.5 · Lesson 1.5.1', path: 'drl-unit1-5/01-mdps-dynamics-and-returns.html', status: 'live', tags: 'drl cai601c sir bridge mdp markov property delivery drone dynamics marginalization sum rule policy deterministic stochastic discounted return recursive bound' },
    { title: 'Value Functions, Bellman Equations & Optimality', unit: 'DRL · Unit 1.5 · Lesson 1.5.2', path: 'drl-unit1-5/02-values-and-bellman-equations.html', status: 'live', tags: 'drl cai601c sir bridge value function v pi q pi bellman expectation optimality matrix policy evaluation partial ordering delivery drone' },
    { title: 'The k-Armed Bandit, Regret & Incremental Estimates', unit: 'DRL · Unit 1.5 · Lesson 1.5.3', path: 'drl-unit1-5/03-bandits-regret-and-estimates.html', status: 'live', tags: 'drl cai601c sir bridge k-armed bandit drone town gap regret explore-then-commit incremental mean sample average constant alpha nonstationary drift' },
    { title: 'Exploration Strategies (Random, Greedy, ε-Greedy, Softmax, UCB) & MDP Bridge', unit: 'DRL · Unit 1.5 · Lesson 1.5.4', path: 'drl-unit1-5/04-exploration-strategies-and-mdp-bridge.html', status: 'live', tags: 'drl cai601c sir bridge exploration exploitation greedy lock-in optimistic epsilon-greedy softmax boltzmann temperature hoeffding ucb fixed reward tape mdp bridge' },
    { title: 'CH 0 · The Maths You Need, and Nothing More (Symbols, Probability, Matrices & Big-O)', unit: 'DRL · Unit 02 · Workbook Ch 0', path: 'drl-unit2/workbook.html#ch0', status: 'live', tags: 'drl cai601c workbook maths sets probability expectation geometric series matrices big-o warm-up' },
    { title: 'CH 1 · MDPs: The World, the Player & the Score (Drone MDP, Markov Property, Return)', unit: 'DRL · Unit 02 · Workbook Ch 1', path: 'drl-unit2/workbook.html#ch1', status: 'live', tags: 'drl cai601c workbook mdp markov decision process property drone agent environment policy return discount gamma' },
    { title: 'CH 2 · Value Functions & The Bellman Equations (Full Derivation, Matrix Solution & Optimality)', unit: 'DRL · Unit 02 · Workbook Ch 2', path: 'drl-unit2/workbook.html#ch2', status: 'live', tags: 'drl cai601c workbook value function v q bellman expectation optimality derivation matrix solution drone' },
    { title: 'CH 3 · Dynamic Programming & Policy Evaluation (Banach Contraction, Sweeps & Gridworld)', unit: 'DRL · Unit 02 · Workbook Ch 3', path: 'drl-unit2/workbook.html#ch3', status: 'live', tags: 'drl cai601c workbook dynamic programming policy evaluation banach contraction sync in-place sweeps gridworld' },
    { title: 'CH 4 · Policy Improvement & Policy Iteration (One-Step Lookahead & Chai Stall Solved by Hand)', unit: 'DRL · Unit 02 · Workbook Ch 4', path: 'drl-unit2/workbook.html#ch4', status: 'live', tags: 'drl cai601c workbook policy improvement theorem policy iteration lookahead chai stall practice world' },
    { title: 'CH 5 · Value Iteration, GPI & Limits of DP (Error Bounds, Formula Sheet & 2 Mock Papers)', unit: 'DRL · Unit 02 · Workbook Ch 5', path: 'drl-unit2/workbook.html#ch5', status: 'live', tags: 'drl cai601c workbook value iteration gpi generalized policy iteration error bounds limits of dp formula sheet mock papers' },
    { title: 'Exploration vs. Exploitation (Random, Greedy, ε-Greedy, Softmax, UCB)', unit: 'DRL · Unit 03 · Lesson 3.1', path: 'drl-unit3/01-exploration-exploitation-strategies.html', status: 'planned', tags: 'drl cai601c exploration exploitation greedy epsilon-greedy decaying softmax boltzmann ucb upper confidence bound' },
    { title: 'Monte Carlo Policy Evaluation (First-Visit & Every-Visit MC)', unit: 'DRL · Unit 03 · Lesson 3.2', path: 'drl-unit3/02-monte-carlo-prediction.html', status: 'planned', tags: 'drl cai601c monte carlo prediction policy evaluation first-visit every-visit model-free episodic' },
    { title: 'Monte Carlo Control & Exploring Starts (On-Policy ε-Soft MC)', unit: 'DRL · Unit 03 · Lesson 3.3', path: 'drl-unit3/03-monte-carlo-control.html', status: 'planned', tags: 'drl cai601c monte carlo control exploring starts epsilon-soft on-policy gpi' },
    { title: 'Temporal Difference Learning & Bootstrapping (TD(0) vs. MC)', unit: 'DRL · Unit 04 · Lesson 4.1', path: 'drl-unit4/01-td-learning-and-bootstrapping.html', status: 'planned', tags: 'drl cai601c temporal difference td0 bootstrapping td error delta bias variance online' },
    { title: 'SARSA vs. Q-Learning (On-Policy vs. Off-Policy TD Control)', unit: 'DRL · Unit 04 · Lesson 4.2', path: 'drl-unit4/02-sarsa-and-q-learning.html', status: 'planned', tags: 'drl cai601c sarsa q-learning on-policy off-policy cliff walking maximization bias' },
    { title: 'n-Step TD Methods (Unifying TD(0) and Monte Carlo)', unit: 'DRL · Unit 04 · Lesson 4.3', path: 'drl-unit4/03-n-step-td-methods.html', status: 'planned', tags: 'drl cai601c n-step td return sarsa bootstrapping spectrum' },
    { title: 'Function Approximation & Linear Value Methods (Semi-Gradient TD)', unit: 'DRL · Unit 05 · Lesson 5.1', path: 'drl-unit5/01-function-approximation.html', status: 'planned', tags: 'drl cai601c function approximation linear value semi-gradient td deadly triad features' },
    { title: 'Deep Q-Networks (DQN: Experience Replay & Target Networks)', unit: 'DRL · Unit 05 · Lesson 5.2', path: 'drl-unit5/02-deep-q-networks-dqn.html', status: 'planned', tags: 'drl cai601c dqn deep q-network experience replay buffer target network atari' },
    { title: 'Double DQN (DDQN) & Dueling DQN', unit: 'DRL · Unit 05 · Lesson 5.3', path: 'drl-unit5/03-ddqn-and-dueling-dqn.html', status: 'planned', tags: 'drl cai601c double dqn ddqn overestimation bias dueling dqn value advantage stream' },
    { title: 'Policy Gradient & Actor-Critic Methods (REINFORCE, Baseline, A2C)', unit: 'DRL · Unit 05 · Lesson 5.4', path: 'drl-unit5/04-policy-gradients-and-actor-critic.html', status: 'planned', tags: 'drl cai601c policy gradient reinforce log-derivative trick baseline actor-critic advantage a2c' }
  ];

  function initGlobalSearch() {
    const rootPrefix = (document.body && document.body.getAttribute('data-root')) || './';

    const backdrop = document.createElement('div');
    backdrop.className = 'search-modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', 'Search Jafar\'s Deep Notes');
    backdrop.innerHTML =
      '<div class="search-modal">' +
        '<div class="search-modal-header">' +
          '<span aria-hidden="true">🔍</span>' +
          '<input type="search" class="search-modal-input" placeholder="Search 64 lessons & papers across ADL, Deep RL & Special Units (e.g., Drone, Bellman, RoPE, DQN)..." autocomplete="off" />' +
          '<button type="button" class="search-modal-close">ESC</button>' +
        '</div>' +
        '<div class="search-modal-results"></div>' +
      '</div>';
    document.body.appendChild(backdrop);

    const input = backdrop.querySelector('.search-modal-input');
    const resultsEl = backdrop.querySelector('.search-modal-results');
    const closeBtn = backdrop.querySelector('.search-modal-close');

    const THEME_COMMANDS = [
      { theme: 'dark',      title: '🌙 Switch Theme: Obsidian Dark',           meta: 'Theme Action · Alt+T', tags: 'theme dark obsidian mode switch appearance' },
      { theme: 'light',     title: '☀️ Switch Theme: Daylight Light',          meta: 'Theme Action · Alt+T', tags: 'theme light daylight bright mode switch appearance' },
      { theme: 'cyberpunk', title: '⚡ Switch Theme: Night City 2077',         meta: 'Theme Action · Alt+T', tags: 'theme cyberpunk 2077 neon night city yellow cyan mode switch appearance' },
      { theme: 'mw',        title: '◎ Switch Theme: Modern Warfare (TF-141)', meta: 'Theme Action · Alt+T', tags: 'theme cod call of duty modern warfare mw tactical nvg 141 bravo six green mode switch appearance' }
    ];

    function renderResults(q) {
      const query = (q || '').trim().toLowerCase();
      const matches = CHAPTER_INDEX.filter((item) => {
        if (!query) return true;
        return (item.title + ' ' + item.unit + ' ' + item.tags).toLowerCase().includes(query);
      });
      const themeMatches = THEME_COMMANDS.filter((cmd) => {
        if (!query) return true;
        return (cmd.title + ' ' + cmd.meta + ' ' + cmd.tags).toLowerCase().includes(query);
      });

      if (matches.length === 0 && themeMatches.length === 0) {
        resultsEl.innerHTML = '<div style="padding:1.25rem;text-align:center;color:var(--ink-muted);font-size:0.9rem;">No matching chapters, papers, or actions found.</div>';
        return;
      }

      const chapterHtml = matches.map((item) => {
        const badge = '<span class="search-result-badge ' + item.status + '">' + item.status + '</span>';
        const inner =
          '<div>' +
            '<span class="search-result-title">' + item.title + '</span>' +
            '<span class="search-result-meta">' + item.unit + '</span>' +
          '</div>' + badge;
        if (item.status === 'live') {
          return '<a class="search-result-item" href="' + rootPrefix + item.path + '">' + inner + '</a>';
        }
        return '<div class="search-result-item is-planned">' + inner + '</div>';
      }).join('');

      const curTheme = resolveTheme(document.documentElement.getAttribute('data-theme') || 'dark');
      const themeHtml = themeMatches.map((cmd) => {
        const isActive = cmd.theme === curTheme;
        const badge = '<span class="search-result-badge ' + (isActive ? 'live' : 'planned') + '">' + (isActive ? 'active' : 'theme') + '</span>';
        return '<button type="button" class="search-result-item" data-cmd-theme="' + cmd.theme + '" style="width:100%;text-align:left;background:transparent;cursor:pointer;font-family:inherit;">' +
          '<div>' +
            '<span class="search-result-title">' + cmd.title + '</span>' +
            '<span class="search-result-meta">' + cmd.meta + '</span>' +
          '</div>' + badge +
        '</button>';
      }).join('');

      resultsEl.innerHTML = chapterHtml + themeHtml;

      resultsEl.querySelectorAll('[data-cmd-theme]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          const picked = btn.getAttribute('data-cmd-theme');
          closeModal();
          applyTheme(picked, { interactive: true, x: e.clientX || window.innerWidth / 2, y: e.clientY || 60 });
        });
      });
    }

    function openModal() {
      backdrop.classList.add('is-open');
      renderResults(input.value);
      window.setTimeout(() => input.focus(), 20);
    }

    function closeModal() {
      backdrop.classList.remove('is-open');
    }

    document.querySelectorAll('[data-search-trigger]').forEach((btn) => {
      btn.addEventListener('click', openModal);
    });
    closeBtn.addEventListener('click', closeModal);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal();
    });
    input.addEventListener('input', () => renderResults(input.value));

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (backdrop.classList.contains('is-open')) closeModal();
        else openModal();
      } else if (e.key === 'Escape' && backdrop.classList.contains('is-open')) {
        closeModal();
      }
    });
  }

  /* ========================================================================
     3. Live Study Timer
     ======================================================================== */
  const TIMER_STORAGE_KEY = 'cai602c_study_timer_seconds';

  function formatDuration(totalSeconds) {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return hrs > 0 ? pad(hrs) + ':' + pad(mins) + ':' + pad(secs) : pad(mins) + ':' + pad(secs);
  }

  function initStudyTimer() {
    const widget = document.querySelector('[data-study-timer]');
    if (!widget) return;

    const displayEl = widget.querySelector('[data-timer-display]');
    const toggleBtn = widget.querySelector('[data-timer-toggle]');
    const resetBtn = widget.querySelector('[data-timer-reset]');

    let elapsedSeconds = parseInt(sessionStorage.getItem(TIMER_STORAGE_KEY) || '0', 10);
    if (Number.isNaN(elapsedSeconds) || elapsedSeconds < 0) elapsedSeconds = 0;

    let isRunning = true;
    let pausedByVisibility = false;
    let intervalId = null;

    function render() {
      if (displayEl) displayEl.textContent = formatDuration(elapsedSeconds);
      widget.classList.toggle('is-paused', !isRunning);
      if (toggleBtn) {
        toggleBtn.textContent = isRunning ? 'Pause' : 'Resume';
        toggleBtn.setAttribute('aria-pressed', String(!isRunning));
      }
    }

    function startTicking() {
      if (intervalId !== null) return;
      intervalId = window.setInterval(() => {
        elapsedSeconds += 1;
        sessionStorage.setItem(TIMER_STORAGE_KEY, String(elapsedSeconds));
        render();
      }, 1000);
    }

    function stopTicking() {
      if (intervalId !== null) {
        window.clearInterval(intervalId);
        intervalId = null;
      }
    }

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        pausedByVisibility = false;
        isRunning = !isRunning;
        if (isRunning) startTicking();
        else stopTicking();
        render();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        elapsedSeconds = 0;
        sessionStorage.setItem(TIMER_STORAGE_KEY, '0');
        render();
      });
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (isRunning) {
          pausedByVisibility = true;
          isRunning = false;
          stopTicking();
          render();
        }
      } else if (pausedByVisibility) {
        pausedByVisibility = false;
        isRunning = true;
        startTicking();
        render();
      }
    });

    if (!document.hidden) startTicking();
    else { isRunning = false; pausedByVisibility = true; }
    render();
  }

  /* ========================================================================
     4. Reading Progress Bar
     ======================================================================== */
  function initReadingProgress() {
    const bar = document.querySelector('[data-reading-progress]');
    if (!bar) return;

    let ticking = false;
    function updateProgress() {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      bar.style.width = pct.toFixed(2) + '%';
      ticking = false;
    }

    window.addEventListener('scroll', () => {
      if (!ticking) {
        window.requestAnimationFrame(updateProgress);
        ticking = true;
      }
    }, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
    updateProgress();
  }

  /* ========================================================================
     5. Copy-Code Buttons
     ======================================================================== */
  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }

  function initCopyButtons() {
    document.querySelectorAll('.copy-code-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const block = btn.closest('.code-block');
        const codeEl = block ? block.querySelector('pre code') : null;
        if (!codeEl) return;
        try {
          await copyText(codeEl.textContent || '');
          const orig = btn.textContent;
          btn.textContent = 'Copied ✓';
          window.setTimeout(() => { btn.textContent = orig; }, 1600);
        } catch (_) {
          btn.textContent = 'Failed';
        }
      });
    });
  }

  /* ========================================================================
     6. Active TOC Scroll Spy
     ======================================================================== */
  function initTocScrollSpy() {
    const links = Array.from(document.querySelectorAll('.toc-list a[href^="#"]'));
    if (links.length === 0) return;

    const pairs = links
      .map((a) => ({ link: a, el: document.getElementById(a.getAttribute('href').slice(1)) }))
      .filter((p) => p.el);
    if (pairs.length === 0) return;

    function updateActive() {
      const y = window.scrollY + 130;
      let current = pairs[0];
      for (const p of pairs) {
        if (p.el.offsetTop <= y) current = p;
      }
      pairs.forEach((p) => p.link.classList.toggle('active', p === current));
    }

    window.addEventListener('scroll', updateActive, { passive: true });
    updateActive();
  }

  /* ========================================================================
     7. Interactive Glossary Tooltips (Viewport-Clamped)
     ======================================================================== */
  function initGlossaryTooltips() {
    const terms = Array.from(document.querySelectorAll('.glossary-term[data-def]'));
    if (terms.length === 0) return;

    const pop = document.createElement('div');
    pop.className = 'glossary-popover';
    pop.setAttribute('role', 'tooltip');
    document.body.appendChild(pop);

    let activeTerm = null;

    function show(term) {
      activeTerm = term;
      pop.innerHTML =
        '<span class="glossary-popover-title">' + term.textContent.trim() + '</span>' +
        '<span>' + term.getAttribute('data-def') + '</span>';
      pop.classList.add('is-visible');

      const rect = term.getBoundingClientRect();
      const popRect = pop.getBoundingClientRect();
      let left = rect.left + rect.width / 2 - popRect.width / 2;
      left = Math.max(12, Math.min(window.innerWidth - popRect.width - 12, left));
      let top = rect.top - popRect.height - 10;
      if (top < 12) top = rect.bottom + 10;

      pop.style.left = left + 'px';
      pop.style.top = top + 'px';
    }

    function hide() {
      activeTerm = null;
      pop.classList.remove('is-visible');
    }

    terms.forEach((t) => {
      t.setAttribute('tabindex', '0');
      t.addEventListener('mouseenter', () => show(t));
      t.addEventListener('mouseleave', hide);
      t.addEventListener('focus', () => show(t));
      t.addEventListener('blur', hide);
      t.addEventListener('click', (e) => {
        e.stopPropagation();
        if (activeTerm === t) hide();
        else show(t);
      });
    });

    document.addEventListener('click', hide);
    window.addEventListener('scroll', hide, { passive: true });
  }

  /* ========================================================================
     8. KaTeX Auto-Render Initialization
     ======================================================================== */
  function initKaTeX() {
    if (typeof window.renderMathInElement !== 'function') return;
    window.renderMathInElement(document.body, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '$', right: '$', display: false },
        { left: '\\(', right: '\\)', display: false },
        { left: '\\[', right: '\\]', display: true }
      ],
      throwOnError: false,
      strict: false
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();
    initGlobalSearch();
    initStudyTimer();
    initReadingProgress();
    initCopyButtons();
    initTocScrollSpy();
    initGlossaryTooltips();
    initKaTeX();
  });

  window.addEventListener('load', initKaTeX);
})();
