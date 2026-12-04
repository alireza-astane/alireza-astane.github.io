---
date: 2026-12-04 04:00:00 +0100
title: "Evolving bikes: a genetic algorithm on a batched physics engine"
subtitle: How a workshop project became a GPU-ready simulator in which 256 bikes race at once, and what evolution invented.
topic: Evolutionary computation
thumb: /assets/media/bike/best_bike.jpg
hero: /assets/media/bike/hero
hero_caption: "Champions of generations 1, 10, 30 and 97, each in its own lane on the same track."
repo: ictp-2024-genetic-bike
math: true
links:
  - { label: "Interactive player", url: "https://alireza-astane.github.io/ictp-2024-genetic-bike/player/" }
  - { label: "Docs site", url: "https://alireza-astane.github.io/ictp-2024-genetic-bike/" }
---

Give a computer a box of parts (four point masses, six springs, two motors) and no idea what a bike is. Let it build random contraptions, keep the ones that roll furthest over bumpy ground, and let those breed. A hundred generations later it has rediscovered big wheels, strong motors, soft suspension and a low centre of mass.

This started as a group project at the end of an ICTP workshop in Trieste (SMR 3696, 2024) with Milan Kočí, Aref Ghorbani and ikemmerer. We built a simulator, a genetic algorithm, visualisation, tests, CI and a Docker image. It worked, but the code was object-oriented and simulated one bike at a time, and it was too slow (and too buggy) to actually show evolution. Later I rebuilt the core from scratch around one idea: **simulate the entire population at once, as tensors.**

## The bike

Each bike has four point masses: two motorised wheels and two body nodes, joined by six damped springs. Its **28 genes** set where the nodes sit, how heavy they are, the wheel radii, the motor torques and the spring constants. The physics includes:

- springs damped along their axis;
- rigid, spinning wheels with moments of inertia;
- penalty-based ground contact and regularised Coulomb friction;
- DC-motor torque curves, with torque falling off with speed;
- procedurally generated terrain that gets rougher as you go.

Time stepping uses symplectic Euler, with stability bounds derived for the stiffest spring. The test suite checks the physics against analytic results: free fall, the period of a spring oscillation, energy conservation without damping, a bike coming to rest on flat ground. It also checks that the batched simulation gives exactly the same answer as simulating bikes one by one, and that CPU and CUDA agree.

## Thinking in tensors

The classic way to write this is a `Bike` object with an `update()` method, called in a loop over bikes and then a loop over time steps. Python loops are slow, and on a GPU they are hopeless.

Instead, every quantity becomes a tensor with the population as its leading dimension: positions `(P, 4, 2)`, spring constants `(P, 6)`, and so on. A single physics step updates **every bike on every track simultaneously** with a few dozen vectorised operations. The step is a pure function, so `torch.compile` can fuse it into efficient kernels (5–8× faster on a CPU), and the same code runs on CPU, CUDA or Apple MPS.

<ul class="numbers">
  <li><b>256 × 4</b><span>bikes × tracks simulated in a single batch</span></li>
  <li><b>15 000</b><span>compiled physics steps per 60 s run</span></li>
  <li><b>seconds</b><span>per generation on a laptop CPU</span></li>
</ul>

## Evolution

The optimiser is a real-coded **genetic algorithm**: tournament selection, simulated binary crossover (SBX), Gaussian mutation and elitism, behind an ask/tell interface so it is easy to swap for other optimisers. A random-search baseline with the same budget keeps it honest.

One subtlety turned out to matter a lot. **The dynamics are chaotic.** A bike that soars over one track can flip on the first bump of another that differs only slightly. Score genomes on a single track and evolution overfits that track's quirks. So every genome is scored on several tracks at once (cheap, because tracks are just another batch dimension), and champions are re-checked on held-out tracks they've never seen.

{% include video.html src="/assets/media/bike/first_vs_last" caption="The first generation's champion against an evolved one." %}

## Results

In the showcase run, the best bike improves from **132 m to 343 m** in 100 generations, and the population average from 12 m to 252 m. Across five independent trials the GA's best bike averages **288 ± 35 m**, against 200 ± 24 m for random search with the same budget. The difference in the *population* is far larger: 216 m against 12 m. Random search occasionally gets lucky; evolution makes the whole population good.

<div class="pair">
{% include figure.html src="/assets/media/bike/fitness.png" caption="Distance per generation: the champion and the population." %}
{% include figure.html src="/assets/media/bike/comparison.png" caption="GA against random search over five trials." %}
</div>

What did evolution invent? **Two large wheels, strong motors, a frame cut down almost to the minimum mass, soft suspension springs, and a centre of mass hanging below the axles**, which makes the bike hard to flip. Different seeds find different designs, and one trial got stuck in a local optimum. That is a good reminder that a GA is a search heuristic, not a guarantee.

{% include figure.html src="/assets/media/bike/champion_gallery.png" caption="Champion body plans across generations." wide=true %}

{% include video.html src="/assets/media/bike/best_bike" caption="The best bike (generation 97): its complete 60-second run, 332.6 m without a crash." %}

## Making it watchable

Evolution is much more convincing when you can see it. Beyond the animations, I exported the runs to a small **web player** in which champions from different generations race as ghosts on the same track, with the fitness curve underneath. [Try it here](https://alireza-astane.github.io/ictp-2024-genetic-bike/player/).

{% include video.html src="/assets/media/bike/player_dark" caption="The interactive web player: champions of generations 1, 37, 73 and 100 racing as ghosts." %}

## Engineering

The repository is a proper Python package with a command-line interface (`genetic-bike evolve | report | replay | generalize | benchmark`), a pytest suite with analytic physics checks, linting with ruff, both GitHub Actions and GitLab CI, and CPU and CUDA Docker images. The original workshop code is preserved untouched in `legacy/`, which makes a nice before-and-after.

<div class="callout"><p class="kicker">Try it</p>
<p><code>pip install -e ".[dev]"</code>, then <code>genetic-bike evolve --config configs/quick.yaml</code> for a one-minute run. The <a href="https://alireza-astane.github.io/ictp-2024-genetic-bike/">docs site</a> covers the theory (selection pressure, SBX, stability analysis, chaos) and a detailed PDF report.</p></div>
