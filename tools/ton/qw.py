#!/usr/bin/env python3
"""qw.py - Sprachwerkstatt: Qwen3-TTS (Apache 2.0) nur mit onnxruntime und numpy.
   Q('design').entwirf(text, beschreibung, keim)  erfindet eine Stimme nach Beschreibung
   Q('sprich').sprich(text, ref, keim)            spricht mit einer so erfundenen Stimme
   Der Rechenweg folgt der Beschreibung des Modellpakets (iNdioNicarao/...-ONNX, Apache 2.0)."""
import json, os, time, math, numpy as np, onnxruntime as ort
from tokenizers import Tokenizer
W = os.environ.get('QWEN', 'qwen/'); SR = 24000
def _so(n, spin=True, arena=True):
    s = ort.SessionOptions(); s.intra_op_num_threads = n; s.inter_op_num_threads = 1; s.enable_cpu_mem_arena = arena
    if not spin: s.add_session_config_entry('session.intra_op.allow_spinning', '0')
    return s
bf = lambda a: (np.asarray(a, np.uint16).astype(np.uint32) << 16).view(np.float32)
OV = ort.OrtValue.ortvalue_from_numpy
def zieh(l, rng, T, k, p, rep=1.0, schon=None, sperr=None, eos=None):
    s = l.astype(np.float32, copy=True)
    if schon and rep != 1.0:
        i = np.fromiter(set(schon), int); v = s[i]; s[i] = np.where(v < 0, v * rep, v / rep)
    if sperr is not None: s[sperr] = -np.inf
    if eos is not None: s[eos] = -np.inf
    s /= T; o = np.argpartition(s, -k)[-k:]; o = o[np.argsort(s[o])[::-1]]; q = np.exp(s[o] - s[o[0]]); q /= q.sum(); c = np.cumsum(q); m = (c - q) < p; o, q = o[m], q[m] / q[m].sum()
    return int(o[min(len(o) - 1, int(np.searchsorted(np.cumsum(q), rng.random())))])
def mel_basis(sr=24000, n=1024, m=128, f1=12000.):
    fs, h0 = 200 / 3, 1000.; m0 = h0 / fs; ls = math.log(6.4) / 27; hz = lambda x: np.where(x >= m0, h0 * np.exp(ls * (x - m0)), fs * x); mm = m0 + math.log(f1 / h0) / ls; f = hz(np.linspace(0, mm, m + 2)); ff = np.fft.rfftfreq(n, 1 / sr); d = np.diff(f); r = f[:, None] - ff[None]; w = np.zeros((m, len(ff)), np.float32)
    for i in range(m): w[i] = np.maximum(0, np.minimum(-r[i] / d[i], r[i + 2] / d[i + 1]))
    return (w * (2 / (f[2:] - f[:-2]))[:, None]).astype(np.float32)
class Q:
    def __init__(s, art, threads=2):
        s.d = d = W + ('VoiceDesign' if art == 'design' else 'Base') + '/'; C = s.C = json.load(open(d + 'config.json')); t = C['talker_config']; s.h = t['hidden_size']; s.L = t['num_hidden_layers']; s.LC = t['code_predictor_config']['num_hidden_layers']; s.G = t['num_code_groups']; s.eos = t['codec_eos_token_id']; s.t = t
        s.sperr = np.zeros(t['vocab_size'], bool); s.sperr[-1024:] = True; s.sperr[s.eos] = False; s.tok = Tokenizer.from_file(d + 'tokenizer.json'); s.te = np.load(d + 'text_embed_bf16.npy', mmap_mode='r'); z = np.load(d + 'text_projection.npz'); s.p = [np.ascontiguousarray(z['fc1_w'].T, np.float32), z['fc1_b'].astype(np.float32), np.ascontiguousarray(z['fc2_w'].T, np.float32), z['fc2_b'].astype(np.float32)]
        s.ce = np.load(d + 'talker_codec_embed.npy'); s.ge = np.load(d + 'cp_codec_embeds.npy', mmap_mode='r'); I = lambda f, o: ort.InferenceSession(d + f, sess_options=o, providers=['CPUExecutionProvider']); s.I = I
        s.T = I('talker_q8.onnx', _so(threads)); s.B = I('cp_backbone_q8.onnx', _so(threads)); s.H = [I(f'cp_heads/head_{k}_q8.onnx', _so(1, False)) for k in range(s.G - 1)]; s.D = I('decoder_12hz_fp32.onnx', _so(threads, arena=False)); s.Ti = [i.name for i in s.T.get_inputs()]; s.To = [o.name for o in s.T.get_outputs()]; s.Bi = [i.name for i in s.B.get_inputs()]; s.Bo = [o.name for o in s.B.get_outputs()]
        e = np.zeros((1, t.get('num_key_value_heads', 8), 0, t.get('head_dim', 128)), np.float32); s.k0 = [OV(e) for _ in range(2 * s.L)]; s.c0 = [OV(e) for _ in range(2 * s.LC)]; s.p0 = OV(np.array([[0, 1]], np.int64)); s.pk = [OV(np.array([[k + 1]], np.int64)) for k in range(1, s.G - 1)]; s.ro = ort.RunOptions()
    def ids(s, x): return np.array([s.tok.encode(x, add_special_tokens=False).ids], np.int64)
    def pt(s, i): x = bf(s.te[i]); x = x @ s.p[0] + s.p[1]; x = x * (1 / (1 + np.exp(-np.clip(x, -60, 60)))); return (x @ s.p[2] + s.p[3]).astype(np.float32)
    def g(s, k, c): r = s.ge[k, c]; r = bf(r) if s.ge.dtype == np.uint16 else np.asarray(r, np.float32); return r.reshape(1, -1, s.h)
    def kopf(s, text, anweisung=None, spk=None, ref=None):
        C, t = s.C, s.t; sp = s.pt(np.array([[C['tts_bos_token_id'], C['tts_eos_token_id'], C['tts_pad_token_id']]])); bos, eos, pad = sp[:, :1], sp[:, 1:2], sp[:, 2:]; i = s.ids(f'<|im_start|>assistant\n{text}<|im_end|>\n<|im_start|>assistant\n'); de = t['codec_language_id']['german']
        a = [s.ce[np.array([[t['codec_think_id'], t['codec_think_bos_id'], de, t['codec_think_eos_id']]])]] + ([spk.reshape(1, 1, -1)] if spk is not None else []) + [s.ce[np.array([[t['codec_pad_id'], t['codec_bos_id']]])]]; ce = np.concatenate(a, 1)
        x = [s.pt(i[:, :3]), np.concatenate([np.repeat(pad, ce.shape[1] - 2, 1), bos], 1) + ce[:, :-1]]; tid = i[:, 3:-5]; cp = s.ce[t['codec_pad_id']].reshape(1, 1, -1); cb = s.ce[t['codec_bos_id']].reshape(1, 1, -1)
        if ref is not None: r = s.ids(f"<|im_start|>assistant\n{ref['text']}<|im_end|>\n")[:, 3:-2]; tid = np.concatenate([r, tid], 1)
        te = np.concatenate([s.pt(tid), eos], 1); x.append(te + cp)
        if ref is not None:
            c = ref['codes']; su = s.ce[c[:, 0]].reshape(1, -1, s.h).copy()
            for k in range(1, s.G): su += s.g(k - 1, c[:, k])
            x.append(np.concatenate([cb, su], 1) + pad)
        else: x.append(pad + cb)
        if anweisung: x.insert(0, s.pt(s.ids(f'<|im_start|>user\n{anweisung}<|im_end|>\n')))
        return np.ascontiguousarray(np.concatenate(x, 1), np.float32), pad
    def lauf(s, x, pad, keim, T=.8, k=50, p=.9, rep=1.05, mehr=260):
        rng = np.random.default_rng(keim); n = x.shape[1]; o = s.T.run_with_ort_values(s.To, dict(zip(s.Ti, [OV(x), OV(np.ones((1, n), np.int64)), OV(np.arange(n, dtype=np.int64)[None])] + s.k0)), s.ro); F, G0 = [], []
        for st in range(mehr):
            l, h, kv = o[0].numpy()[0, 0], o[1].numpy(), o[2:]; c = zieh(l, rng, T, k, p, rep, G0, s.sperr, s.eos if st < 2 else None); G0.append(c)
            if c == s.eos: break
            e = s.ce[c].reshape(1, 1, -1); su = e.copy(); C = [c]; b = s.B.run_with_ort_values(s.Bo, dict(zip(s.Bi, [OV(np.ascontiguousarray(np.concatenate([h, e], 1), np.float32)), s.p0] + s.c0)), s.ro)
            for j in range(s.G - 1):
                q = zieh(s.H[j].run_with_ort_values(['logits'], {'last_hidden': b[0]}, s.ro)[0].numpy()[0, 0], rng, T, k, p); C.append(q); v = s.g(j, q); su += v
                if j < s.G - 2: b = s.B.run_with_ort_values(s.Bo, dict(zip(s.Bi, [OV(np.ascontiguousarray(v, np.float32)), s.pk[j]] + list(b[1:]))), s.ro)
            F.append(C); m = n + st; o = s.T.run_with_ort_values(s.To, dict(zip(s.Ti, [OV(np.ascontiguousarray(su + pad, np.float32)), OV(np.ones((1, m + 1), np.int64)), OV(np.array([[m]], np.int64))] + list(kv))), s.ro)
        return np.array(F, np.int64).reshape(-1, s.G)
    def ton(s, F, vor=None):
        if not len(F): return np.zeros(0, np.float32)
        a = F if vor is None else np.concatenate([vor[-25:], F]); w = s.D.run(['wav'], {'audio_codes': a.T[None]})[0][0, 0]; return w[(0 if vor is None else min(25, len(vor)) * 1920):]
    def entwirf(s, text, was, keim=1, **k): x, pad = s.kopf(text, was); return s.ton(s.lauf(x, pad, keim, **k))
    def merke(s, wav, text):
        w = np.asarray(wav, np.float32); pd = 384; y = np.pad(w, (pd, pd), 'reflect'); n = 1 + (len(y) - 1024) // 256; fr = np.stack([y[i * 256:i * 256 + 1024] for i in range(n)]); han = .5 - .5 * np.cos(2 * np.pi * np.arange(1024) / 1024); S = np.fft.rfft(fr * han, axis=-1); m = np.log(np.maximum(np.sqrt(np.abs(S) ** 2 + 1e-9) @ mel_basis().T, 1e-5)).astype(np.float32)[None]
        spk = s.I('speaker_encoder.onnx', _so(2, arena=False)).run(['spk_emb'], {'mel': m})[0][0].astype(np.float32); c = s.I('speech_encoder_12hz.onnx', _so(2, arena=False)).run(['audio_codes'], {'input_values': w[None, None]})[0][0].astype(np.int64); return dict(spk=spk, codes=c, text=text)
    def sprich(s, text, ref, keim=1, nur_klang=False, **k): x, pad = s.kopf(text, None, ref['spk'], None if nur_klang else ref); F = s.lauf(x, pad, keim, **({'rep': 1.1} | k)); return s.ton(F, None if nur_klang else ref['codes'])
def schreib(f, w): import soundfile as sf; sf.write(f, np.clip(w, -1, 1), SR, subtype='PCM_16')
