import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";
import Icon from "./Icon.jsx";
import FormInput from "./FormInput.jsx";
import FormSwitch from "./FormSwitch.jsx";
import {
  UPLOAD_KINDS,
  UPLOAD_STAGES,
  UPLOAD_SAMPLES,
  UPLOAD_MAX_NAME,
  UPLOAD_MAX_DESC,
  uploadFormatByteSize,
  uploadFormatDuration,
  uploadSubmitLabel,
  uploadIsReady,
} from "../data/upload.js";

// D259 (P4, A-list item 10): the Local Asset Upload Studio — Android's
// AssetUploadScreen (MeshUploadDialog.kt + AssetUploadPreviewCards.kt)
// as a sheet on Offline Grid. Same sheet shape as BugReportModal: the
// AccessibleDialogPortal owns Escape, the focus trap and focus return.
// The derivation mirrors the vanilla uploadStudio computed object in
// docs/index.html exactly (kinds, files, pipeline steps, telemetry,
// inspection rows, capability pill, permissions, submit labels,
// receipts); check.py asserts the two renderers agree on every value.
// The grid capability is the local grid itself (offlineRunning): the
// studio converts and saves .glb locally while the grid is stopped,
// and uploads only while it runs.
export default function UploadStudio() {
  const { state, actions } = useApp();
  const { V, t } = useTheme();

  const isOpen = !!state.uploadStudioOpen;
  if (!isOpen) return null;

  const kind =
    UPLOAD_KINDS.find((k) => k.key === state.uploadKind) || UPLOAD_KINDS[0];
  const sample =
    UPLOAD_SAMPLES.find((x) => x.file === state.uploadFile) || null;
  const isCollada = !!(sample && sample.collada);
  const stage = state.uploadStage || "NO_FILE";
  const stageBadge = UPLOAD_STAGES[stage] || "Idle";
  const stageColor =
    stage === "GLTF_READY" || stage === "DIRECT_GLTF_READY"
      ? V.ok
      : stage === "CONVERSION_FAILED"
        ? V.err
        : stage === "CONVERTING_COLLADA_TO_GLTF"
          ? V.pri
          : stage === "COLLADA_LOADED_PENDING_CONVERSION"
            ? V.warn
            : V.sec2;
  const gridOn = !!state.offlineRunning;
  const files = UPLOAD_SAMPLES.filter((x) => x.kind === kind.key);
  const imageSamples = UPLOAD_SAMPLES.filter((x) => x.kind === "IMAGE");

  const steps = [
    {
      n: "1",
      label: isCollada ? "Collada .dae" : "glTF Source",
      done: !!sample,
      active: stage === "COLLADA_LOADED_PENDING_CONVERSION",
    },
    {
      n: "2",
      label: "glTF 2.0 .glb",
      done: stage === "GLTF_READY" || stage === "DIRECT_GLTF_READY",
      active: stage === "CONVERTING_COLLADA_TO_GLTF",
    },
    {
      n: "3",
      label: "Grid LLMesh",
      done:
        !!(sample && sample.mesh && sample.mesh.llMeshBytes) &&
        (stage === "GLTF_READY" || stage === "DIRECT_GLTF_READY"),
      active: false,
    },
  ];

  const telemetry = [];
  if (
    sample &&
    sample.mesh &&
    (stage === "GLTF_READY" || stage === "DIRECT_GLTF_READY")
  ) {
    const m = sample.mesh;
    if (isCollada) {
      telemetry.push({
        label: "Source Axis / Unit",
        value:
          m.sourceUpAxis +
          " · " +
          m.unitMeter.toFixed(1) +
          "m (" +
          m.authoringTool +
          ")",
      });
      telemetry.push({
        label: "glTF 2.0 Binary (.glb)",
        value:
          uploadFormatByteSize(m.glbBytes) +
          " · " +
          m.materials +
          " material(s) · " +
          m.conversionMs +
          " ms",
      });
    } else {
      telemetry.push({
        label: "Source Payload",
        value: uploadFormatByteSize(sample.size),
      });
    }
    telemetry.push({
      label: "Geometry",
      value:
        m.faces + " face(s) · " + m.verts + " verts · " + m.tris + " tris",
    });
    telemetry.push({
      label: "Grid LLMesh Payload",
      value: uploadFormatByteSize(m.llMeshBytes),
    });
  }
  const hasTelemetry = telemetry.length > 0;
  const diagHealthy = !!(sample && sample.mesh && sample.mesh.healthy);
  const diagText = diagHealthy
    ? "3D Pre-Flight Check: Normals, winding, and UV coordinates look healthy."
    : "3D Pre-Flight Warning: " +
      ((sample && sample.mesh && sample.mesh.anomalies) || []).join(", ");

  let inspection = null;
  if (sample && sample.kind !== "MESH") {
    if (sample.kind === "IMAGE") {
      const im = sample.image;
      inspection = {
        title: "Image / Texture Pre-Flight",
        rows: [
          { label: "Format", value: im.format },
          {
            label: "Dimensions",
            value:
              im.w > 0 && im.h > 0
                ? im.w +
                  " × " +
                  im.h +
                  " px" +
                  (im.pot ? " (Power-of-2)" : " (Non-POT, grid may rescale)")
                : "—",
          },
          { label: "Payload Size", value: uploadFormatByteSize(sample.size) },
        ],
        warning: null,
        preview: { file: sample.file, label: im.w + " × " + im.h },
        swatch: null,
        swatchLabel: null,
        snippet: null,
      };
    } else if (sample.kind === "ANIMATION") {
      const an = sample.animation;
      const rows = [{ label: "Format", value: an.format }];
      if (an.joints != null)
        rows.push({ label: "Skeleton Joints", value: String(an.joints) });
      if (an.frames != null)
        rows.push({ label: "Frames", value: String(an.frames) });
      if (an.priority != null)
        rows.push({ label: "Priority", value: String(an.priority) });
      rows.push({ label: "Duration", value: uploadFormatDuration(an.duration) });
      rows.push({
        label: "Payload Size",
        value: uploadFormatByteSize(sample.size),
      });
      inspection = {
        title: "Animation Pre-Flight",
        rows,
        warning: an.warning,
        preview: null,
        swatch: null,
        swatchLabel: null,
        snippet: null,
      };
    } else if (sample.kind === "SOUND") {
      const so = sample.sound;
      const rows = [{ label: "Format", value: so.format }];
      if (so.channels != null)
        rows.push({
          label: "Channels",
          value:
            so.channels === 1
              ? "Mono (1)"
              : so.channels === 2
                ? "Stereo (2)"
                : String(so.channels),
        });
      if (so.sampleRate != null)
        rows.push({ label: "Sample Rate", value: so.sampleRate + " Hz" });
      if (so.bits != null)
        rows.push({ label: "Bit Depth", value: so.bits + "-bit" });
      rows.push({ label: "Duration", value: uploadFormatDuration(so.duration) });
      rows.push({
        label: "Payload Size",
        value: uploadFormatByteSize(sample.size),
      });
      inspection = {
        title: "Sound Pre-Flight",
        rows,
        warning: so.warning,
        preview: null,
        swatch: null,
        swatchLabel: null,
        snippet: null,
      };
    } else if (sample.kind === "MATERIAL") {
      const ma = sample.material;
      const bc = ma.baseColor;
      inspection = {
        title: "PBR Material Pre-Flight",
        rows: [
          {
            label: "Metallic / Roughness",
            value: ma.metallic.toFixed(2) + " / " + ma.roughness.toFixed(2),
          },
          { label: "Alpha Mode", value: ma.alphaMode },
          { label: "Payload Size", value: uploadFormatByteSize(sample.size) },
        ],
        warning: null,
        preview: null,
        swatch:
          "rgb(" +
          Math.round(bc[0] * 255) +
          ", " +
          Math.round(bc[1] * 255) +
          ", " +
          Math.round(bc[2] * 255) +
          ")",
        swatchLabel:
          "Base Color RGBA(" +
          bc[0].toFixed(2) +
          ", " +
          bc[1].toFixed(2) +
          ", " +
          bc[2].toFixed(2) +
          ", " +
          bc[3].toFixed(2) +
          ")",
        snippet: null,
      };
    } else if (sample.kind === "TEXT") {
      const tx = sample.text;
      inspection = {
        title: tx.isLsl ? "LSL Script Pre-Flight" : "Notecard Pre-Flight",
        rows: [
          {
            label: "Detected Type",
            value: tx.isLsl ? "LSL Script (.lsl)" : "Notecard (.txt)",
          },
          {
            label: "Lines / Characters",
            value: tx.lines + " lines · " + tx.chars + " chars",
          },
          { label: "Payload Size", value: uploadFormatByteSize(sample.size) },
        ],
        warning: null,
        preview: null,
        swatch: null,
        swatchLabel: null,
        snippet: tx.snippet,
      };
    }
  }

  const perms = [
    { key: "modify", label: "Modify", on: !!state.uploadPermModify },
    { key: "copy", label: "Copy", on: !!state.uploadPermCopy },
    { key: "transfer", label: "Transfer", on: !!state.uploadPermTransfer },
  ];
  const ready = uploadIsReady(kind.key, stage, sample);
  const submitLabel = uploadSubmitLabel(kind.key, stage, isCollada);
  const submitEnabled = ready && !state.uploadUploading && gridOn;
  const canConvert = !!(
    sample &&
    sample.collada &&
    (stage === "COLLADA_LOADED_PENDING_CONVERSION" ||
      stage === "CONVERSION_FAILED" ||
      stage === "GLTF_READY")
  );
  const convertLabel =
    stage === "GLTF_READY" ? "Re-convert to glTF" : "Convert .dae → glTF 2.0";
  const canSaveGlb = !!(
    sample &&
    sample.mesh &&
    sample.mesh.glbBytes &&
    (stage === "GLTF_READY" || stage === "DIRECT_GLTF_READY")
  );
  const receipts = (state.uploadReceipts || []).map((r) => {
    const rk = UPLOAD_KINDS.find((k) => k.key === r.kind) || kind;
    return {
      line:
        r.name +
        " (" +
        rk.shortLabel +
        (r.convertedFromCollada ? " · .dae→glTF" : "") +
        ")",
      uuid: r.uuid,
    };
  });

  const keyDown = (fn) => (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopPropagation();
      fn();
    }
  };

  const chipStyle = (on) => ({
    display: "flex",
    alignItems: "center",
    gap: "6px",
    minHeight: "44px",
    padding: "0 12px",
    borderRadius: V.rs,
    border: "1px solid " + (on ? V.pri : V.outv),
    background: on ? V.priC : V.surf2,
    color: on ? V.onpriC : V.ink,
    font: "700 11px/1 " + t.font,
    letterSpacing: ".1em",
    cursor: "pointer",
    flex: "none",
  });

  const btnPrimary = (disabled) => ({
    flex: "1 1 40%",
    minHeight: "46px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    border: "1px solid " + V.pri,
    borderRadius: V.rs,
    font: "700 11px/1 " + t.font,
    letterSpacing: ".14em",
    textAlign: "center",
    padding: "0 8px",
    cursor: disabled ? "default" : "pointer",
    background: V.pri,
    color: V.onpri,
    opacity: disabled ? 0.5 : 1,
  });

  const btnSecondary = {
    flex: "1 1 40%",
    minHeight: "46px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    border: "1px solid " + V.outv,
    borderRadius: V.rs,
    font: "700 11px/1 " + t.font,
    letterSpacing: ".14em",
    textAlign: "center",
    padding: "0 8px",
    cursor: "pointer",
    color: V.ink,
  };

  const sectionTitle = {
    font: "600 10px/1 " + t.font,
    letterSpacing: ".22em",
    color: V.pri,
    marginTop: "16px",
    marginBottom: "8px",
  };

  const rowStyle = {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "8px",
    padding: "2px 0",
  };

  return (
    <AccessibleDialogPortal
      isOpen={isOpen}
      onClose={() => actions.closeUploadStudio()}
      ariaLabelledby="upload-studio-title"
      ariaDescribedby="upload-studio-desc"
    >
      <div
        data-upload-studio
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 999,
          background: "rgba(0,0,0,.62)",
          display: "flex",
          alignItems: "flex-end",
        }}
      >
        <div
          style={{
            width: "100%",
            maxHeight: "82%",
            overflowY: "auto",
            background: V.surf,
            borderTop: "1px solid " + V.pri,
            borderRadius: V.rl + " " + V.rl + " 0 0",
            padding: "18px 16px 22px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "9px",
              marginBottom: "10px",
            }}
          >
            <Icon name="cloud-upload" size={18} style={{ color: V.pri }} />
            <span
              style={{
                flex: 1,
                font: "600 12px/1 " + t.font,
                letterSpacing: ".2em",
                color: V.pri,
              }}
            >
              LOCAL ASSET UPLOAD STUDIO
            </span>
            <div
              onClick={() => actions.closeUploadStudio()}
              onKeyDown={keyDown(() => actions.closeUploadStudio())}
              role="button"
              tabIndex={0}
              aria-label="Close dialog"
              style={{
                font: "400 11px/1 " + t.font,
                color: V.ink2,
                cursor: "pointer",
              }}
            >
              CLOSE
            </div>
          </div>
          <div
            id="upload-studio-title"
            style={{ font: "600 15px/1.35 " + t.font, color: V.ink }}
          >
            Local Asset Upload Studio
          </div>
          <div
            id="upload-studio-desc"
            style={{
              font: "400 12.5px/1.65 " + t.font,
              color: V.ink2,
              marginTop: "8px",
            }}
          >
            Meshes (.dae → glTF 2.0), Images, Animations, Sounds, Materials
            &amp; Scripts
          </div>

          <div style={sectionTitle}>1. SELECT ASSET CATEGORY</div>
          <div
            style={{
              display: "flex",
              gap: "6px",
              overflowX: "auto",
              paddingBottom: "2px",
            }}
          >
            {UPLOAD_KINDS.map((k) => (
              <div
                key={k.key}
                onClick={() => actions.setUploadKind(k.key)}
                onKeyDown={keyDown(() => actions.setUploadKind(k.key))}
                role="button"
                tabIndex={0}
                aria-pressed={k.key === kind.key}
                aria-label={k.shortLabel}
                style={chipStyle(k.key === kind.key)}
              >
                <Icon name={k.icon} size={16} />
                {k.shortLabel}
              </div>
            ))}
          </div>
          <div
            style={{
              font: "600 11px/1.4 " + t.font,
              color: V.pri,
              marginTop: "8px",
            }}
          >
            {kind.title} · {kind.extensions}
          </div>
          <div
            style={{
              font: "400 11px/1.5 " + t.font,
              color: V.ink2,
              marginTop: "2px",
            }}
          >
            {kind.hint}
          </div>

          <div style={sectionTitle}>2. CHOOSE LOCAL FILE</div>
          {kind.key === "IMAGE" && (
            <div style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
              <div
                onClick={() =>
                  imageSamples[0] &&
                  actions.pickUploadFile(imageSamples[0].file)
                }
                onKeyDown={keyDown(() =>
                  imageSamples[0] &&
                  actions.pickUploadFile(imageSamples[0].file)
                )}
                role="button"
                tabIndex={0}
                aria-label="Photo Picker"
                style={{
                  flex: 1,
                  minHeight: "48px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  borderRadius: V.rs,
                  background: V.pri,
                  color: V.onpri,
                  font: "700 11px/1 " + t.font,
                  letterSpacing: ".12em",
                  cursor: "pointer",
                }}
              >
                <Icon name="image" size={18} />
                Photo Picker
              </div>
              <div
                onClick={() => {
                  const f = imageSamples[1] || imageSamples[0];
                  if (f) actions.pickUploadFile(f.file);
                }}
                onKeyDown={keyDown(() => {
                  const f = imageSamples[1] || imageSamples[0];
                  if (f) actions.pickUploadFile(f.file);
                })}
                role="button"
                tabIndex={0}
                aria-label="Files, TGA and JPEG 2000"
                style={{
                  minHeight: "48px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  border: "1px solid " + V.outv,
                  borderRadius: V.rs,
                  background: V.surf2,
                  color: V.pri,
                  font: "700 11px/1 " + t.font,
                  letterSpacing: ".12em",
                  cursor: "pointer",
                  padding: "0 12px",
                }}
              >
                <Icon name="folder-open" size={18} />
                Files (.tga/.j2k)
              </div>
            </div>
          )}
          <div
            style={{
              font: "400 11px/1.4 " + t.font,
              color: V.ink2,
              marginBottom: "8px",
            }}
          >
            {sample
              ? "Selected: " + sample.file
              : "Choose " + kind.shortLabel + " File…"}
          </div>
          <div
            style={{ display: "flex", flexDirection: "column", gap: "6px" }}
          >
            {files.map((f) => (
              <div
                key={f.file}
                onClick={() => actions.pickUploadFile(f.file)}
                onKeyDown={keyDown(() => actions.pickUploadFile(f.file))}
                role="radio"
                tabIndex={0}
                aria-checked={state.uploadFile === f.file}
                aria-label={f.file}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "8px",
                  minHeight: "44px",
                  padding: "8px 10px",
                  borderRadius: V.rs,
                  border:
                    "1px solid " +
                    (state.uploadFile === f.file ? V.pri : V.outv),
                  background:
                    state.uploadFile === f.file ? V.priC : V.bg,
                  color: state.uploadFile === f.file ? V.onpriC : V.ink,
                  cursor: "pointer",
                }}
              >
                <span style={{ font: "600 11px/1.2 " + t.font }}>
                  {f.file}
                </span>
                <span
                  style={{ font: "400 10px/1 " + t.font, color: V.ink2 }}
                >
                  {uploadFormatByteSize(f.size)}
                </span>
              </div>
            ))}
          </div>
          {state.uploadParseError && (
            <div
              aria-live="polite"
              style={{
                font: "400 12px/1.6 " + t.font,
                color: V.err,
                marginTop: "8px",
              }}
            >
              {state.uploadParseError}
            </div>
          )}

          {kind.key === "MESH" && sample && (
            <div
              style={{
                border: "1px solid " + V.outv,
                borderRadius: V.rs,
                background: V.surf2,
                padding: "12px",
                marginTop: "12px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  marginBottom: "10px",
                }}
              >
                <Icon name="refresh-cw" size={18} style={{ color: V.pri }} />
                <span
                  style={{
                    flex: 1,
                    font: "600 11px/1.2 " + t.font,
                    color: V.ink,
                  }}
                >
                  {isCollada
                    ? "Collada (.dae) → glTF 2.0 Pipeline"
                    : "glTF 2.0 Mesh Pipeline"}
                </span>
                <span
                  style={{
                    padding: "3px 8px",
                    borderRadius: V.rs,
                    border: "1px solid " + stageColor,
                    color: stageColor,
                    font: "700 10px/1 " + t.font,
                    letterSpacing: ".08em",
                    flex: "none",
                  }}
                >
                  {stageBadge}
                </span>
              </div>
              <div style={{ display: "flex", gap: "6px" }}>
                {steps.map((st) => (
                  <div
                    key={st.n}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      padding: "6px",
                      borderRadius: V.rs,
                      border:
                        "1px solid " +
                        (st.done ? V.ok : st.active ? V.pri : V.outv),
                      background: st.done
                        ? "transparent"
                        : st.active
                          ? V.priC
                          : V.bg,
                      color: V.ink,
                    }}
                  >
                    <span
                      style={{
                        font: "700 11px/1 " + t.font,
                        color: st.done
                          ? V.ok
                          : st.active
                            ? V.onpriC
                            : V.ink2,
                        flex: "none",
                      }}
                    >
                      {st.done ? "✓" : st.n}
                    </span>
                    <span
                      style={{
                        font: "400 10px/1.2 " + t.font,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {st.label}
                    </span>
                  </div>
                ))}
              </div>
              {stage === "CONVERTING_COLLADA_TO_GLTF" && (
                <div>
                  <div
                    role="progressbar"
                    aria-label="Converting Collada to glTF"
                    style={{
                      height: "6px",
                      borderRadius: "3px",
                      background: V.bg,
                      overflow: "hidden",
                      marginTop: "10px",
                    }}
                  >
                    <div
                      style={{
                        width: "40%",
                        height: "100%",
                        background: V.pri,
                      }}
                    />
                  </div>
                  <div
                    style={{
                      font: "400 11px/1.5 " + t.font,
                      color: V.ink2,
                      marginTop: "6px",
                    }}
                  >
                    Converting Collada XML geometries, normals, UVs, and
                    materials to binary glTF 2.0 (.glb)…
                  </div>
                </div>
              )}
              {isCollada && (
                <div
                  style={{
                    borderTop: "1px solid " + V.outv,
                    marginTop: "10px",
                    paddingTop: "10px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      minHeight: "44px",
                      marginBottom: "4px",
                    }}
                  >
                    <FormSwitch
                      checked={!!state.uploadConvertYUp}
                      onChange={() =>
                        actions.toggleUploadConvertOpt("yUp")
                      }
                      aria-label="Convert Z-Up / X-Up to glTF Y-Up"
                    />
                    <span
                      style={{
                        flex: 1,
                        font: "400 12px/1.4 " + t.font,
                        color: V.ink,
                      }}
                    >
                      Convert Z-Up / X-Up → glTF Y-Up
                      <span
                        style={{
                          display: "block",
                          font: "400 11px/1.4 " + t.font,
                          color: V.ink2,
                        }}
                      >
                        Rotates Collada Z-Up coordinates into glTF 2.0
                        right-handed Y-Up space
                      </span>
                    </span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      minHeight: "44px",
                    }}
                  >
                    <FormSwitch
                      checked={!!state.uploadConvertUnitScale}
                      onChange={() =>
                        actions.toggleUploadConvertOpt("unitScale")
                      }
                      aria-label="Normalize Collada Unit Scale"
                    />
                    <span
                      style={{
                        flex: 1,
                        font: "400 12px/1.4 " + t.font,
                        color: V.ink,
                      }}
                    >
                      Normalize Collada Unit Scale
                      <span
                        style={{
                          display: "block",
                          font: "400 11px/1.4 " + t.font,
                          color: V.ink2,
                        }}
                      >
                        Applies &lt;asset&gt;&lt;unit meter=&quot;…&quot;
                        /&gt; scaling so dimensions are in meters
                      </span>
                    </span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      gap: "8px",
                      marginTop: "10px",
                    }}
                  >
                    {canConvert && (
                      <div
                        onClick={() => actions.runUploadConversion()}
                        onKeyDown={keyDown(() =>
                          actions.runUploadConversion()
                        )}
                        role="button"
                        tabIndex={0}
                        style={btnPrimary(
                          stage === "CONVERTING_COLLADA_TO_GLTF"
                        )}
                      >
                        {convertLabel}
                      </div>
                    )}
                    {canSaveGlb && (
                      <div
                        onClick={() => actions.saveUploadGlb()}
                        onKeyDown={keyDown(() => actions.saveUploadGlb())}
                        role="button"
                        tabIndex={0}
                        style={btnSecondary}
                      >
                        Save .glb
                      </div>
                    )}
                  </div>
                </div>
              )}
              {hasTelemetry && (
                <div
                  style={{
                    borderTop: "1px solid " + V.outv,
                    marginTop: "10px",
                    paddingTop: "10px",
                  }}
                >
                  <div
                    style={{
                      font: "600 10px/1 " + t.font,
                      letterSpacing: ".22em",
                      color: V.pri,
                      marginBottom: "8px",
                    }}
                  >
                    CONVERTED GEOMETRY &amp; PAYLOAD TELEMETRY
                  </div>
                  {telemetry.map((tr) => (
                    <div key={tr.label} style={rowStyle}>
                      <span
                        style={{ font: "400 11px/1.4 " + t.font, color: V.ink2 }}
                      >
                        {tr.label}
                      </span>
                      <span
                        style={{
                          font: "500 11px/1.4 " + t.font,
                          color: V.ink,
                          textAlign: "right",
                        }}
                      >
                        {tr.value}
                      </span>
                    </div>
                  ))}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      padding: "8px",
                      marginTop: "8px",
                      borderRadius: V.rs,
                      border:
                        "1px solid " + (diagHealthy ? V.ok : V.err),
                    }}
                  >
                    <Icon
                      name={diagHealthy ? "check-circle" : "alert-triangle"}
                      size={16}
                      style={{ color: V.pri, flex: "none" }}
                    />
                    <span
                      style={{ font: "400 11px/1.5 " + t.font, color: V.ink }}
                    >
                      {diagText}
                    </span>
                  </div>
                  {sample.mesh.gltfJson && (
                    <div>
                      <div
                        onClick={() => actions.toggleUploadGltfJson()}
                        onKeyDown={keyDown(() =>
                          actions.toggleUploadGltfJson()
                        )}
                        role="button"
                        tabIndex={0}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                          minHeight: "44px",
                          cursor: "pointer",
                        }}
                      >
                        <Icon name="code" size={16} style={{ color: V.pri }} />
                        <span
                          style={{
                            font: "600 11px/1 " + t.font,
                            color: V.pri,
                          }}
                        >
                          {state.uploadShowGltfJson
                            ? "Hide Converted glTF 2.0 JSON"
                            : "Inspect Converted glTF 2.0 JSON"}
                        </span>
                      </div>
                      {state.uploadShowGltfJson && (
                        <pre
                          style={{
                            maxHeight: "180px",
                            overflowY: "auto",
                            whiteSpace: "pre-wrap",
                            font: "400 10px/1.5 " + t.font,
                            color: V.ink,
                            background: V.bg,
                            border: "1px solid " + V.outv,
                            borderRadius: V.rs,
                            padding: "8px",
                            margin: 0,
                          }}
                        >
                          {sample.mesh.gltfJson}
                        </pre>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {inspection && (
            <div
              style={{
                border: "1px solid " + V.outv,
                borderRadius: V.rs,
                background: V.surf2,
                padding: "12px",
                marginTop: "12px",
              }}
            >
              <div
                style={{
                  font: "600 10px/1 " + t.font,
                  letterSpacing: ".22em",
                  color: V.pri,
                  marginBottom: "8px",
                }}
              >
                {inspection.title}
              </div>
              {inspection.preview && (
                <div
                  style={{
                    height: "120px",
                    borderRadius: V.rs,
                    background:
                      "linear-gradient(135deg, " +
                      V.surf2 +
                      ", " +
                      V.priC +
                      ")",
                    border: "1px solid " + V.outv,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: "8px",
                  }}
                >
                  <span
                    style={{
                      font: "600 11px/1.4 " + t.font,
                      color: V.ink,
                      textAlign: "center",
                    }}
                  >
                    {inspection.preview.file}
                    <span
                      style={{
                        display: "block",
                        font: "400 10px/1.4 " + t.font,
                        color: V.ink2,
                      }}
                    >
                      {inspection.preview.label}
                    </span>
                  </span>
                </div>
              )}
              {inspection.swatch && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    marginBottom: "8px",
                  }}
                >
                  <span
                    style={{
                      width: "24px",
                      height: "24px",
                      borderRadius: "12px",
                      background: inspection.swatch,
                      border: "1px solid " + V.outv,
                      flex: "none",
                    }}
                  />
                  <span
                    style={{ font: "400 11px/1.4 " + t.font, color: V.ink }}
                  >
                    {inspection.swatchLabel}
                  </span>
                </div>
              )}
              {inspection.rows.map((tr) => (
                <div key={tr.label} style={rowStyle}>
                  <span
                    style={{ font: "400 11px/1.4 " + t.font, color: V.ink2 }}
                  >
                    {tr.label}
                  </span>
                  <span
                    style={{
                      font: "500 11px/1.4 " + t.font,
                      color: V.ink,
                      textAlign: "right",
                    }}
                  >
                    {tr.value}
                  </span>
                </div>
              ))}
              {inspection.warning && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "8px",
                    marginTop: "8px",
                    borderRadius: V.rs,
                    border: "1px solid " + V.warn,
                  }}
                >
                  <Icon
                    name="alert-triangle"
                    size={16}
                    style={{ color: V.warn, flex: "none" }}
                  />
                  <span
                    style={{ font: "400 11px/1.5 " + t.font, color: V.ink }}
                  >
                    {inspection.warning}
                  </span>
                </div>
              )}
              {inspection.snippet && (
                <pre
                  style={{
                    maxHeight: "120px",
                    overflowY: "auto",
                    whiteSpace: "pre-wrap",
                    font: "400 11px/1.6 " + t.font,
                    color: V.ink,
                    background: V.bg,
                    border: "1px solid " + V.outv,
                    borderRadius: V.rs,
                    padding: "8px",
                    margin: "8px 0 0",
                  }}
                >
                  {inspection.snippet}
                </pre>
              )}
            </div>
          )}

          <div style={sectionTitle}>
            3. INVENTORY DETAILS &amp; PERMISSIONS
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "8px 10px",
              borderRadius: V.rs,
              border: "1px solid " + (gridOn ? V.ok : V.outv),
              background: gridOn ? "transparent" : V.surf2,
            }}
          >
            <Icon
              name={gridOn ? "check-circle" : "cloud-off"}
              size={16}
              style={{ color: V.pri, flex: "none" }}
            />
            <span style={{ font: "400 11px/1.5 " + t.font, color: V.ink }}>
              {gridOn
                ? "Grid Ready · NewFileAgentInventory active · Target: " +
                  kind.folderLabel
                : "Not connected to a grid — you can still convert .dae → glTF 2.0 and save .glb locally."}
            </span>
          </div>
          <FormInput
            aria-label="Inventory Item Name"
            value={state.uploadName || ""}
            onChange={(e) =>
              actions.setUploadName(e.target.value)
            }
            placeholder="Inventory Item Name"
            style={{
              width: "100%",
              boxSizing: "border-box",
              height: "44px",
              padding: "0 8px",
              marginTop: "8px",
              border: "1px solid " + V.outv,
              borderRadius: V.rs,
              background: V.bg,
              color: V.ink,
              font: "400 12px/1 " + t.font,
            }}
          />
          <FormInput
            aria-label="Description"
            value={state.uploadDesc || ""}
            onChange={(e) =>
              actions.setUploadDesc(e.target.value)
            }
            placeholder="Description"
            style={{
              width: "100%",
              boxSizing: "border-box",
              height: "44px",
              padding: "0 8px",
              marginTop: "8px",
              border: "1px solid " + V.outv,
              borderRadius: V.rs,
              background: V.bg,
              color: V.ink,
              font: "400 12px/1 " + t.font,
            }}
          />
          <div
            style={{
              font: "600 11px/1 " + t.font,
              color: V.ink2,
              marginTop: "12px",
              marginBottom: "6px",
            }}
          >
            Next-Owner Permissions
          </div>
          <div style={{ display: "flex", gap: "6px" }}>
            {perms.map((pm) => (
              <div
                key={pm.key}
                onClick={() => actions.toggleUploadPerm(pm.key)}
                onKeyDown={keyDown(() => actions.toggleUploadPerm(pm.key))}
                role="button"
                tabIndex={0}
                aria-pressed={pm.on}
                aria-label={pm.label}
                style={chipStyle(pm.on)}
              >
                {pm.label}
              </div>
            ))}
          </div>
          {state.uploadNotice && (
            <div
              aria-live="polite"
              style={{
                font: "400 12px/1.6 " + t.font,
                color: V.pri,
                marginTop: "10px",
              }}
            >
              {state.uploadNotice}
            </div>
          )}
          {state.uploadUploading && (
            <div>
              <div
                role="progressbar"
                aria-label="Uploading asset to grid"
                style={{
                  height: "6px",
                  borderRadius: "3px",
                  background: V.bg,
                  overflow: "hidden",
                  marginTop: "10px",
                }}
              >
                <div
                  style={{ width: "40%", height: "100%", background: V.pri }}
                />
              </div>
              <div
                style={{
                  font: "400 11px/1.5 " + t.font,
                  color: V.ink2,
                  marginTop: "6px",
                }}
              >
                Uploading {kind.shortLabel} to grid…
              </div>
            </div>
          )}
          {state.uploadError && (
            <div
              aria-live="polite"
              style={{
                font: "400 12px/1.6 " + t.font,
                color: V.err,
                marginTop: "10px",
              }}
            >
              {state.uploadError}
            </div>
          )}
          <div
            onClick={() => {
              if (submitEnabled) actions.submitUpload();
            }}
            onKeyDown={keyDown(() => {
              if (submitEnabled) actions.submitUpload();
            })}
            role="button"
            tabIndex={0}
            data-primary={submitEnabled ? "true" : undefined}
            aria-disabled={!submitEnabled}
            style={{ ...btnPrimary(!submitEnabled), marginTop: "12px" }}
          >
            <span
              style={{ display: "flex", alignItems: "center", gap: "8px" }}
            >
              <Icon name="cloud-upload" size={16} />
              {submitLabel}
            </span>
          </div>
          {receipts.length > 0 && (
            <div
              style={{
                border: "1px solid " + V.ok,
                borderRadius: V.rs,
                background: V.surf2,
                padding: "12px",
                marginTop: "12px",
              }}
            >
              <div
                style={{
                  font: "600 10px/1 " + t.font,
                  letterSpacing: ".22em",
                  color: V.ok,
                  marginBottom: "8px",
                }}
              >
                Uploaded to Inventory ({receipts.length})
              </div>
              {receipts.map((r) => (
                <div
                  key={r.uuid}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "8px",
                    padding: "6px 0",
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        font: "600 11px/1.3 " + t.font,
                        color: V.ink,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {r.line}
                    </div>
                    <div
                      style={{
                        font: "400 10px/1.4 " + t.font,
                        color: V.ink2,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {r.uuid}
                    </div>
                  </div>
                  <div
                    onClick={() => actions.copyUploadUuid(r.uuid)}
                    onKeyDown={keyDown(() =>
                      actions.copyUploadUuid(r.uuid)
                    )}
                    role="button"
                    tabIndex={0}
                    aria-label="Copy uploaded asset UUID"
                    style={{
                      flex: "none",
                      width: "44px",
                      height: "44px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      border: "1px solid " + V.outv,
                      borderRadius: V.rs,
                      cursor: "pointer",
                    }}
                  >
                    <Icon name="copy" size={18} style={{ color: V.pri }} />
                  </div>
                </div>
              ))}
            </div>
          )}
          <div
            onClick={() => actions.closeUploadStudio()}
            onKeyDown={keyDown(() => actions.closeUploadStudio())}
            role="button"
            tabIndex={0}
            style={{ ...btnSecondary, marginTop: "14px" }}
          >
            CLOSE
          </div>
        </div>
      </div>
    </AccessibleDialogPortal>
  );
}
