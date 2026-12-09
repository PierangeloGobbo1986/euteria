// Whisper in the browser (3.9.0, the Lyrics tab; first on the test page of
// lab/): Transformers.js 3.8.1 and its ONNX Runtime Web, from jsDelivr, the
// models from Hugging Face, kept by the browser after the first time; loaded
// only when the lyrics are aligned. Two things: recognize() hears a window
// of the voice and says its words and where each starts; force() reads
// given words over a window and says where each starts. Both from the
// cross-attention of the decoder (its alignment heads, dynamic time
// warping): the "_timestamped" exports, which output it.

import { RATE } from "./lyrics-align.js";
import { tr } from "./i18n.js";

const TJS_VERSION = "3.8.1";
const TJS_URL = `https://cdn.jsdelivr.net/npm/@huggingface/transformers@${TJS_VERSION}/dist/transformers.min.js`;

// The models offered, the files of each by what the computer can do: f16
// (WebGPU with 16-bit floats), gpu (WebGPU without), cpu (WebAssembly). mb:
// the download, once. The small one in 32 bits on any GPU (the encoder; the
// decoder in 4): the files most used with word times in the browser.
const SMALL_GPU = { encoder_model: "fp32", decoder_model_merged: "q4" };
export const MODELS = {
  small: {
    id: "onnx-community/whisper-small_timestamped",
    name: "Small (Whisper small)",
    label: "Whisper small",
    dtypes: { f16: SMALL_GPU, gpu: SMALL_GPU, cpu: { encoder_model: "q8", decoder_model_merged: "q8" } },
    mb: { f16: 586, gpu: 586, cpu: 249 },
  },
  turbo: {
    id: "onnx-community/whisper-large-v3-turbo_timestamped",
    name: "Large (Whisper large-v3 turbo)",
    label: "Whisper large-v3 turbo",
    dtypes: {
      f16: { encoder_model: "fp16", decoder_model_merged: "q4f16" },
      gpu: { encoder_model: "q4", decoder_model_merged: "q4" },
    },
    mb: { f16: 1464, gpu: 759 },
  },
};

const MAX_TOKENS = 440; // Whisper's decoder takes 448 at most

// What the browser offers: WebGPU, and 16-bit floats on it.
export async function gpuSupport() {
  try {
    if (!("gpu" in navigator)) return null;
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) return null;
    return { f16: adapter.features.has("shader-f16") };
  } catch {
    return null;
  }
}

// The kind of files a model would load here: "f16", "gpu", "cpu" (null: not
// here).
export async function kindFor(model, cpu = false) {
  const gpu = cpu ? null : await gpuSupport();
  const kind = gpu ? (gpu.f16 ? "f16" : "gpu") : "cpu";
  return MODELS[model].dtypes[kind] ? kind : null;
}

// Loads a model. onProgress({ file, loaded, total, status }) while it
// downloads.
export async function loadEngine({ model = "small", cpu = false, onProgress = () => {} } = {}) {
  const spec = MODELS[model];
  const kind = await kindFor(model, cpu);
  if (!kind) throw new Error(tr("This model needs the GPU (WebGPU) of Chrome or Edge on a computer."));
  const T = await import(TJS_URL);
  T.env.allowLocalModels = false;
  const pipe = await T.pipeline("automatic-speech-recognition", spec.id, {
    device: kind === "cpu" ? "wasm" : "webgpu",
    dtype: spec.dtypes[kind],
    progress_callback: (p) => onProgress(p),
  });
  const cfg = pipe.model.generation_config;
  const vocab = pipe.tokenizer.model.vocab;
  const eos = Number(cfg.eos_token_id);
  const special = Math.min(eos, Number(cfg.decoder_start_token_id));

  const head = (language) => {
    const lang = cfg.lang_to_id && cfg.lang_to_id[`<|${language}|>`];
    if (lang == null) throw new Error(tr("Whisper does not know the language {language}.", { language }));
    return [Number(cfg.decoder_start_token_id), Number(lang), Number(cfg.task_to_id.transcribe), Number(cfg.no_timestamps_token_id)];
  };

  // The features of a stretch of the voice (16 kHz), and how many of the
  // encoder's 1500 positions it fills (the cross-attention is cut there).
  const features = async (samples, from, to) => {
    const a = Math.max(0, Math.round(from * RATE));
    const b = Math.min(samples.length, Math.round(to * RATE), a + 30 * RATE);
    const slice = samples.slice(a, b);
    const { input_features } = await pipe.processor(slice);
    return { input_features, frames: Math.max(1, Math.min(1500, Math.ceil(slice.length / 320))) };
  };

  // The words Whisper hears between from and to (s): [{ text, start, end }],
  // times in the song.
  async function recognize(samples, from, to, language) {
    const { input_features, frames } = await features(samples, from, to);
    const ids = head(language);
    const out = await pipe.model.generate({
      inputs: input_features,
      decoder_input_ids: ids,
      return_token_timestamps: true,
      num_frames: frames,
      max_new_tokens: 200,
    });
    const seq = out.sequences.tolist()[0].map(Number);
    const times = out.token_timestamps.tolist()[0];
    const words = [];
    let cur = null;
    let k = ids.length;
    for (; k < seq.length; k++) {
      const id = seq[k];
      if (id === eos) break; // the end
      if (id >= special) continue; // a special token (a time, a language): no word
      const piece = vocab[id] || "";
      if (!cur || piece.startsWith("Ġ")) {
        cur = { ids: [id], start: from + times[k] };
        words.push(cur);
      } else cur.ids.push(id);
    }
    const endTime = from + (k < times.length ? times[k] : to - from);
    for (let w = 0; w < words.length; w++) {
      words[w].text = pipe.tokenizer.decode(words[w].ids, { skip_special_tokens: true }).trim();
      words[w].end = w + 1 < words.length ? words[w + 1].start : Math.max(words[w].start, endTime);
      delete words[w].ids;
    }
    return words.filter((w) => w.text);
  }

  // Where each of the words given (their text) starts, read by Whisper over
  // the stretch from..to (s): times in the song.
  async function force(samples, from, to, language, texts) {
    const { input_features, frames } = await features(samples, from, to);
    const ids = head(language);
    const firsts = [];
    for (const text of texts) {
      const t = pipe.tokenizer.encode(" " + text, { add_special_tokens: false }).map(Number);
      firsts.push(ids.length);
      ids.push(...(t.length ? t : [Number(cfg.no_timestamps_token_id)]));
    }
    if (ids.length > MAX_TOKENS) throw new Error(tr("Too many words in one stretch of the song ({n}).", { n: texts.length }));
    const out = await pipe.model.generate({
      inputs: input_features,
      decoder_input_ids: ids,
      return_token_timestamps: true,
      num_frames: frames,
      max_new_tokens: 1,
    });
    const times = out.token_timestamps.tolist()[0];
    return firsts.map((k) => from + times[k]);
  }

  return {
    info: { model, id: spec.id, kind, device: kind === "cpu" ? "wasm" : "webgpu", dtype: spec.dtypes[kind], transformers: TJS_VERSION },
    recognize,
    force,
    dispose: () => pipe.dispose && pipe.dispose(),
  };
}
