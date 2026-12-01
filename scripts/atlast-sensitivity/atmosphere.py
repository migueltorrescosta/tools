"""Write src/lib/data/atlast-atmosphere.bin from the upstream AM tables.

The AtLAST Sensitivity Calculator (github.com/ukatc/AtLAST_sensitivity_calculator,
MIT, (c) 2024 UK Astronomy Technology Centre) ships two AM-model tables in
atlast_sc/static/lookups: zenith opacity (am_ACT_tau_annual.txt) and zenith
Rayleigh-Jeans sky temperature (am_ACT_T_annual.txt), each 97,001 frequencies
(30 to 1000 GHz every 10 MHz) by 5 water-profile percentiles.

Each table is stored as the natural log of its values, quantised to 16 bits
between its minimum and maximum (relative error at most about 1e-4), then
delta-coded along frequency, zigzag-mapped and split into high and low byte
planes, which gzip compresses about four times better than raw floats.

Layout before gzip (little-endian), read by decodeAtmosphere in
src/lib/atlast-sensitivity/atmosphere.ts:

    "ATM1"                          4 bytes
    n (frequencies), m (percentiles) uint32, uint32
    f0, df (GHz)                    float64, float64
    percentiles                     m x float64
    then for tau and for T:
        lo, hi (log of min and max) float64, float64
        high bytes                  m*n uint8 (percentile-major)
        low bytes                   m*n uint8

Run from this repo with the upstream checkout's lookups directory:

    uv run --no-project --with 'numpy>=2' python scripts/atlast-sensitivity/atmosphere.py \
        <upstream checkout>/atlast_sc/static/lookups
"""

from __future__ import annotations

import gzip
import pathlib
import struct
import sys

import numpy as np

PERCENTILES = [5.0, 25.0, 50.0, 75.0, 95.0]
OUT = pathlib.Path(__file__).resolve().parents[2] / "src/lib/data/atlast-atmosphere.bin"


def encode(values: np.ndarray) -> bytes:
    """values: m x n positive floats."""
    logs = np.log(values)
    lo, hi = float(logs.min()), float(logs.max())
    q = np.round((logs - lo) / (hi - lo) * 65535).astype(np.int64)
    d = np.diff(q, axis=1, prepend=0)
    zz = np.where(d >= 0, 2 * d, -2 * d - 1).astype(np.uint16)
    return (
        struct.pack("<dd", lo, hi)
        + (zz >> 8).astype(np.uint8).tobytes()
        + (zz & 255).astype(np.uint8).tobytes()
    )


def main() -> None:
    lookups = pathlib.Path(sys.argv[1])
    tau = np.loadtxt(lookups / "am_ACT_tau_annual.txt")
    t_rj = np.loadtxt(lookups / "am_ACT_T_annual.txt")
    freqs = tau[:, 0]
    assert np.array_equal(freqs, t_rj[:, 0])
    df = 0.01
    assert np.allclose(np.diff(freqs), df) and freqs[0] == 30.0
    n, m = len(freqs), len(PERCENTILES)
    body = (
        b"ATM1"
        + struct.pack("<II", n, m)
        + struct.pack("<dd", freqs[0], df)
        + struct.pack(f"<{m}d", *PERCENTILES)
        + encode(tau[:, 1:].T)
        + encode(t_rj[:, 1:].T)
    )
    OUT.write_bytes(gzip.compress(body, 9, mtime=0))
    print(f"wrote {OUT} ({OUT.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
