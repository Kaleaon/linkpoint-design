// D259 (P4, A-list item 10): the Local Asset Upload Studio — Android
// 6bb511b5's AssetUploadLogic.kt + AssetUploadPreviewCards.kt +
// MeshUploadDialog.kt (AssetUploadScreen, "Local Asset Upload Studio").
// Mirrors the vanilla constants in docs/index.html exactly; check.py
// asserts the two sides identical. Sample files stand in for the device
// picker — the mockup has no file system — but kind detection runs the
// same decision tree Android's detectKind runs: extension first, then
// the leading magic bytes, never the extension alone.
export const UPLOAD_KINDS = [
  { key: "MESH", shortLabel: "3D Mesh", icon: "box", title: "3D Mesh (.dae → glTF 2.0 / .glb)", extensions: ".dae, .glb, .gltf", hint: "Collada (.dae) models are automatically converted to spec-compliant glTF 2.0 (.glb) and validated before uploading to the grid.", cost: 10, folderType: 49, folderLabel: "Objects / Meshes" },
  { key: "IMAGE", shortLabel: "Image", icon: "image", title: "Texture / Image", extensions: ".png, .jpg, .webp, .tga, .j2k", hint: "Select via zero-permission Android Photo Picker or Document Picker. Power-of-two dimensions (e.g. 512×512, 1024×1024) work best in-world.", cost: 10, folderType: 0, folderLabel: "Textures" },
  { key: "ANIMATION", shortLabel: "Animation", icon: "person-standing", title: "Avatar Animation", extensions: ".anim, .bvh", hint: "Second Life binary .anim or Biovision Hierarchy (.bvh) motion capture files for avatar playback.", cost: 10, folderType: 20, folderLabel: "Animations" },
  { key: "SOUND", shortLabel: "Sound", icon: "audio-lines", title: "Audio Clip", extensions: ".wav, .ogg", hint: "Uncompressed 16-bit PCM .wav or .ogg clips (44.1 kHz, up to 30 seconds on Second Life / OpenSim).", cost: 10, folderType: 1, folderLabel: "Sounds" },
  { key: "MATERIAL", shortLabel: "Material", icon: "sparkles", title: "PBR Material (glTF)", extensions: ".gltf, .json", hint: "glTF 2.0 PBR Metallic-Roughness material JSON asset (AT_MATERIAL = 57) for prims and meshes.", cost: 0, folderType: 57, folderLabel: "Materials" },
  { key: "TEXT", shortLabel: "Notecard / LSL", icon: "file-text", title: "Notecard or LSL Script", extensions: ".txt, .lsl", hint: "Plain UTF-8 text uploaded as a Notecard (.txt) or Linden Scripting Language source (.lsl).", cost: 0, folderType: 7, folderLabel: "Notecards / Scripts" },
];

// Android's PipelineStageBadge labels, verbatim (PreviewCards).
export const UPLOAD_STAGES = {
  NO_FILE: "Idle",
  COLLADA_LOADED_PENDING_CONVERSION: "Needs glTF Convert",
  CONVERTING_COLLADA_TO_GLTF: "Converting…",
  GLTF_READY: "glTF 2.0 Ready",
  DIRECT_GLTF_READY: "glTF Ready",
  CONVERSION_FAILED: "Error",
};

export const UPLOAD_MAX_NAME = 63;
export const UPLOAD_MAX_DESC = 127;
export const UPLOAD_MAX_RECEIPTS = 10;
export const UPLOAD_DEFAULT_DESC = "Uploaded from Linkpoint";

export const UPLOAD_PERM_TRANSFER = 0x2000;
export const UPLOAD_PERM_MODIFY = 0x4000;
export const UPLOAD_PERM_COPY = 0x8000;
export const UPLOAD_PERM_MOVE = 0x80000;

// Android's nextOwnerPermissionsMask: SL enforces at least Copy OR
// Transfer on next-owner permissions; fall back to Transfer if both off.
export function uploadNextOwnerMask(modify, copy, transfer) {
  const effTransfer = !copy && !transfer ? true : transfer;
  let mask = UPLOAD_PERM_MOVE;
  if (modify) mask = mask | UPLOAD_PERM_MODIFY;
  if (copy) mask = mask | UPLOAD_PERM_COPY;
  if (effTransfer) mask = mask | UPLOAD_PERM_TRANSFER;
  return mask;
}

// Android's AssetUploadLogic.formatByteSize / formatDuration, verbatim.
export function uploadFormatByteSize(bytes) {
  const b = Number(bytes) || 0;
  if (b < 1024) return b + " B";
  if (b < 1024 * 1024) return (b / 1024).toFixed(1) + " KB";
  return (b / (1024 * 1024)).toFixed(2) + " MB";
}

export function uploadFormatDuration(sec) {
  if (sec == null || !isFinite(sec) || Math.abs(sec) > 86400) return "—";
  return sec.toFixed(2) + "s";
}

// Android's AssetUploadLogic.detectKind, reduced to the mockup's
// sample set: the magic evidence each sample carries is its `magic`
// field (the leading bytes Android actually reads).
export function uploadDetectKind(fileName, magic, fallback) {
  const lower = String(fileName || "").toLowerCase();
  const m = String(magic || "");
  if (lower.endsWith(".dae") || m.indexOf("<COLLADA") !== -1) return "MESH";
  if (lower.endsWith(".glb") || m === "glTF") return "MESH";
  if (lower.endsWith(".gltf")) return m.indexOf("meshes") !== -1 ? "MESH" : "MATERIAL";
  if (lower.endsWith(".json") && m.indexOf("pbrMetallicRoughness") !== -1) return "MATERIAL";
  if (/\.(png|jpg|jpeg|webp|tga|j2k|jp2|bmp)$/.test(lower) || m === "PNG" || m === "JPEG") return "IMAGE";
  if (lower.endsWith(".anim") || lower.endsWith(".bvh") || m === "HIERARCHY") return "ANIMATION";
  if (lower.endsWith(".wav") || lower.endsWith(".ogg") || m === "RIFF/WAVE" || m === "OggS") return "SOUND";
  if (lower.endsWith(".lsl") || lower.endsWith(".txt")) return "TEXT";
  return fallback;
}

// Android's AssetUploadScreen submit-button labels, verbatim logic.
export function uploadSubmitLabel(kindKey, stage, isColladaSource) {
  const kind = UPLOAD_KINDS.find((k) => k.key === kindKey) || UPLOAD_KINDS[0];
  const costLabel = kind.cost > 0 ? "L$" + kind.cost : "Free";
  if (kindKey === "MESH" && stage === "COLLADA_LOADED_PENDING_CONVERSION") return "Convert .dae to glTF Before Upload";
  if (kindKey === "MESH" && stage === "CONVERTING_COLLADA_TO_GLTF") return "Converting Collada → glTF 2.0…";
  if (kindKey === "MESH" && isColladaSource) return "Upload Converted Mesh to Grid (" + costLabel + ")";
  return "Upload " + kind.shortLabel + " to Grid (" + costLabel + ")";
}

// Android's isReadyForGridUpload, reduced to the mockup's sample set.
export function uploadIsReady(kindKey, stage, sample) {
  if (!sample || sample.broken) return false;
  if (kindKey === "MESH") {
    if (sample.collada) return stage === "GLTF_READY";
    return stage === "DIRECT_GLTF_READY";
  }
  return true;
}

// The asset-centre type string (free text in the old centre, row type
// in the asset list) maps onto a studio kind the same way in both
// renderers.
export function uploadKindForType(type) {
  const t = String(type || "").toLowerCase();
  if (t.indexOf("texture") !== -1 || t.indexOf("image") !== -1) return "IMAGE";
  if (t.indexOf("sound") !== -1 || t.indexOf("audio") !== -1) return "SOUND";
  if (t.indexOf("anim") !== -1) return "ANIMATION";
  if (t.indexOf("material") !== -1) return "MATERIAL";
  if (t.indexOf("notecard") !== -1 || t.indexOf("script") !== -1 || t.indexOf("lsl") !== -1) return "TEXT";
  return "MESH";
}

export function uploadFirstSampleForKind(kind) {
  const s = UPLOAD_SAMPLES.find((x) => x.kind === kind);
  return s ? s.file : null;
}

// The mockup's sample files — one per inspection shape Android shows,
// plus the deliberately broken .dae that exercises CONVERSION_FAILED
// and a 32.5s / 48kHz clip that exercises the sound warning banner.
// Inspection payloads mirror Android's AssetInspection fields exactly.
export const UPLOAD_SAMPLES = [
  { file: "sunset-lamp.dae", kind: "MESH", size: 2516582, magic: "<COLLADA", collada: true,
    mesh: { sourceUpAxis: "Z_UP", unitMeter: 1.0, authoringTool: "Blender 4.2", glbBytes: 1887436, materials: 3, conversionMs: 142, faces: 4, verts: 1284, tris: 2412, llMeshBytes: 1153433, healthy: true, anomalies: [], gltfJson: "{\n  \"asset\": { \"version\": \"2.0\", \"generator\": \"Linkpoint ColladaToGltf\" },\n  \"scene\": 0,\n  \"scenes\": [ { \"nodes\": [ 0 ] } ],\n  \"nodes\": [ { \"mesh\": 0, \"name\": \"Sunset Lamp\" } ],\n  \"meshes\": [ { \"name\": \"Sunset Lamp\", \"primitives\": [ { \"attributes\": { \"POSITION\": 0, \"NORMAL\": 1, \"TEXCOORD_0\": 2 }, \"indices\": 3, \"material\": 0 } ] } ],\n  \"materials\": [ { \"name\": \"Brass\", \"pbrMetallicRoughness\": { \"baseColorFactor\": [ 0.72, 0.55, 0.26, 1.0 ], \"metallicFactor\": 1.0, \"roughnessFactor\": 0.35 } } ]\n}" } },
  { file: "avatar-mesh.glb", kind: "MESH", size: 3250585, magic: "glTF", collada: false,
    mesh: { sourceUpAxis: null, unitMeter: null, authoringTool: null, glbBytes: 3250585, materials: 2, conversionMs: null, faces: 6, verts: 4096, tris: 7808, llMeshBytes: 2306867, healthy: true, anomalies: [], gltfJson: null } },
  { file: "broken-mesh.dae", kind: "MESH", size: 184320, magic: "<COLLADA", collada: true, broken: true, mesh: null },
  { file: "grass-texture.png", kind: "IMAGE", size: 1468006, magic: "PNG",
    image: { format: "PNG", w: 1024, h: 1024, pot: true } },
  { file: "banner-512x300.jpg", kind: "IMAGE", size: 98304, magic: "JPEG",
    image: { format: "JPEG", w: 512, h: 300, pot: false } },
  { file: "wave-hello.bvh", kind: "ANIMATION", size: 245760, magic: "HIERARCHY",
    animation: { format: "Biovision Hierarchy (.bvh)", joints: 12, frames: 60, duration: 2.0, priority: null, warning: null } },
  { file: "chime.wav", kind: "SOUND", size: 88200, magic: "RIFF/WAVE",
    sound: { format: "RIFF WAVE (.wav)", channels: 1, sampleRate: 44100, bits: 16, duration: 1.0, warning: null } },
  { file: "long-clip.wav", kind: "SOUND", size: 6240000, magic: "RIFF/WAVE",
    sound: { format: "RIFF WAVE (.wav)", channels: 2, sampleRate: 48000, bits: 16, duration: 32.5, warning: "Clip is 32.5s; Second Life limits sound uploads to 30 seconds." } },
  { file: "brass-pbr.json", kind: "MATERIAL", size: 2150, magic: "pbrMetallicRoughness",
    material: { baseColor: [0.72, 0.55, 0.26, 1.0], metallic: 1.0, roughness: 0.35, alphaMode: "OPAQUE" } },
  { file: "greet.lsl", kind: "TEXT", size: 612, magic: "default/state_entry",
    text: { isLsl: true, lines: 24, chars: 612, snippet: "default\n{\n    state_entry()\n    {\n        llSay(0, \"Hello, world!\");\n    }\n\n    touch_start(integer total_number)" } },
];
