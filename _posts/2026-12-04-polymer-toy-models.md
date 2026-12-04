---
date: 2026-12-04 01:00:00 +0100
title: "Thirteen ways to draw a polymer"
subtitle: From the random walk to reptation, a hands-on tour of the toy models of polymer physics, each simulated and compared.
topic: Biophysics
thumb: /assets/media/polymers/WLC.jpg
repo: polymer-toy-models
math: true
---

A polymer is a long chain of thousands of repeating units. DNA, proteins, rubber and plastic bags are all polymers, and so is the cytoskeleton holding your cells together. Modelling every atom of such a chain is hopeless, and remarkably it is also unnecessary. On large scales, polymers forget most of their chemistry. Their size and shape are governed by a few universal ingredients: how stiff the chain is, whether it can cross itself, and how it moves.

For a biophysics course at Sharif I implemented **thirteen classic polymer models** side by side in one Python module (accelerated with Numba). For each one I measured the same quantities: the end-to-end distance $$R$$, the radius of gyration $$R_g$$, and the distributions of bond lengths and bond angles. This article is a guided tour.

## The random walk: ideal chains

The simplest polymer is a random walk. The **freely jointed chain** (FJC) links $$N$$ rigid bonds of length $$b$$, each pointing in a completely random direction. The central limit theorem then gives the most important result in polymer physics,

$$
\langle R^2 \rangle = N b^2 \qquad\Longrightarrow\qquad R \sim N^{1/2}.
$$

A chain of a million monomers is only about a thousand bonds across. The **Gaussian chain** replaces the rigid bonds with springs whose lengths are Gaussian-distributed, which makes calculations easier without changing large-scale behaviour. The **Kuhn model** shows why both work: any real chain, with whatever local structure, can be coarse-grained into an equivalent freely jointed chain of "Kuhn segments".

<div class="trio">
{% include video.html src="/assets/media/polymers/FJC" caption="Freely jointed chain" %}
{% include video.html src="/assets/media/polymers/GAUSSIAN" caption="Gaussian chain" %}
{% include video.html src="/assets/media/polymers/KLM" caption="Kuhn-length model" %}
</div>

## Adding local stiffness

Real bonds can't point anywhere they like. In the **freely rotating chain** (FRC) the angle between consecutive bonds is fixed, while the bond is free to rotate around its neighbour. In the **rotational isomeric state** (RIS) model the torsion angle is restricted to a few discrete states, *trans* and two *gauche* conformations, with different probabilities, much as in a real hydrocarbon backbone.

The **worm-like chain** (WLC) takes stiffness to the continuum limit. The chain's direction decorrelates over a **persistence length** $$\ell_p$$:

$$
\langle \hat t(s)\cdot \hat t(s') \rangle = e^{-|s-s'|/\ell_p}.
$$

Shorter than $$\ell_p$$, the chain is a rigid rod ($$R \sim N$$). Much longer, it becomes a random walk again, with Kuhn length $$2\ell_p$$. This is the standard model of DNA, whose persistence length is about 50 nm.

<div class="trio">
{% include video.html src="/assets/media/polymers/FRC" caption="Freely rotating chain" %}
{% include video.html src="/assets/media/polymers/RIS" caption="Rotational isomeric state" %}
{% include video.html src="/assets/media/polymers/WLC" caption="Worm-like chain" %}
</div>

## Excluded volume: chains that can't cross themselves

Ideal chains ignore something obvious: two monomers can't be in the same place. The **self-avoiding walk** (SAW) on a lattice enforces this, and it changes the scaling exponent:

$$
R \sim N^{\nu}, \qquad \nu \approx 0.588 \ \text{in 3D (Flory's estimate: } 3/5).
$$

Self-avoidance swells the chain, because it has to keep out of its own way. This is a genuinely non-trivial, many-body effect, and $$\nu$$ is the same universal exponent that appears in the theory of critical phenomena. The **excluded-volume chain** (EVC), the **Monte Carlo lattice** chain (MCL) and the **bond-fluctuation model** (BFC) are three ways of sampling such chains with local Monte Carlo moves. The bond-fluctuation model is especially clever: it lets bond lengths vary on the lattice, which gives near-continuum behaviour at lattice speed.

<div class="trio">
{% include video.html src="/assets/media/polymers/SAW" caption="Self-avoiding walk" %}
{% include video.html src="/assets/media/polymers/EVC" caption="Excluded-volume chain" %}
{% include video.html src="/assets/media/polymers/BFC" caption="Bond-fluctuation model" %}
</div>

## Dynamics: how chains move

The last group asks how a chain moves, not just what shape it has.

- **Molecular dynamics** (MDC) integrates Newton's equations for monomers joined by springs.
- **Brownian dynamics** replaces inertia with friction and random kicks from the solvent. This is the overdamped limit relevant inside a cell, the same world as [microswimmers](/writing/microswimmers-without-inertia/).
- **Reptation**, de Gennes' famous idea: in a dense melt, each chain is trapped in a *tube* formed by its neighbours and can only slither along its own contour, like a snake. This explains why the viscosity of polymer melts grows so steeply with chain length.

<div class="trio">
{% include video.html src="/assets/media/polymers/MDC" caption="Molecular-dynamics chain" %}
{% include video.html src="/assets/media/polymers/BROWNIAN" caption="Brownian dynamics" %}
{% include video.html src="/assets/media/polymers/REPTATION" caption="Reptation in a tube" %}
</div>

{% include video.html src="/assets/media/polymers/MCL" caption="Monte Carlo lattice chain." %}

## The big picture

| Model family | What it adds | Size scaling |
|---|---|---|
| FJC, Gaussian, Kuhn | Random walk | $$R \sim N^{1/2}$$ |
| FRC, RIS, WLC | Local stiffness | Rod-like below $$\ell_p$$, then $$N^{1/2}$$ |
| SAW, EVC, MCL, BFC | Self-avoidance | $$R \sim N^{0.588}$$ |
| MD, Brownian, reptation | Dynamics | Rouse, Zimm and reptation time scales |

Building all of them on the same footing, with the same measurements, makes the hierarchy of polymer physics concrete. Local details change the prefactors, but only a handful of physical ingredients change the exponents. That universality is what makes polymer physics possible at all.

<div class="callout"><p class="kicker">Code</p>
<p>All models live in a single file, <a href="https://github.com/alireza-astane/polymer-toy-models/blob/main/polymer.py"><code>polymer.py</code></a>, and the notebook <code>bio.ipynb</code> runs them and makes the animations.</p></div>
