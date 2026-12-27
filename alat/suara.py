"""
alat/suara.py — Pipeline pemrosesan audio nyata untuk game Nyetir.

Mengekstrak, membersihkan, menstabilkan pitch, menyelaraskan fase, dan
membuat 4 loop MP3 bebas-klik (dengan padding periodik 0.25s untuk semua
browser termasuk Safari) ke folder aset/suara/ beserta aset/suara/info.json.

Penggunaan:
    python alat/suara.py [--qc-dir <folder>]
"""
import argparse
import json
import os
import subprocess
import tempfile
import zipfile
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.ndimage import median_filter
from scipy.signal import butter, istft, sosfiltfilt, stft

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "aset" / "suara"

DEFAULT_GOPRO = Path(
    r"I:\Punyaku\01_FOOTAGE\2026-10-01_Kamis_Nyetir-Mobil\GoPro 7\GX015979.MP4"
)
DEFAULT_ZIP = Path(
    r"E:\Project\Bebas\Nyetir\WhatsApp Unknown 2026-12-26 at 16.45.21.zip"
)
WA1_NAME = "WhatsApp Video 2026-12-26 at 16.44.14.mp4"
WA2_NAME = "WhatsApp Video 2026-12-26 at 16.44.14 (1).mp4"

SR = 44100
PAD_SEC = 0.25


def db_to_lin(db: float) -> float:
    return 10.0 ** (db / 20.0)


def extract_wav(src: Path, dst: Path, channels: int = 1, sr: int = SR) -> None:
    cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-i", str(src),
        "-vn", "-ac", str(channels), "-ar", str(sr),
        "-acodec", "pcm_s16le",
        str(dst),
    ]
    subprocess.run(cmd, check=True)


def read_wav_float(path: Path) -> np.ndarray:
    sr, data = wavfile.read(str(path))
    assert sr == SR, f"Expected SR={SR}, got {sr}"
    x = data.astype(np.float64) / 32768.0
    if x.ndim == 1:
        x = x[:, None]
    return x


def write_mp3(x: np.ndarray, dst: Path, bitrate: str = "128k") -> None:
    """Write float64 array (N, ch) to MP3 via temporary PCM WAV."""
    channels = x.shape[1]
    clipped = np.clip(x, -0.9999, 0.9999)
    pcm = (clipped * 32767.0).astype(np.int16)
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp_wav = Path(tmp.name)
    try:
        wavfile.write(str(tmp_wav), SR, pcm if channels > 1 else pcm[:, 0])
        cmd = [
            "ffmpeg", "-y", "-v", "error",
            "-i", str(tmp_wav),
            "-ac", str(channels), "-ar", str(SR),
            "-codec:a", "libmp3lame", "-b:a", bitrate,
            str(dst),
        ]
        subprocess.run(cmd, check=True)
    finally:
        if tmp_wav.exists():
            tmp_wav.unlink()


def bandpass_filter(x: np.ndarray, hp_hz: float, lp_hz: float, order: int = 4) -> np.ndarray:
    """Zero-phase Butterworth highpass + lowpass applied identically per channel."""
    sos_hp = butter(order, hp_hz, btype="highpass", fs=SR, output="sos")
    sos_lp = butter(order, lp_hz, btype="lowpass", fs=SR, output="sos")
    out = sosfiltfilt(sos_hp, x, axis=0)
    out = sosfiltfilt(sos_lp, out, axis=0)
    out -= np.mean(out, axis=0, keepdims=True)
    return out


def suppress_percussive_ticks(
    x: np.ndarray,
    freq_start_hz: float = 450.0,
    strength: float = 2.8,
) -> np.ndarray:
    """
    Harmonic/Percussive Source Separation (HPSS) soft Wiener mask applied above
    freq_start_hz to suppress impulsive valve/tappet "tek tek tek" ticks while
    keeping continuous engine harmonics intact.
    """
    nperseg = 1024
    noverlap = 768
    out = np.empty_like(x)
    for ch in range(x.shape[1]):
        f, _, Z = stft(x[:, ch], fs=SR, window="hann", nperseg=nperseg, noverlap=noverlap)
        mag = np.abs(Z)
        phase = Z / (mag + 1e-12)
        H = median_filter(mag, size=(1, 17))
        P = median_filter(mag, size=(15, 1))
        mask = (H ** 2) / (H ** 2 + (strength * P) ** 2 + 1e-12)
        blend = np.clip((f - freq_start_hz) / 350.0, 0.0, 1.0)[:, None]
        m_blend = (1.0 - blend) + blend * mask
        _, y_ch = istft(mag * m_blend * phase, fs=SR, window="hann", nperseg=nperseg, noverlap=noverlap)
        if len(y_ch) >= len(x):
            out[:, ch] = y_ch[:len(x)]
        else:
            out[:len(y_ch), ch] = y_ch
            out[len(y_ch):, ch] = 0.0
    out -= np.mean(out, axis=0, keepdims=True)
    return out


def slow_rms_level(
    x: np.ndarray,
    window_sec: float = 0.5,
    gain_min: float = 0.75,
    gain_max: float = 1.35,
) -> np.ndarray:
    """Gentle RMS leveling using a smoothed window envelope clamped to [gain_min, gain_max]."""
    win = max(1, int(window_sec * SR))
    mono_sq = np.mean(x ** 2, axis=1)
    kernel = np.hanning(win)
    kernel /= np.sum(kernel)
    # Reflect pad so edges don't dip
    pad = win // 2
    padded = np.pad(mono_sq, (pad, pad), mode="reflect")
    local_ms = np.convolve(padded, kernel, mode="valid")[:len(x)]
    local_rms = np.sqrt(np.maximum(local_ms, 1e-12))
    target_rms = float(np.sqrt(np.mean(mono_sq)))
    gain = np.clip(target_rms / local_rms, gain_min, gain_max)
    return x * gain[:, None]


def normalize_and_limit(x: np.ndarray, target_rms_db: float, ceiling_db: float) -> np.ndarray:
    """Normalize RMS to target_rms_db and apply smooth tanh ceiling limiter."""
    rms = float(np.sqrt(np.mean(x ** 2))) + 1e-12
    y = x * (db_to_lin(target_rms_db) / rms)
    ceiling = db_to_lin(ceiling_db)
    # Soft saturation knee strictly bounded by ceiling
    y = ceiling * np.tanh(y / ceiling)
    # Remove any tiny DC residual introduced by filtering/limiting
    y -= np.mean(y, axis=0, keepdims=True)
    return y


def estimate_dominant_hz(x_mono: np.ndarray, f_lo: float, f_hi: float) -> float:
    n_fft = 65536
    win = np.hanning(len(x_mono))
    spec = np.abs(np.fft.rfft(x_mono * win, n=n_fft))
    freqs = np.fft.rfftfreq(n_fft, 1.0 / SR)
    mask = (freqs >= f_lo) & (freqs <= f_hi)
    sub_f = freqs[mask]
    sub_s = spec[mask]
    k = int(np.argmax(sub_s))
    # Parabolic interpolation around peak
    if 0 < k < len(sub_s) - 1:
        alpha, beta, gamma = sub_s[k - 1], sub_s[k], sub_s[k + 1]
        denom = alpha - 2 * beta + gamma
        delta = 0.5 * (alpha - gamma) / denom if abs(denom) > 1e-12 else 0.0
        df = sub_f[1] - sub_f[0]
        return float(sub_f[k] + delta * df)
    return float(sub_f[k])


def pitch_stabilize(
    x: np.ndarray,
    f_lo: float,
    f_hi: float,
    f_target: float,
    poly_deg: int = 2,
) -> tuple[np.ndarray, float, float]:
    """
    Measure instantaneous dominant pitch trajectory f(t) via sliding FFT,
    fit a smooth low-order polynomial, and resample along cumulative phase
    to flatten pitch to f_target.
    """
    mono = np.mean(x, axis=1)
    win_n = int(0.32 * SR)
    hop_n = int(0.04 * SR)
    n_fft = 65536
    window = np.hanning(win_n)
    freqs = np.fft.rfftfreq(n_fft, 1.0 / SR)
    mask = (freqs >= f_lo) & (freqs <= f_hi)
    sub_f = freqs[mask]
    df = sub_f[1] - sub_f[0]

    times = []
    f_vals = []
    for start in range(0, len(mono) - win_n + 1, hop_n):
        seg = mono[start:start + win_n] * window
        spec = np.abs(np.fft.rfft(seg, n=n_fft))[mask]
        k = int(np.argmax(spec))
        if 0 < k < len(spec) - 1:
            alpha, beta, gamma = spec[k - 1], spec[k], spec[k + 1]
            denom = alpha - 2 * beta + gamma
            delta = 0.5 * (alpha - gamma) / denom if abs(denom) > 1e-12 else 0.0
            f_est = sub_f[k] + delta * df
        else:
            f_est = sub_f[k]
        times.append((start + win_n * 0.5) / SR)
        f_vals.append(f_est)

    t_arr = np.array(times)
    f_arr = np.array(f_vals)
    # Robust outlier guard around median
    med = float(np.median(f_arr))
    good = np.abs(f_arr - med) < (0.18 * med)
    if np.sum(good) >= poly_deg + 2:
        t_fit, f_fit = t_arr[good], f_arr[good]
    else:
        t_fit, f_fit = t_arr, f_arr

    coeffs = np.polyfit(t_fit, f_fit, deg=poly_deg)
    t_full = np.arange(len(mono)) / SR
    f_smooth = np.polyval(coeffs, t_full)
    f_smooth = np.clip(f_smooth, f_lo * 0.9, f_hi * 1.1)

    # For output sample j corresponding to source time u:
    # instantaneous output pitch is f_target = f_smooth(u) / (du/dt_out)
    # => dt_out / du = f_smooth(u) / f_target
    t_out_of_u = np.cumsum(f_smooth / f_target) / SR
    t_out_of_u -= t_out_of_u[0]
    total_out_dur = float(t_out_of_u[-1])
    out_n = int(total_out_dur * SR)
    t_grid = np.arange(out_n) / SR
    u_of_tout = np.interp(t_grid, t_out_of_u, np.arange(len(mono), dtype=np.float64))

    out = np.empty((out_n, x.shape[1]), dtype=np.float64)
    idx = np.arange(len(mono), dtype=np.float64)
    for ch in range(x.shape[1]):
        out[:, ch] = np.interp(u_of_tout, idx, x[:, ch])

    return out, float(np.min(f_smooth)), float(np.max(f_smooth))


def make_seamless_loop(
    x: np.ndarray,
    target_dur: float,
    xfade_sec: float,
    search_sec: float = 0.14,
) -> tuple[np.ndarray, float]:
    """
    Build a strictly periodic loop array of length L (near target_dur * SR)
    using normalized cross-correlation phase alignment + equal-power crossfade.
    """
    xfade_n = int(xfade_sec * SR)
    target_l = int(target_dur * SR)
    search_n = int(search_sec * SR)

    l_min = max(xfade_n + SR // 10, target_l - search_n)
    l_max = min(len(x) - xfade_n - 1, target_l + search_n)
    assert l_max > l_min, (
        f"Clip too short ({len(x)/SR:.2f}s) for target_dur={target_dur}s + xfade={xfade_sec}s"
    )

    mono = np.mean(x, axis=1)
    head = mono[:xfade_n]
    head_norm = np.linalg.norm(head) + 1e-12

    # Fast FFT cross-correlation over [l_min, l_max + xfade_n]
    region = mono[l_min:l_max + xfade_n]
    # Correlation sum_{k=0}^{xfade_n-1} head[k] * region[offset + k]
    n_fft = 1 << int(np.ceil(np.log2(len(region) + xfade_n)))
    corr_full = np.fft.irfft(
        np.fft.rfft(region, n=n_fft) * np.conj(np.fft.rfft(head, n=n_fft)),
        n=n_fft,
    )
    n_cand = l_max - l_min + 1
    corr = corr_full[:n_cand]

    # Normalize by local tail energy so we match phase, not just loud spots
    region_sq = region ** 2
    csum = np.concatenate([[0.0], np.cumsum(region_sq)])
    tail_norm = np.sqrt(np.maximum(csum[xfade_n:xfade_n + n_cand] - csum[:n_cand], 1e-12))
    ncc = corr / (head_norm * tail_norm)

    best_idx = int(np.argmax(ncc))
    best_l = l_min + best_idx
    best_score = float(ncc[best_idx])

    # Equal-power crossfade placed at start of loop:
    # loop[0] = x[L] continues seamlessly from loop[L-1] = x[L-1]
    # loop[xfade_n-1] = x[xfade_n-1] continues seamlessly into loop[xfade_n] = x[xfade_n]
    theta = np.linspace(0.0, 0.5 * np.pi, xfade_n, endpoint=False)[:, None]
    fade_in = np.sin(theta)
    fade_out = np.cos(theta)

    loop = x[:best_l].copy()
    loop[:xfade_n] = x[best_l:best_l + xfade_n] * fade_out + x[:xfade_n] * fade_in
    return loop, best_score


def add_periodic_pad(loop: np.ndarray, pad_sec: float = PAD_SEC) -> np.ndarray:
    pad_n = int(round(pad_sec * SR))
    return np.concatenate([loop[-pad_n:], loop, loop[:pad_n]], axis=0)


def pick_steadiest_window(x: np.ndarray, t_start: float, t_end: float, win_dur: float) -> tuple[float, float]:
    """Select sub-window inside [t_start, t_end] with lowest RMS variance and no spikes."""
    i0 = int(t_start * SR)
    i1 = int(t_end * SR)
    sub = np.mean(x[i0:i1], axis=1)
    blk = int(0.25 * SR)
    win_n = int(win_dur * SR)
    step = int(0.25 * SR)

    best_score = float("inf")
    best_a = t_start
    for s in range(0, len(sub) - win_n + 1, step):
        seg = sub[s:s + win_n]
        n_blk = len(seg) // blk
        rms_blocks = np.array([
            np.sqrt(np.mean(seg[j * blk:(j + 1) * blk] ** 2))
            for j in range(n_blk)
        ])
        mean_rms = float(np.mean(rms_blocks)) + 1e-12
        cv = float(np.std(rms_blocks)) / mean_rms
        crest = float(np.max(np.abs(seg))) / mean_rms
        score = cv + 0.03 * crest
        if score < best_score:
            best_score = score
            best_a = t_start + s / SR
    return best_a, best_a + win_dur


def main() -> None:
    parser = argparse.ArgumentParser(description="Build clean diesel & cabin MP3 loops for Nyetir")
    parser.add_argument("--gopro", type=Path, default=DEFAULT_GOPRO)
    parser.add_argument("--zip", dest="zip_path", type=Path, default=DEFAULT_ZIP)
    parser.add_argument("--qc-dir", type=Path, default=None, help="Optional dir for 3x loop QC MP3s")
    args = parser.parse_args()

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    if args.qc_dir:
        args.qc_dir.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory() as td:
        td_path = Path(td)
        wa_dir = td_path / "wa"
        wa_dir.mkdir()
        with zipfile.ZipFile(args.zip_path, "r") as zf:
            zf.extract(WA1_NAME, wa_dir)
            zf.extract(WA2_NAME, wa_dir)

        wa1_wav = td_path / "wa1.wav"
        wa2_wav = td_path / "wa2.wav"
        gopro_wav = td_path / "gopro.wav"

        print("Extracting source WAVs...")
        extract_wav(wa_dir / WA1_NAME, wa1_wav, channels=1, sr=SR)
        extract_wav(wa_dir / WA2_NAME, wa2_wav, channels=1, sr=SR)
        extract_wav(args.gopro, gopro_wav, channels=2, sr=SR)

        wa1 = read_wav_float(wa1_wav)
        wa2 = read_wav_float(wa2_wav)
        gopro = read_wav_float(gopro_wav)

    info = {"pad": PAD_SEC, "sampleRate": SR, "loops": {}}

    def finalize_and_save(key: str, filename: str, loop: np.ndarray, base_hz: float | None = None):
        padded = add_periodic_pad(loop, PAD_SEC)
        out_path = OUT_DIR / filename
        write_mp3(padded, out_path, bitrate="128k")
        dur = len(loop) / SR
        entry = {"file": filename, "dur": round(dur, 6)}
        if base_hz is not None:
            entry["baseHz"] = round(base_hz, 2)
        info["loops"][key] = entry
        rms_db = 20 * np.log10(float(np.sqrt(np.mean(loop ** 2))) + 1e-12)
        peak_db = 20 * np.log10(float(np.max(np.abs(loop))) + 1e-12)
        size_kb = out_path.stat().st_size / 1024.0
        hz_txt = f"  baseHz={base_hz:.2f}" if base_hz else ""
        print(f"  -> {filename}: dur={dur:.3f}s  rms={rms_db:.1f}dB  peak={peak_db:.1f}dB  size={size_kb:.1f}KB{hz_txt}")
        if args.qc_dir:
            qc_arr = np.concatenate([loop, loop, loop], axis=0)
            write_mp3(qc_arr, args.qc_dir / f"qc_{filename}", bitrate="128k")

    # 1. mesin-diam.mp3 (diesel idle from wa1, strictly within 33.0s - 46.5s)
    print("\n[1/4] Building mesin-diam.mp3...")
    t0, t1 = pick_steadiest_window(wa1, 33.0, 46.5, 3.6)
    print(f"  selected steady window: {t0:.2f}s - {t1:.2f}s")
    diam_raw = wa1[int(t0 * SR):int(t1 * SR)]
    diam_flt = bandpass_filter(diam_raw, hp_hz=25.0, lp_hz=9500.0)
    diam_lvl = slow_rms_level(diam_flt, window_sec=0.5, gain_min=0.75, gain_max=1.35)
    diam_loop, ncc = make_seamless_loop(diam_lvl, target_dur=2.8, xfade_sec=0.35, search_sec=0.16)
    print(f"  loop phase align NCC={ncc:.3f}")
    diam_loop = normalize_and_limit(diam_loop, target_rms_db=-16.0, ceiling_db=-1.5)
    diam_hz = estimate_dominant_hz(diam_loop[:, 0], 45.0, 80.0)
    finalize_and_save("diam", "mesin-diam.mp3", diam_loop, diam_hz)

    # 2. mesin-sedang.mp3 (mid-rev from wa2, 2.40s - 3.55s, de-ticked & pitch-stabilized to 108.5 Hz)
    print("\n[2/4] Building mesin-sedang.mp3...")
    sedang_raw = wa2[int(2.40 * SR):int(3.55 * SR)]
    sedang_flt = bandpass_filter(sedang_raw, hp_hz=28.0, lp_hz=2800.0)
    sedang_stab, f_min, f_max = pitch_stabilize(sedang_flt, 85.0, 130.0, f_target=108.5, poly_deg=2)
    print(f"  pitch sweep {f_min:.1f}-{f_max:.1f}Hz -> stabilized to 108.5Hz (len={len(sedang_stab)/SR:.2f}s)")
    sedang_clean = suppress_percussive_ticks(sedang_stab, freq_start_hz=450.0, strength=2.8)
    sedang_lvl = slow_rms_level(sedang_clean, window_sec=0.4, gain_min=0.75, gain_max=1.35)
    target_d = min(1.15, len(sedang_lvl) / SR - 0.30)
    sedang_loop, ncc = make_seamless_loop(sedang_lvl, target_dur=target_d, xfade_sec=0.25, search_sec=0.05)
    print(f"  loop phase align NCC={ncc:.3f}")
    sedang_loop = normalize_and_limit(sedang_loop, target_rms_db=-16.0, ceiling_db=-1.5)
    sedang_hz = estimate_dominant_hz(sedang_loop[:, 0], 85.0, 130.0)
    finalize_and_save("sedang", "mesin-sedang.mp3", sedang_loop, sedang_hz)

    # 3. mesin-gas.mp3 (peak load roar from wa2, 3.45s - 4.62s, pitch-stabilized to 111.5 Hz)
    print("\n[3/4] Building mesin-gas.mp3...")
    gas_raw = wa2[int(3.45 * SR):int(4.62 * SR)]
    gas_flt = bandpass_filter(gas_raw, hp_hz=30.0, lp_hz=11000.0)
    gas_stab, f_min, f_max = pitch_stabilize(gas_flt, 85.0, 130.0, f_target=111.5, poly_deg=2)
    print(f"  pitch sweep {f_min:.1f}-{f_max:.1f}Hz -> stabilized to 111.5Hz (len={len(gas_stab)/SR:.2f}s)")
    gas_lvl = slow_rms_level(gas_stab, window_sec=0.4, gain_min=0.75, gain_max=1.35)
    target_d = min(0.90, len(gas_lvl) / SR - 0.25)
    gas_loop, ncc = make_seamless_loop(gas_lvl, target_dur=target_d, xfade_sec=0.22, search_sec=0.04)
    print(f"  loop phase align NCC={ncc:.3f}")
    gas_loop = normalize_and_limit(gas_loop, target_rms_db=-15.0, ceiling_db=-1.5)
    gas_hz = estimate_dominant_hz(gas_loop[:, 0], 85.0, 130.0)
    finalize_and_save("gas", "mesin-gas.mp3", gas_loop, gas_hz)

    # 4. kabin.mp3 (stereo interior rumble from GoPro, STRICTLY 0.40s - 3.85s)
    print("\n[4/4] Building kabin.mp3...")
    kabin_raw = gopro[int(0.40 * SR):int(3.85 * SR)]
    kabin_flt = bandpass_filter(kabin_raw, hp_hz=28.0, lp_hz=4200.0)
    kabin_lvl = slow_rms_level(kabin_flt, window_sec=0.5, gain_min=0.75, gain_max=1.35)
    kabin_loop, ncc = make_seamless_loop(kabin_lvl, target_dur=2.80, xfade_sec=0.50, search_sec=0.14)
    print(f"  loop phase align NCC={ncc:.3f}")
    kabin_loop = normalize_and_limit(kabin_loop, target_rms_db=-18.0, ceiling_db=-2.0)
    finalize_and_save("kabin", "kabin.mp3", kabin_loop)

    info_path = OUT_DIR / "info.json"
    if info_path.exists():  # yang dibuat alat/decit.py dan alat/benturan.py tetap dipakai
        lama = json.loads(info_path.read_text(encoding="utf-8"))
        if "decit" in lama["loops"]:
            info["loops"]["decit"] = lama["loops"]["decit"]
        if "benturan" in lama:
            info["benturan"] = lama["benturan"]
    info_path.write_text(json.dumps(info, indent=2) + "\n", encoding="utf-8")
    total_kb = sum(p.stat().st_size for p in OUT_DIR.glob("*.mp3")) / 1024.0
    print(f"\nDone! Wrote {info_path} | Total MP3 size: {total_kb:.1f} KB")


if __name__ == "__main__":
    main()
