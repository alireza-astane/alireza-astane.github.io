---
date: 2026-12-04 03:00:00 +0100
title: "Weighing a red blood cell with light"
subtitle: Reconstructing the 3D shape, volume and dry mass of a single cell from one off-axis hologram.
topic: Optics & image processing
thumb: /assets/media/holography/final_result.png
repo: experimental-physics-data-analysis
math: true
links:
  - { label: "Full report", url: "https://github.com/alireza-astane/experimental-physics-data-analysis/blob/main/digital-holography/REPORT.md" }
---

{% include figure.html src="/assets/media/holography/final_result.png" caption="The final result. Left: thickness map of the cell with its outline. Middle: a 3D rendering. Right: the averaged thickness profile, with a fitted sphere, a fitted Evans–Fung curve and, for comparison, a normal biconcave red cell." wide=true %}

Under an ordinary microscope, an unstained red blood cell is nearly invisible. Its refractive index (about 1.40) is only slightly higher than that of the surrounding fluid (about 1.33), so it absorbs almost no light. It is a **phase object**. It leaves the brightness of the light alone, but it *delays* it, and the delay at each point is proportional to how thick the cell is there.

**Digital holography** measures that delay. This was a bachelor project with Dr. Nader Reihani at Sharif University of Technology in 2024. In 2026 I rebuilt the analysis from scratch as a tested Python package, with six phase-retrieval methods explained, implemented and compared.

## Reading phase from fringes

The microscope combines the light that passed through the cell with a clean reference beam arriving at a slight angle. The camera records only intensity, but interference turns phase into a visible pattern:

$$
I_H = |R + O|^2 = I_R + I_O + 2 r_0 a \cos\!\big(2\pi\,\mathbf f_c\cdot\mathbf r + \varphi(\mathbf r)\big).
$$

With no cell you would see straight, evenly spaced fringes. The cell **bends them**: wherever its phase $$\varphi$$ grows by $$2\pi$$, the fringe shifts by exactly one period. The phase converts directly into thickness,

$$
h(x,y) = \frac{\lambda\,\varphi(x,y)}{2\pi\,(n_c - n_m)} ,
$$

so at $$\lambda = 632.8$$ nm, one radian of phase corresponds to roughly 1.2 µm of cell.

{% include figure.html src="/assets/media/holography/raw_data.png" caption="The raw data: the hologram with bent fringes, the reference and object beams recorded separately, and a calibration grating." %}

## Six ways to demodulate

In Fourier space the tilted reference separates the hologram into three copies: a central "zero order" and two side-bands at $$\pm\mathbf f_c$$, each containing the full complex field of the cell. Each method below is a different way of getting the phase back out:

| Method | Idea |
|---|---|
| A · Fringe tracking | Follow each fringe and measure how far it bends (the original 2024 idea, corrected) |
| B · 1D Hilbert transform | Build the analytic signal row by row |
| C · Spiral-phase (vortex) transform | A 2D generalisation of the Hilbert transform |
| D · Fourier-transform method (Takeda) | Cut out one side-band, shift it to the centre, transform back |
| E · Windowed Fourier ridges | Local frequency analysis, following the strongest ridge |
| F · Windowed Fourier filtering | Local spectra, thresholded to remove noise |

{% include figure.html src="/assets/media/holography/spectrum.png" caption="The hologram's 2D spectrum: the zero order in the centre and the two side-bands carrying the cell's field." %}

The frequency-domain methods win clearly. **Takeda's Fourier-transform method** is the practical choice: clean, the fewest leftover fringes, and under a second to run. **Windowed Fourier filtering** is marginally more accurate in simulation, at about 30× the cost, and was used for the final result. Background phase noise drops to 0.18 rad, against 0.75 rad for a 1D Hilbert transform.

{% include figure.html src="/assets/media/holography/methods_phase_maps.png" caption="The phase maps from each method on the real hologram, side by side." wide=true %}

## The surprise: it was out of focus

Because the hologram records the full complex field, you can **refocus after the fact**. Decompose the field into plane waves, advance each by its own phase, and sum again (the angular-spectrum method). Searching over distances for the plane where the amplitude is most uniform revealed that the hologram had been recorded **4 µm out of focus**.

Correcting this sharpened the cell's edge and removed a **30% overestimate** of its volume. That was a bigger effect than any difference between the methods, and the single most important improvement over the original analysis.

<div class="pair">
{% include figure.html src="/assets/media/holography/autofocus.png" caption="Autofocus: sharpness metrics against propagation distance all agree on −4 µm." %}
{% include figure.html src="/assets/media/holography/pipeline_stages.png" caption="Processing stages: demodulation, refocusing, unwrapping, background removal." %}
</div>

## Trust, but verify

On a real measurement you never know the right answer. So the package includes a **simulator** that produces synthetic holograms of a cell with a known shape, complete with noise, reduced fringe contrast and defocus. Every method is run on these too. The full chain recovers a known volume to within about 1%.

{% include figure.html src="/assets/media/holography/synthetic_validation.png" caption="Validation on a simulated hologram with a known answer." %}

## What the cell turned out to be

<ul class="numbers">
  <li><b>5.8 µm</b><span>equivalent diameter</span></li>
  <li><b>5.9 µm</b><span>maximum thickness</span></li>
  <li><b>100 fL</b><span>volume (85–105 depending on the edge)</span></li>
  <li><b>0.93</b><span>sphericity (normal red cell ≈ 0.75)</span></li>
</ul>

The cell is **not** the familiar biconcave disc. It is a dome, nearly a sphere, about as tall as it is wide. A round cell with no central dip, reduced surface area (111 µm² instead of about 135), normal volume and dense haemoglobin is a **spherocyte**: a red cell that has lost membrane area while keeping its volume. This occurs in hereditary spherocytosis, but also in cells damaged by storage or sample preparation. A single cell can't tell those causes apart.

There is one honest caveat. The setup constants (wavelength, magnification, grating pitch, medium) were never recorded. The phase measures only the product of refractive-index contrast and thickness, so the absolute numbers rest on stated assumptions. A self-consistency argument (round shape, a standard grating pitch, a normal volume) gives $$n_c \approx 1.419$$, and the report quantifies how much each assumption moves the result.

## Before and after

The 2024 analysis had the right physical idea: fringe displacement *is* phase. But it measured displacement in whole pixels (0.39 rad per pixel, about 8% of the entire signal), passed it through an `arccos` that distorted the profile, used a hand-tuned rotation, and did no refocusing, unwrapping or unit conversion. It could show that a cell was there, but not how thick it was. The rebuilt pipeline is quantitative, full-resolution, refocused, in physical units and reproducible with one command.

<div class="callout"><p class="kicker">Reproduce it</p>
<p><code>pip install -e ".[dev]" && pytest</code>, then <code>python scripts/run_pipeline.py</code> runs every method on the real hologram in about a minute. The <a href="https://github.com/alireza-astane/experimental-physics-data-analysis/blob/main/digital-holography/REPORT.md">report</a> walks through the theory, each method and its limitations.</p></div>
