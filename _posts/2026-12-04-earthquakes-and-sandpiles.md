---
date: 2026-12-04 06:00:00 +0100
title: "Are earthquakes just sandpiles?"
subtitle: Testing whether the Burridge–Knopoff fault model can be understood through self-organised criticality, and finding out why it can't.
topic: Statistical physics
thumb: /assets/media/earthquakes/bk_cycle.jpg
hero: /assets/media/earthquakes/bk_event
hero_caption: "A great earthquake in the Burridge–Knopoff model. Top: blocks coloured by slip velocity. Bottom: slip velocity in space and time. Two pulses run outward from the epicentre and grow as they go."
repo: burridge-knopoff-soc
math: true
links:
  - { label: "Thesis (PDF)", url: "https://github.com/alireza-astane/burridge-knopoff-soc/blob/main/thesis/thesis_draft.pdf" }
---

Earthquakes have no typical size. Count how many quakes of each magnitude happen in a region and you find the **Gutenberg–Richter law**: every step of one in magnitude, the number of events drops by roughly a factor of ten. On a log–log plot it is a straight line, a power law, and power laws usually mean that something deep is going on.

In 1987, Bak, Tang and Wiesenfeld proposed a candidate. In their **sandpile model**, grains are dropped one at a time onto a grid. Any site holding four or more grains topples and passes one grain to each neighbour, which may make them topple in turn. The pile organises itself into a critical state where avalanches of every size occur, with no tuning at all. They called it **self-organised criticality** (SOC), and earthquakes were one of the first places people looked for it.

{% include video.html src="/assets/media/earthquakes/btw" caption="A single grain dropped on a 121×121 Bak–Tang–Wiesenfeld sandpile triggers tens of thousands of topplings, spreading in nested waves. (There is a live version on this site's home page.)" %}

My bachelor thesis, supervised by Dr. Saman Moghimi Araghi at Sharif, asked a sharp version of this question: **can the statistics of a mechanical earthquake model be understood as a sandpile?**

## A fault made of blocks and springs

The **Burridge–Knopoff (BK) model** pictures a fault as a chain of blocks resting on a rough surface. Springs join each block to its neighbours, and leaf springs connect it to a plate that moves slowly. The blocks stick, stress builds up, and when friction gives way a block slips. Through the springs it can drag its neighbours along: an earthquake.

In the dimensionless form of Carlson and Langer, block $$j$$ obeys

$$
\ddot U_j = \ell^2\,(U_{j+1}-2U_j+U_{j-1}) + (\nu\tau - U_j) - \phi(2\alpha\,\dot U_j),
$$

with stiffness ratio $$\ell^2 = k_c/k_p$$, loading speed $$\nu$$, and a friction law $$\phi$$ that **weakens with velocity**: the faster a block slides, the less friction holds it back, with strength $$\alpha$$. That one ingredient will turn out to be the whole story.

{% include video.html src="/assets/media/earthquakes/bk_cycle" caption="The seismic cycle of a 400-block fault. Small events smooth the profile locally. Occasional great events (orange) sweep across hundreds of blocks. Right: the magnitude histogram builds up." %}

## The mapping

Here is the connection. Take away the inertia of the blocks and a slipping block behaves just like a toppling sandpile site. It reaches a threshold, sheds force to its two neighbours, and loses a fixed fraction of that force into its own pulling spring,

$$
\varepsilon = \frac{1}{2\ell^2 + 1}.
$$

This is a sandpile with bulk dissipation. If the mapping works, the BK model's exponents should follow from sandpile physics.

## What I found

**First, reproduce the classics.** I wrote an event-driven solver in NumPy + Numba and validated it until it reproduced Carlson *et al.* (1991): a power-law range of localised events with $$b = 0.96,\ 0.92,\ 0.91$$ for $$\ell = 6, 8, 12$$ (paper: 0.92), a separate population of great delocalised events, and $$b \approx 0.36$$–$$0.40$$ for weak velocity weakening (paper: 0.35). It also reproduces all five panels of Carlson and Langer's 1989 figure. One detail came out along the way: the published 1991 distributions turn out to be normalised a factor of about 5 below their own sum rule.

**The sandpile limit is not critical.** Once the inertia is removed, the mapped sandpile doesn't produce a power law at all. With the fixed-drop rule it becomes *exactly periodic*: the whole avalanche sequence repeats every time the plate advances by one drop. With the Olami–Feder–Christensen rule it *synchronises*. Neither version has a scaling range or great events.

**It is not chaotic either.** Start two BK chains that differ by $$10^{-12}$$ in the position of one block, and they diverge to order one within about one unit of plate displacement. Two sandpiles started the same way stay $$10^{-12}$$ apart forever.

**Disorder does not save it.** Random friction thresholds break the periodicity, but avalanches stay confined to about $$20\ell$$ blocks, exactly as bulk dissipation predicts.

<blockquote><p>Velocity-weakening friction acts as negative damping. Slip pulses gain energy as they travel, and nothing built on static force transfer can do that.</p></blockquote>

**So why?** The answer is in the friction law. When friction drops as velocity rises, a moving block feels *less* resistance the faster it goes. That is negative damping. Slip pulses don't just pass stress along like sandpile topplings. They **amplify**, growing exponentially as they spread. You can see it in the hero animation above, where the two fronts get stronger as they run. This amplification produces the great events, the chaos and the dependence on $$\alpha$$, and it is exactly what any sandpile lacks.

## Is the BK model critical at all?

Not in the strict SOC sense. Its power law lives in a *window*, bounded below by the smallest events and above by a crossover set by the stiffness length. The great events form a separate, characteristic population with a sharp cutoff that grows like $$\ell^{0.95}$$. Lowering the friction drop $$\sigma$$ a hundredfold changes only the smallest events, so $$\sigma$$ isn't a critical parameter either. The scaling window widens only as $$\ell \to \infty$$.

## An approximate theory

To understand the numbers rather than just measure them, I built simple models of both systems.

- The **sandpile limit** is a *subcritical branching process* with branching ratio $$1-\varepsilon$$. Mean-field theory gets the mean avalanche size right ($$\approx 2\ell^2$$) but not the distribution's shape. A *random walk with losses* explains the shape: avalanche areas scale as $$\ell$$ and sizes as $$\ell^2$$, confirmed by data collapse.
- In the **BK model** a rigid group of $$n$$ blocks slips further per block the longer it is, and *runs away* above $$n^* = 2\ell^2/(\alpha^2-1)$$. In simulation, slip per block grows 23× from 1 to 8 blocks. In the sandpile it grows only 4.5×.

A few smaller results came out along the way: an exact closed-form solution of the 1D BTW sandpile, a correction to Carlson's one-block event that includes velocity weakening (about twice their estimate for $$\alpha = 3$$), and an exact explanation of why the error of the mean avalanche size in the BTW model is seven times smaller than the naive estimate.

## How I know the code is right

A negative result ("the mapping fails") is only worth something if you trust the code. The **85 tests** check the programs against things that *must* be true, not against earlier output:

- **Sandpile:** grain conservation; the Abelian property, against an independent random-order implementation; the exact 1D solution; Dhar's count of recurrent states; exact 2D height probabilities.
- **BK chain:** exact one-block events; whole cascades compared with an adaptive reference solver that locates every stick and slip exactly (second-order convergence); energy balance to $$10^{-7}$$; symmetries; statistical convergence across seeds.
- **Statistics:** every estimator recovers known exponents from synthetic data, with calibrated error bars.

Every simulation stores its parameters and random seed next to its output, and every number in the thesis is written by the script that produced it.

<div class="callout"><p class="kicker">Read more</p>
<p>The <a href="https://github.com/alireza-astane/burridge-knopoff-soc/blob/main/thesis/thesis_draft.pdf">thesis</a> develops everything from scratch, from power laws and the exactly solvable sandpile to maximum-likelihood exponent fitting, the BK model, the mapping and the approximate theory, with every derivation written out.</p></div>
