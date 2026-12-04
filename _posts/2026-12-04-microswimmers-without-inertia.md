---
date: 2026-12-04 07:00:00 +0100
title: "Swimming without inertia: from a 3D star to an active membrane"
subtitle: How microscopic swimmers move by changing shape, and what the best stroke looks like for a membrane that cannot stretch.
topic: Low-Reynolds hydrodynamics
thumb: /assets/media/swimmer/race.jpg
hero: /assets/media/swimmer/race
hero_caption: "Two membranes with the same stroke size, in a full Stokes-flow simulation. The inextensible one (right) swims about four times further."
repo: star-swimmer-3d
math: true
links:
  - { label: "Technical report (PDF)", url: "https://github.com/alireza-astane/star-swimmer-3d/blob/main/docs/membrane/report/report.pdf" }
---

Imagine swimming in honey, only much worse. For a bacterium or an amoeba the **Reynolds number** (the ratio of inertial to viscous forces) is about $$10^{-4}$$. Nothing coasts. Stop moving, and you stop dead within a fraction of a nanometre. Swimming at this scale is not a small version of what fish do. It is a different kind of physics.

This project began as my bachelor thesis with Prof. M. R. Ejtehadi at Sharif University of Technology, on a small five-bead "star" that swims in three dimensions. It grew into something larger: a general, differentiable hydrodynamic solver, and a study of how a realistic cell membrane should deform to swim as efficiently as possible.

## The scallop theorem

At low Reynolds number the fluid obeys the **Stokes equations**,

$$
\eta\,\nabla^2 \mathbf{u} = \nabla p, \qquad \nabla\cdot\mathbf{u} = 0,
$$

which have no time derivative in them. Two consequences follow, and both are strange.

1. **Only the sequence of shapes matters, not the speed.** Perform a stroke twice as fast and you move the same distance, just sooner.
2. **Reciprocal motion goes nowhere.** A scallop that opens and closes its shell retraces its steps exactly. This is Purcell's *scallop theorem*.

To swim you need a **non-reciprocal loop** in shape space, a cycle that encloses some area. The net displacement then comes out at *second order* in the stroke amplitude, in direct analogy with a geometric (Berry) phase. Repeat any stroke over and over and you repeat the same rigid-body motion each time. A rigid motion repeated over and over traces a **helix**, so helices are the natural trajectory of every microswimmer.

{% include video.html src="/assets/media/swimmer/star_cycle" caption="The 3D star swimmer: five beads on a tetrahedron with four extensible arms. Its centre traces a helix." %}

## The 3D star

The original model is a central bead connected to four outer beads at the vertices of a tetrahedron. Each arm can extend and contract. Hydrodynamic interactions between the beads are treated with the Oseen and Rotne–Prager–Yamakawa tensors, and the swimmer has to be force-free and torque-free at every instant.

Revisiting the original results, I found and corrected several of them, and derived a few exact laws:

- Tetrahedral symmetry means the 24 possible arm cycles collapse into **6 swimming directions × 2 chiralities**.
- For the helical trajectories, the ratio of pitch to radius is exactly $$\pi$$, and the axial share of the total displacement is exactly $$1/\sqrt{5}$$.
- With enzyme-driven arms that respond to a chemical, the swimmer performs **chemotaxis**. Corrected, it climbs *up* the gradient, as it should.

{% include video.html src="/assets/media/swimmer/star_directions" caption="The 24 arm cycles of the star give 6 swim directions, each in two mirror-image chiralities." %}

## A solver built to be reused

Every model in this field, from the 1D three-sphere swimmer of Najafi and Golestanian to 2D triangles and stars, used to have its own one-off code. I wrote a single solver (`src/swimmers`) that reproduces all of them. It is about **1000× faster** than the earlier codes, runs batched on a GPU, and is **differentiable**: it is written in PyTorch, so you can take gradients of the distance swum with respect to the stroke itself.

It is checked against exact theories: the Kree–Zippelius squirmer (agreement 0.997 at 2800 surface nodes), Milner–Safran mode friction, and every earlier bead model. The integration over a stroke cycle uses a fourth-order Magnus scheme on the rotation group SE(3), so trajectories stay rigid-body motions to high accuracy.

## From beads to a membrane

Real cells are not beads on springs. A lipid bilayer is close to **inextensible**: it bends easily, but its local area hardly changes. The interior is incompressible. So I asked: *what is the best stroke for a membrane like that?*

Small shape changes are described with vector spherical harmonics, a suggestion of Prof. Ejtehadi. These come in three families: **radial** modes, which stretch the surface; **inextensible** modes, a radial bump with exactly the tangential flow needed to keep local area fixed; and **toroidal** modes, a pure surface twist.

{% include video.html src="/assets/media/swimmer/modes" caption="The alphabet of shapes: radial, inextensible and toroidal spherical-harmonic modes." %}

The trick that makes optimisation tractable: for small strokes, both the distance swum per cycle and the energy dissipated are **quadratic forms** in the stroke coefficients $$c$$,

$$
\Delta = a^2 R\; c^\dagger B\, c, \qquad \langle P\rangle \propto a^2\; c^\dagger D\, c .
$$

The most efficient stroke maximises their ratio, which is a generalised eigenvalue problem,

$$
B\,v = \lambda\, D\, v .
$$

The top eigenvector is the global optimum. No guessing, no local minima.

## What the optimum looks like

<ul class="numbers">
  <li><b>3.8×</b><span>more distance per energy when the membrane cannot stretch</span></li>
  <li><b>l = 3</b><span>dominant mode of the optimal stroke (50% of dissipation)</span></li>
  <li><b>1–5%</b><span>agreement of the nonlinear self-bending model with prediction</span></li>
  <li><b>87%</b><span>of ideal chemotaxis, with local rules only</span></li>
</ul>

**Inextensibility helps rather than hurts.** One might expect a constraint to cost efficiency. Instead, a membrane that cannot stretch swims 2–4× more efficiently than one that can. To keep its area fixed while it bulges, the surface must flow tangentially, a kind of treadmilling, and that tangential flow is itself propulsive.

**The best stroke looks like nature.** The optimal stroke is a shape wave running from front to rear, dominated by $$l = 3$$. Amoeboid cells such as *Dictyostelium* and neutrophils, and the "metaboly" of *Euglena*, move in a strikingly similar way.

**Bending sets the scale.** Without bending stiffness, ever-finer surface ripples keep improving the stroke. With a realistic Helfrich bending energy the optimum converges by about $$l \approx 6$$, and stiffer membranes shift toward smooth, low-order shapes.

<div class="pair">
{% include video.html src="/assets/media/swimmer/stiffness" caption="Stiffness reshapes the optimal stroke, from fine waves to a smooth l = 2." %}
{% include video.html src="/assets/media/swimmer/forces" caption="Where must the cell push? Translation needs only normal forces. Rotation needs tangential ones (arrows)." %}
</div>

**Tension does the hard part.** If you ask which *active* forces the cell must apply, the answer is surprisingly simple: only **normal** forces. The membrane's own tension, which enforces inextensibility, supplies all the sideways sliding. To rotate or swim along a helix, though, a *chiral tangential* active stress is required.

{% include video.html src="/assets/media/swimmer/helix" caption="A chiral membrane stroke swims along a helix." %}

## A membrane that bends itself

The quadratic theory prescribes the shape directly. A real cell can't do that. It controls things like the local **spontaneous curvature**, through proteins that make the membrane want to curl. So I built a fully nonlinear forward model: Helfrich bending plus tension plus Stokes flow, driven only by a travelling pattern of spontaneous curvature. The membrane works out its own shape. It swims within **1–5%** of the prediction from the optimal-stroke theory.

{% include video.html src="/assets/media/swimmer/active" caption="The self-bending membrane. Colour shows the imposed spontaneous curvature, and the shape follows from mechanics alone." %}

## Chemotaxis without a brain

Finally: can such a swimmer *find food*? I compared a single-sensor run-and-tumble strategy, a controller trained by backpropagation through time through the simulator, and a fully **decentralised** rule in which every patch of membrane responds only to the concentration it feels itself. With a local-excitation, global-inhibition (LEGI) response, the decentralised swimmer climbs gradients robustly, reaching **87% of ideal** performance even when the background concentration varies over decades.

<div class="pair">
{% include video.html src="/assets/media/swimmer/decentral" caption="Decentralised chemotaxis to a source. Each patch responds to its own reading (rim colour)." %}
{% include video.html src="/assets/media/swimmer/chemotaxis" caption="Single-sensor chemotaxis: run-and-tumble vs a learned controller vs ideal." %}
</div>

## What I took away

The most satisfying part was seeing three things line up: a clean theorem (optimal strokes as an eigenproblem), a careful numerical method validated against exact results, and an answer that resembles what real cells do. The engineering mattered too. Making the solver differentiable turned questions like "which stroke is best?" and "can it learn chemotaxis?" from months of parameter sweeps into an afternoon of gradient descent.

<div class="callout"><p class="kicker">Reproduce it</p>
<p>The solver has 32 automated tests (<code>pytest tests/swimmers -q</code>). Every result and every animation on this page is regenerated by a documented script in <code>analysis/membrane/</code>. See the <a href="https://github.com/alireza-astane/star-swimmer-3d">repository</a> and its study guide.</p></div>
