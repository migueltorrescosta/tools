"""Write the AtLAST Sensitivity parity fixtures.

Runs the upstream calculator (github.com/ukatc/AtLAST_sensitivity_calculator,
MIT) with the whole-band sum on (`finetune=True`) over a seeded sample of
setups for every instrument, and writes
src/lib/atlast-sensitivity/fixtures.json.

Run by hand from a checkout of the upstream repo (it is not a dependency of
this repo), pointing at this repo's checkout:

    cd <upstream checkout> && uv run --no-project --with 'astropy>=7,<8' \
        --with 'numpy>=2.1,<3' --with 'scipy>=1.14,<2' --with 'pyyaml>=6,<7' \
        --with 'pydantic>=2.12,<3' python <this file> <tools checkout>

then format the JSON from this repo:
pnpm exec prettier --write src/lib/atlast-sensitivity/fixtures.json

Brightness temperatures are left out: the port corrects upstream's beam.
"""

from __future__ import annotations

import json
import math
import pathlib
import random
import sys
import warnings

import astropy.units as u
import numpy as np

# The upstream package is imported from the checkout this runs in.
sys.path.insert(0, str(pathlib.Path.cwd()))
from atlast_sc.calculator import Calculator

# Upstream's instrument frequency ranges (GHz) and bandwidth limits (Hz),
# copied from atlast_sc/instruments/data/*.yaml.
INSTRUMENTS = {
    "Default": ([(30.0, 950.0)], (1e3, 30e9)),
    "Alma": (
        [(35, 52), (67, 84), (84, 116), (125, 163), (163, 211), (211, 275),
         (275, 373), (385, 500), (602, 720), (787, 950)],
        (15.25e3, 7.5e9),
    ),
    "Alma_wsu": (
        [(35, 52), (67, 116), (125, 163), (163, 211), (211, 281), (281, 373),
         (385, 500), (602, 720), (787, 950)],
        (13.5e3, 32e9),
    ),
    "Chai": ([(460, 500), (780, 820)], (6.1e4, 4e9)),
    "Finer": ([(120, 210), (210, 360)], (8.8e4, 10.24e9)),
    "Mistral": ([(77, 103)], (1e9, 40e9)),
    "Muscat": ([(255, 300)], (10e9, 80e9)),
    "Sepia": ([(272, 330), (330, 376)], (6.25e4, 64e9)),
    "SRTQband": ([(33, 50)], (2.88e4, 1.5e9)),
    "Tifuun": ([(90, 360)], (0.18e9, 10e9)),
}

CASES_PER_INSTRUMENT = 24

# Upstream rereads its two 14.5 MB tables on every calculation; read each once.
_genfromtxt = np.genfromtxt
_tables: dict[str, np.ndarray] = {}


def _cached_genfromtxt(path, *args, **kwargs):
    key = str(path)
    if key not in _tables:
        _tables[key] = _genfromtxt(path, *args, **kwargs)
    return _tables[key].copy()  # upstream rescales its copy in place


np.genfromtxt = _cached_genfromtxt


def sample(rng: random.Random, name: str) -> dict:
    ranges, (bw_lo, bw_hi) = INSTRUMENTS[name]
    lo, hi = rng.choice(ranges)
    # Log-uniform bandwidth, kept inside the chosen range so every channel of
    # the band has a receiver temperature upstream.
    for _ in range(100):
        bw = 10 ** rng.uniform(math.log10(bw_lo), math.log10(bw_hi))
        half = bw / 2e9
        if hi - lo > 2 * half and lo + half >= 30 and hi - half <= 1000:
            freq = rng.uniform(lo + half, hi - half)
            break
    else:
        raise RuntimeError(f"no band fits {name}")
    return {
        "instrument": name,
        "obs_freq_ghz": round(freq, 4),
        "bandwidth_hz": float(f"{bw:.6g}"),
        "n_pol": rng.choice([1, 2]),
        "weather": rng.choice([5, 12.5, 25, 40, 50, 63, 75, 90, 95]),
        "elevation_deg": rng.choice([25, 33, 45, 60, 72, 85]),
    }


def run(case: dict) -> dict:
    user_input = {
        "t_int": {"value": 100, "unit": "s"},
        "sensitivity": {"value": 1, "unit": "mJy"},
        "bandwidth": {"value": case["bandwidth_hz"], "unit": "Hz"},
        "obs_freq": {"value": case["obs_freq_ghz"], "unit": "GHz"},
        "n_pol": {"value": case["n_pol"]},
        "weather": {"value": case["weather"]},
        "elevation": {"value": case["elevation_deg"], "unit": "deg"},
    }
    calc = Calculator(user_input, finetune=True)
    calc.chosen_instrument = case["instrument"]
    d = calc.derived_parameters
    sens = calc.calculate_sensitivity(update_calculator=False)
    sens_k = calc.calculate_sensitivity(update_calculator=False, brightness_temperature=True)
    t_int = calc.calculate_t_integration(update_calculator=False)
    return {
        **case,
        "transmittance": float(d.transmittance),
        "t_sys_k": float(d.T_sys.to(u.K).value),
        "eta_a": float(d.eta_a),
        "sefd_jy": float(d.sefd.to(u.Jy).value),
        "sensitivity_jy_100s": float(sens.to(u.Jy).value),
        "sensitivity_k_100s": float(sens_k.to(u.K).value),
        "t_int_s_1mjy": float(t_int.to(u.s).value),
    }


def main() -> None:
    out = pathlib.Path(sys.argv[1]) / "src/lib/atlast-sensitivity/fixtures.json"
    rng = random.Random(2026)
    rows = []
    warnings.simplefilter("ignore")
    skipped = 0
    for name in INSTRUMENTS:
        done = 0
        while done < CASES_PER_INSTRUMENT:
            try:
                rows.append(run(sample(rng, name)))
                done += 1
            except ZeroDivisionError:
                # A band over a line so opaque that transmission underflows
                # to 0 divides by zero upstream; the port gives such
                # channels no weight instead.
                skipped += 1
    # One fixed case at the middle of every frequency range of every instrument, so each
    # receiver band is checked whatever the random draw hits.
    for name, (ranges, (bw_lo, bw_hi)) in INSTRUMENTS.items():
        for lo, hi in ranges:
            bw = min(max(100e6, bw_lo), bw_hi, (hi - lo) * 1e9 / 2)
            rows.append(
                run(
                    {
                        "instrument": name,
                        "obs_freq_ghz": (lo + hi) / 2,
                        "bandwidth_hz": float(bw),
                        "n_pol": 2,
                        "weather": 25,
                        "elevation_deg": 45,
                    }
                )
            )
    out.write_text(json.dumps({"source": "atlast_sc 2.0.0, finetune=True", "cases": rows}))
    print(f"wrote {len(rows)} cases to {out}; skipped {skipped} opaque bands")


if __name__ == "__main__":
    main()
