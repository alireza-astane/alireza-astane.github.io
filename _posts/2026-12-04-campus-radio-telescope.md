---
date: 2026-12-04 05:00:00 +0100
title: "A radio telescope the size of a campus"
subtitle: From raw receiver voltages to an image of the sky, with a real-time correlator written in AVX2 C, NumPy and CUDA.
topic: Signal processing & HPC
thumb: /assets/media/radio/imaging.png
repo: radio-telescope-signal-processing
math: true
links:
  - { label: "Technical report", url: "https://github.com/alireza-astane/radio-telescope-signal-processing/tree/main/report" }
---

{% include figure.html src="/assets/media/radio/imaging.png" caption="The whole pipeline in one figure: receiver layout on campus → u-v coverage → dirty beam → dirty image → CLEAN image → the true sky." wide=true %}

A single radio dish sees the sky blurrily. The sharpness of any telescope is set by its size compared with the wavelength, and at the 21 cm hydrogen line you would need a dish kilometres across to see fine detail. Radio astronomers cheat. They spread many small receivers over a large area and combine their signals so that, together, they act like **one giant telescope**. This is *interferometry*, and it is how the Very Large Array and the Event Horizon Telescope work.

At Sharif University of Technology, a group led by Dr. Reza Rezaee was building small radio receivers to place around the campus. My bachelor project was the computing side: take the data streams and compute the **phase difference between every pair of receivers**. In 2024 that meant TCP streaming in C, early experiments with AVX vector instructions, and notebooks comparing phase estimators. This year I rebuilt it into a tested, benchmarked package, and carried it through to what those phase differences are for: **an image of the sky**.

## Why every pair matters

A radio source far away sends a plane wave across the campus. It arrives at two receivers at slightly different times, and the delay depends on the source's direction and on the **baseline**, the vector between the receivers. Multiplying one receiver's signal by the complex conjugate of the other and averaging gives the **visibility**,

$$
V_{ij} = \langle\, x_i(t)\; x_j^*(t) \,\rangle ,
$$

whose phase encodes that delay. By the van Cittert–Zernike theorem, each visibility is one sample of the **Fourier transform of the sky**, at a spatial frequency $$(u, v)$$ set by the baseline measured in wavelengths. As the Earth rotates, every baseline sweeps an arc through the $$(u,v)$$ plane. Collect enough of them and an inverse Fourier transform gives back an image.

The catch is that the number of pairs grows as $$N(N-1)/2$$. Eight receivers make 28 baselines; 64 receivers make 2016. Each one needs a complex multiply-accumulate on every sample, for every frequency channel, millions of times a second.

## The FX correlator, seven ways

The standard design is an **FX correlator**: first Fourier-transform each receiver's stream into frequency channels (F), then cross-multiply all pairs channel by channel (X). The X step dominates, so that's where I spent the effort. There are seven back ends, all agreeing to float32 precision:

- NumPy, as a loop and as a single GEMM (matrix multiply) through BLAS;
- PyTorch on CPU and on CUDA;
- hand-written C: scalar, **cache-blocked AVX2 + FMA**, and AVX2 + OpenMP.

<ul class="numbers">
  <li><b>69 GFLOP/s</b><span>cache-blocked AVX2 + OpenMP, 6-core laptop CPU</span></li>
  <li><b>11.6×</b><span>faster than NumPy's BLAS formulation at 64 antennas</span></li>
  <li><b>352 GFLOP/s</b><span>PyTorch on a Colab T4 GPU: 9× real time at 64 receivers</span></li>
  <li><b>1.8×</b><span>real time for 2016 baselines at 2.4 MS/s, on a laptop</span></li>
</ul>

The key optimisation was **cache blocking**. A naive kernel streams each receiver's samples from memory once per pair, so it is starved for memory bandwidth long before the vector units are busy. Processing tiles of receivers that fit in L1/L2 cache lets each loaded sample be reused across many baselines. With that in place the AVX2 kernel also scales across cores, reaching 8.6× the scalar C code.

{% include figure.html src="/assets/media/radio/correlator_scaling.png" caption="X-step time and real-time factor against the number of antennas for every back end, plus OpenMP thread scaling. The GPU has a ~1 ms launch floor, but wins from 8 receivers up." %}

## Streaming in real time

Offline speed is not enough; a correlator has to keep up with live data. `rx_sim` emulates N receivers sending 8-bit I/Q frames over TCP. `corrd` aligns the frames by sequence number in per-receiver ring buffers, applies **back-pressure** rather than silently dropping data, and correlates on the fly. It sustains 12.4 MS/s per receiver for 8 receivers (5× real time) with zero overruns in paced runs, and its output matches the offline correlator to about $$10^{-7}$$.

## Phase, calibration and closure

The original project compared ways of extracting phase from noisy signals. Measured against the **Cramér–Rao bound**, the theoretical minimum error, it is clear why the 2024 Hilbert-transform-plus-unwrap method failed at low signal-to-noise: unwrapping errors pile up catastrophically once noise approaches $$\pi$$.

<div class="pair">
{% include figure.html src="/assets/media/radio/phase_estimators.png" caption="Phase estimators against the Cramér–Rao bound. The legacy Hilbert + unwrap method breaks down at low SNR." %}
{% include figure.html src="/assets/media/radio/calibration.png" caption="StEFCal gain calibration: 1 rad errors are reduced to 0.005 rad, and closure phases are unaffected by gains." %}
</div>

Real receivers each add their own unknown complex gain. **StEFCal** solves for all of them from a calibrator scan, reducing 1 rad phase errors to 0.005 rad. A nice check is the **closure phase**: summing visibility phases around a triangle of receivers makes every individual gain cancel exactly, giving a quantity that depends only on the sky.

## Where to put the receivers

Different layouts sample the $$(u,v)$$ plane differently, and gaps in that coverage show up as artefacts in the image. I used **simulated annealing** to place receivers within the actual campus footprint so as to maximise coverage. For 8 receivers, annealing reaches 0.32 u-v fill, compared with 0.27 for the best of 200 random layouts. For the original hand-made 4-receiver square, the optimised layout improves coverage from 0.058 to 0.087.

{% include figure.html src="/assets/media/radio/layout.png" caption="u-v fill against the number of receivers for annealed, random and original layouts, with example layouts and point-spread-function sidelobes." %}

## Closing the loop

The simulation is physically faithful. Sources are complex Gaussian noise with exact fractional geometric delays from the campus geometry and the Earth's rotation. Starting from **simulated voltages**, passing through the correlator, calibration and imaging, CLEAN recovers the fluxes of a four-source sky to within about 5%.

```python
from radiotel import sky, layout, pipeline, imaging

obs  = sky.Observation()                         # 1420 MHz, 2.4 MHz band, 8 h, 64 channels
pos  = layout.anneal_layout(6, obs).positions    # 6 receivers on the campus footprint
vis  = pipeline.observe(pos, sky.demo_sky(), obs)
uvw, v = vis.flat()
cell  = 1 / (4 * abs(uvw[:, :2]).max())
dirty = imaging.dirty_image(uvw, v, 256, cell)
clean = imaging.hogbom_clean(dirty, imaging.dirty_beam(uvw, 256, cell), threshold=0.02)
```

## Honest limitations

The receivers and the correlator share one machine over loopback, so there is no real network jitter and no clock distribution. Imaging uses nearest-neighbour gridding without w-terms or primary-beam correction, and the sky contains only point sources. Real receiver recordings weren't available, but `rx_sim --input` accepts them in a simple binary format. Natural next steps: a polyphase filter bank, RFI flagging, tensor-core correlation, and HI spectral-line imaging.

<div class="callout"><p class="kicker">Reproduce it</p>
<p><code>make lib && make test</code> builds the C kernels and runs 55 tests. Every figure is produced by a script, and every number in the report is generated from committed CSVs. The GPU numbers come from a Colab notebook in <code>benchmarks/</code>.</p></div>
