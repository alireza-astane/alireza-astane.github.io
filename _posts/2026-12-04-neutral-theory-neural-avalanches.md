---
date: 2026-12-04 02:00:00 +0100
title: "Do neural avalanches mean the brain is critical?"
subtitle: Reproducing a neutral-theory explanation of scale-free neural activity with a GPU simulation of integrate-and-fire neurons.
topic: Computational neuroscience
thumb: /assets/media/neuro/graph.png
repo: computational-neuroscience
math: true
---

In 2003, Beggs and Plenz recorded slices of rat cortex and found something remarkable. Neural activity came in bursts, which they called **avalanches**, and the sizes of these bursts followed a power law with exponent close to $$3/2$$, their durations one close to $$2$$. These are exactly the exponents of a critical branching process, poised between dying out and exploding. That launched the influential **critical brain hypothesis**: perhaps the brain tunes itself to a critical point, where information transmission and dynamic range are optimal.

But power laws are slippery. In a 2017 paper, *Neutral Theory and Scale-Free Neural Dynamics*, Martinello, Muñoz and collaborators argued that scale-free avalanches can appear **without** the network being critical at all. For our computational neuroscience project at Sharif (Fall 2024, supervised by Dr. Saman Moghimi Araghi), a team of three of us set out to reproduce their model and its central claim.

{% include figure.html src="/assets/media/neuro/graph.png" caption="The network: integrate-and-fire neurons on a sparse random (Erdős–Rényi) graph with mean degree 7.5." %}

## The model

Each neuron is a **leaky integrate-and-fire** unit. Its membrane potential relaxes toward rest with a time constant of 20 ms, rises with every input current, and fires when it crosses threshold (−50 mV from a resting −70 mV), after which it resets and stays silent for a 1 ms refractory period:

$$
C\,\frac{dV}{dt} = -\frac{V - V_r}{R} + I_{\text{ext}}(t) + I_{\text{in}}(t).
$$

Two kinds of input drive it:

- **External input**: independent Poisson spike trains at rate $$f_e$$, each spike delivering an exponentially decaying current ($$\tau_s = 5$$ ms).
- **Recurrent input** from neighbours on a sparse random graph. Synapses are stochastic and *depressing*. Each has six release sites that open with probability $$0.25$$ when the presynaptic neuron fires, and a site that has fired needs about 100 ms to recover its resources.

That depression is crucial. Strong recurrent coupling would otherwise run away. Depletion of synaptic resources keeps the activity bounded and lets the network settle into a self-sustained "up" state. We implemented the model in **PyTorch on the GPU**, with every neuron, synapse and release site updated in parallel at a 0.1 ms time step.

<div class="pair">
{% include figure.html src="/assets/media/neuro/spikes.png" caption="Spike raster: each row is a neuron, each dot a spike." %}
{% include figure.html src="/assets/media/neuro/activity_time.png" caption="Network activity over one second, with a zoomed-in inset." %}
</div>

## Two ways to define an avalanche

The key subtlety is what you call an avalanche.

**Time binning**, the experimental approach: chop time into bins of width $$\Delta t$$, and call any run of non-empty bins an avalanche. This is all you can do with recordings, but the result depends on $$\Delta t$$. Change the bin width and the "exponent" changes.

**Causal avalanches**, which only a simulation can provide: tag every spike with its *cause*. A spike triggered by external input starts a new avalanche. A spike triggered by a neighbour inherits that neighbour's avalanche. Each avalanche is then a genealogical tree, a family of spikes descended from one ancestor.

## Neutral theory

Here is the insight borrowed from ecology. Hubbell's **neutral theory of biodiversity** explains species-abundance distributions by assuming that all species are demographically equivalent. None has an advantage, and their populations simply drift.

Causal avalanches behave the same way. Many avalanches coexist in the network at once, competing for the same neurons, and none has an advantage over the others. Once the network has reached a steady state, each family has on average exactly one descendant per spike. That isn't because the network is tuned to a critical point. It is because in a stationary state, total births must balance total deaths. Each family therefore performs a **neutral, marginal random walk**, and marginal random walks have exactly the critical-branching statistics: sizes distributed as $$s^{-3/2}$$ and durations as $$T^{-2}$$.

<blockquote><p>Scale-free avalanches are a signature of neutral competition between coexisting cascades, not necessarily of a critical point.</p></blockquote>

## What we found

We simulated networks of 300 to 1000 neurons for external input rates between 0.1 and 5 Hz, then measured avalanches the way an experimentalist would: as uninterrupted runs of activity, with the bin set to the simulation's 0.1 ms time step. Plotted on log–log axes, the size and duration distributions fall close to the predicted slopes of $$-3/2$$ and $$-2$$ over a range of scales, for every input rate and network size we tried.

A fit on a log–log histogram is only a first look, and the natural next step is the causal analysis. Tag every spike with its ancestor, then show directly that the causal families drift neutrally while the time-binned statistics shift with bin width.

<div class="pair">
{% include figure.html src="/assets/media/neuro/PDF_fs_size.png" caption="Avalanche sizes for external input rates of 1.3–5 Hz (natural-log axes), with the s<sup>−3/2</sup> prediction." %}
{% include figure.html src="/assets/media/neuro/PDF_fs_duration.png" caption="Avalanche durations, with the T<sup>−2</sup> prediction." %}
</div>

<div class="pair">
{% include figure.html src="/assets/media/neuro/PDF_Ns_size.png" caption="Sizes for different network sizes." %}
{% include figure.html src="/assets/media/neuro/PDF_Ns_duration.png" caption="Durations for different network sizes." %}
</div>

## Why it matters

The lesson goes well beyond neuroscience. A power law in data is an invitation to look closer, not a proof of criticality. The same exponents can come from a finely tuned critical point, from neutral drift, or from how the data were binned. I ran into the same theme in my [earthquake thesis](/writing/earthquakes-and-sandpiles/), where a power law in the Burridge–Knopoff model turned out to live only in a finite window rather than coming from true self-organised criticality.

<div class="callout"><p class="kicker">Code</p>
<p>The simulation, notebooks and figures are in the <a href="https://github.com/alireza-astane/computational-neuroscience">computational-neuroscience</a> repository, under <code>project/</code>. It also contains my course exercises and the Neuromatch Academy deep-learning notebooks.</p></div>
