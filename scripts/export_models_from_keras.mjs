import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';
import h5wasm from 'h5wasm';

const MODELS_DIR = path.resolve(process.cwd(), 'public/models');

/**
 * Extracts mean_, var_, scale_ float64 arrays from a scikit-learn StandardScaler .joblib file
 * saved with joblib.numpy_pickle (alignment = 16).
 */
function parseStandardScalerJoblib(filePath, expectedFeatures) {
  const buf = fs.readFileSync(filePath);
  const marker = Buffer.from([0x4b, 0x10, 0x75, 0x62]); // b'K\x10ub'
  const starts = [];
  let pos = 0;
  while (true) {
    const idx = buf.indexOf(marker, pos);
    if (idx === -1) break;
    const end = idx + marker.length;
    const padLen = buf[end];
    const arrStart = end + 1 + padLen;
    starts.push(arrStart);
    pos = end;
  }

  if (starts.length !== 3) {
    throw new Error(`Expected 3 numpy arrays (mean_, var_, scale_) in ${filePath}, found ${starts.length}`);
  }

  const readFloat64Array = (offset) => {
    const out = new Array(expectedFeatures);
    for (let i = 0; i < expectedFeatures; i++) {
      out[i] = buf.readDoubleLE(offset + i * 8);
    }
    return out;
  };

  const mean = readFloat64Array(starts[0]);
  const variance = readFloat64Array(starts[1]);
  const scale = readFloat64Array(starts[2]);

  // Sanity verify: scale[i] == sqrt(variance[i])
  let maxErr = 0;
  for (let i = 0; i < expectedFeatures; i++) {
    const err = Math.abs(scale[i] - Math.sqrt(variance[i]));
    if (err > maxErr) maxErr = err;
  }
  if (maxErr > 1e-9) {
    throw new Error(`Scaler validation failed for ${filePath}: max(|scale - sqrt(var)|) = ${maxErr}`);
  }

  return { mean, scale };
}

/**
 * Extracts classes_ string array from scikit-learn LabelEncoder .joblib file.
 */
function parseLabelEncoderJoblib(filePath, expectedCount) {
  const buf = fs.readFileSync(filePath);
  const str = buf.toString('latin1');
  // Check if UTF-32-LE fixed-width unicode array (e.g. 'U1') or pickle SHORT_BINUNICODE list
  if (str.includes('U1')) {
    const marker = Buffer.from([0x4b, 0x10, 0x75, 0x62]);
    const idx = buf.indexOf(marker);
    if (idx === -1) throw new Error(`Could not locate U1 array in ${filePath}`);
    const padLen = buf[idx + marker.length];
    const start = idx + marker.length + 1 + padLen;
    const classes = [];
    for (let i = 0; i < expectedCount; i++) {
      const codePoint = buf.readUInt32LE(start + i * 4);
      classes.push(String.fromCodePoint(codePoint));
    }
    return classes;
  }

  // Object dtype (O8): pickle list starts with ']\x94(' and ends with 'e' before 't\x94b.'
  const listStart = buf.indexOf(Buffer.from([0x5d, 0x94, 0x28]));
  const scanFrom = listStart !== -1 ? listStart + 3 : 0;
  const classes = [];
  for (let i = scanFrom; i < buf.length - 3; i++) {
    if (buf[i] === 0x65 && buf[i + 1] === 0x74) break; // 'et' ends the list
    if (buf[i] === 0x8c && buf[i + 1] === 0x01 && buf[i + 3] === 0x94) {
      const ch = String.fromCharCode(buf[i + 2]);
      if (/^[A-Z]$/.test(ch)) {
        classes.push(ch);
      }
    }
  }
  if (classes.length !== expectedCount) {
    throw new Error(`Expected ${expectedCount} classes in ${filePath}, parsed ${classes.length}`);
  }
  return classes;
}

async function extractKerasBundle(kerasFile, scalerFile, encoderFile, expectedInputDim, expectedOutputDim, outFile) {
  const { FS } = await h5wasm.ready;
  const kerasBuf = fs.readFileSync(path.join(MODELS_DIR, kerasFile));
  const zip = await JSZip.loadAsync(kerasBuf);
  const config = JSON.parse(await zip.file('config.json').async('string'));
  const metadata = JSON.parse(await zip.file('metadata.json').async('string'));
  const h5Bytes = await zip.file('model.weights.h5').async('uint8array');

  const tmpH5 = `/tmp_${kerasFile}.h5`;
  FS.writeFile(tmpH5, h5Bytes);
  const h5 = new h5wasm.File(tmpH5, 'r');

  const layers = [];
  for (const layerCfg of config.config.layers) {
    const cls = layerCfg.class_name;
    const cfg = layerCfg.config;
    const name = cfg.name;

    if (cls === 'Dense') {
      const kernelDs = h5.get(`layers/${name}/vars/0`);
      const biasDs = h5.get(`layers/${name}/vars/1`);
      layers.push({
        type: 'Dense',
        name,
        inputDim: kernelDs.shape[0],
        units: kernelDs.shape[1],
        activation: cfg.activation,
        kernel: Array.from(kernelDs.value),
        bias: Array.from(biasDs.value),
      });
    } else if (cls === 'BatchNormalization') {
      const gamma = Array.from(h5.get(`layers/${name}/vars/0`).value);
      const beta = Array.from(h5.get(`layers/${name}/vars/1`).value);
      const movingMean = Array.from(h5.get(`layers/${name}/vars/2`).value);
      const movingVariance = Array.from(h5.get(`layers/${name}/vars/3`).value);
      layers.push({
        type: 'BatchNormalization',
        name,
        units: gamma.length,
        epsilon: cfg.epsilon ?? 0.001,
        gamma,
        beta,
        movingMean,
        movingVariance,
      });
    }
  }

  h5.close();

  const scaler = parseStandardScalerJoblib(path.join(MODELS_DIR, scalerFile), expectedInputDim);
  const classes = parseLabelEncoderJoblib(path.join(MODELS_DIR, encoderFile), expectedOutputDim);

  const bundle = {
    sourceModel: kerasFile,
    sourceScaler: scalerFile,
    sourceEncoder: encoderFile,
    kerasVersion: metadata.keras_version,
    dateSaved: metadata.date_saved,
    inputDim: expectedInputDim,
    outputDim: expectedOutputDim,
    classes,
    scaler,
    layers,
  };

  const outPath = path.join(MODELS_DIR, outFile);
  fs.writeFileSync(outPath, JSON.stringify(bundle));
  console.log(`Exported ${outFile}: layers=${layers.length}, classes=${classes.join(',')}, size=${fs.statSync(outPath).size} bytes`);
}

await extractKerasBundle(
  'signova_static_ann.keras',
  'scaler.joblib',
  'label_encoder.joblib',
  63,
  26,
  'static_ann_bundle.json'
);

await extractKerasBundle(
  'signova_temporal_ann.keras',
  'temporal_scaler.joblib',
  'temporal_label_encoder.joblib',
  1890,
  2,
  'temporal_ann_bundle.json'
);
