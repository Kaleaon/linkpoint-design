import { useRef, useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import {
  INVENTORY_SOURCE,
  INVENTORY_FOLDERS,
  INVENTORY_RECENTS,
} from "../data/content.js";
import Icon from "../components/Icon.jsx";
import KInteractive from "../components/KInteractive.jsx";
import SearchCombobox from "../components/SearchCombobox.jsx";
import { subView } from "../theme/constants.js";
import { SkeletonTree } from "../components/Skeletons.jsx";

// Ported from the `isTree` <sc-if> block: search/grid toolbar, recent-items
// strip, and the folder tree with multi-selection batch action bar support.
export default function Inventory() {
  const { state, actions } = useApp();
  const { V, t, bleed, pad, C } = useTheme();

  const timerRef = useRef(null);
  const isLongPressRef = useRef(false);

  const isLoading = state?.cond === "loading";

  const invToolStyle = {
    flex: "none",
    display: "flex",
    gap: "8px",
    padding: bleed ? "0 0 8px 10px" : "2px 16px 10px",
  };
  const invRecentStyle = {
    flex: "none",
    display: "flex",
    gap: "8px",
    overflowX: "auto",
    padding: bleed ? "0 0 8px 10px" : "0 16px 10px",
  };
  const invListStyle = {
    flex: 1,
    minHeight: "320px",
    overflowY: "auto",
    display: "flex",
    flexDirection: "column",
    gap: bleed ? C.gap + "px" : 0,
    background: bleed ? V.bg : "transparent",
  };

  const curSub = subView(state, "Inventory");
  const rawItems =
    state.invItems ||
    INVENTORY_SOURCE.map(([name, icon, depth, parent, ver, tags]) => ({
      name,
      icon,
      depth,
      parent,
      ver,
      tags: tags || [],
    }));

  const all = rawItems.map((item) => {
    const { name, icon, depth, parent, ver, tags } = item;
    const isFolder = INVENTORY_FOLDERS.includes(name);
    const open = state.invOpen[name] !== false;
    const isSelected = (state.invSelected || []).includes(name);
    return {
      name,
      icon,
      ver,
      parent,
      depth,
      isFolder,
      open,
      isSelected,
      tags: tags || [],
      chev: isFolder ? (open ? "chevron-down" : "chevron-right") : "dot",
    };
  });

  const q = (state.invFilterQuery || "").trim().toLowerCase();
  const baseNodes =
    curSub === "ALL"
      ? q
        ? all
        : all.filter(
            (n) =>
              n.depth === 0 || (n.parent && state.invOpen[n.parent] !== false)
          )
      : all
          .filter((n) => n.tags.includes(curSub.toLowerCase()))
          .map((n) => ({ ...n, depth: 0, isFolder: false, chev: "dot" }));

  const nodes = q
    ? baseNodes.filter((n) => n.name.toLowerCase().includes(q))
    : baseNodes;

  const handlePointerDown = (n) => {
    if (n.isFolder) return;
    isLongPressRef.current = false;
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      isLongPressRef.current = true;
      actions.invLongPressItem(n.name);
    }, 450);
  };

  const handlePointerUpOrLeave = () => {
    clearTimeout(timerRef.current);
  };

  const handleRowClick = (n) => {
    if (isLongPressRef.current) {
      isLongPressRef.current = false;
      return;
    }
    if (n.isFolder) {
      actions.toggleInvFolder(n.name);
    } else if (state.invSelectMode) {
      actions.toggleInvSelectedItem(n.name);
    } else {
      actions.notify(n.name + " — OPEN");
    }
  };

  const hasSelected = (state.invSelected || []).length > 0;
  // D616 (Android PR #356): Trash is a protected destination — bulk move
  // never offers it; TRASH is its own action. Lost & Found likewise.
  const targetFolders = INVENTORY_FOLDERS.filter(
    (f) =>
      f !== "Inventory" &&
      f !== "Trash" &&
      f !== "Current Outfit" &&
      f !== "Lost & Found"
  );
  // D657 (Android PR #609): present-but-disabled with spoken reason.
  const protectedParents = (state.invSelected || []).map((name) => {
    const it = all.find((x) => x.name === name);
    return it ? it.parent : null;
  });
  const protectedReason = protectedParents.includes(null)
    ? "Unknown item — action blocked until it resolves"
    : protectedParents.includes("Trash")
      ? "In Trash — restore before use; a resolved link in Trash loses use actions"
      : protectedParents.includes("Current Outfit")
        ? "Current Outfit is protected — Properties / Take Off stay available"
        : "";
  // Capability intersection: WEAR only when every selected item is wearable.
  const selectedItems = all.filter((n) => n.isSelected);
  const wearable =
    selectedItems.length > 0 &&
    selectedItems.every(
      (n) => n.parent === "Clothing" || n.parent === "Body Parts"
    );
  // D670 (mirror 593 / Android PR #806): notecard embedded-items
  // editor strip — count explicit, malformed fails closed with
  // save present-but-disabled and explained, create labelled new.
  const nc = state.notecardEditor || { mode: "edit", embedded: 3 };
  const ncMalformed = nc.mode === "malformed";
  const ncSave = () =>
    actions.notify(
      ncMalformed
        ? "Save blocked — embedded block unreadable; nothing was stripped"
        : nc.mode === "create"
          ? "Notecard created"
          : "Notecard saved — " + nc.embedded + " embedded items preserved"
    );

  return (
    <>
      <div style={invToolStyle}>
        <div
          style={{
            flex: 1,
            height: "44px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding: "0 10px",
            border: "1px solid " + V.outv,
            borderRadius: V.rs,
            background: V.surf,
          }}
        >
          <Icon
            name="search"
            size={15}
            style={{ opacity: 0.55, flexShrink: 0 }}
          />
          <SearchCombobox
            controlsId="inventory-results-tree"
            resultCount={nodes.length}
            itemLabel="inventory items"
            ariaLabel="Filter inventory"
            placeholder="filter inventory…"
            value={state.invFilterQuery || ""}
            onChange={(e) => actions.setInvFilterQuery(e.target.value)}
            style={{
              flex: 1,
              minWidth: 0,
              border: "none",
              background: "transparent",
              font: "400 12px/1 " + t.font,
              color: V.ink,
            }}
          />
          {state.invFilterQuery && (
            <div
              onClick={() => actions.setInvFilterQuery("")}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  actions.setInvFilterQuery("");
                }
              }}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                color: V.ink2,
                padding: "4px",
                flexShrink: 0,
              }}
              role="button"
              aria-label="Clear search"
              tabIndex={0}
            >
              <Icon name="x" size={15} />
            </div>
          )}
        </div>
        <div
          onClick={actions.toggleInvSelectMode}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              actions.toggleInvSelectMode();
            }
          }}
          style={{
            width: "44px",
            height: "44px",
            border: "1px solid " + (state.invSelectMode ? V.pri : V.outv),
            borderRadius: V.rs,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: state.invSelectMode ? V.onpri : V.pri,
            background: state.invSelectMode ? V.pri : "transparent",
            cursor: "pointer",
          }}
          role="button"
          aria-label="Toggle selection mode"
          tabIndex={0}
        >
          <Icon name="check-square" size={17} />
        </div>
        <div
          style={{
            width: "44px",
            height: "44px",
            border: "1px solid " + V.outv,
            borderRadius: V.rs,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: V.pri,
          }}
        >
          <Icon name="layout-grid" size={17} />
        </div>
      </div>

      <div style={invRecentStyle}>
        {INVENTORY_RECENTS.map((ir) => (
          <div key={ir} style={{ flex: "none", width: "62px" }}>
            <div
              style={{
                height: "62px",
                border: "1px solid " + V.outv,
                background:
                  "repeating-linear-gradient(135deg, var(--md-sys-color-surface-variant, var(--ktheme-surf2)) 0 6px, var(--md-sys-color-surface, var(--ktheme-surf)) 6px 12px)",
              }}
            />
            <div
              style={{
                font: "400 9px/1.3 " + t.font,
                color: V.ink2,
                marginTop: "4px",
                overflow: "hidden",
                whiteSpace: "nowrap",
                textOverflow: "ellipsis",
              }}
            >
              {ir}
            </div>
          </div>
        ))}
      </div>

      <div id="inventory-results-tree" style={invListStyle}>
        {isLoading || state.asyncQueryState?.inventory?.status === "loading" ? (
          <SkeletonTree style={{ minHeight: "320px" }} />
        ) : state.asyncQueryState?.inventory?.status === "timeout" ||
          state.asyncQueryState?.inventory?.status === "error" ? (
          <div
            style={{
              margin: "16px",
              border: "1px solid " + (V.err || "#FF6C6C"),
              borderRadius: V.rs,
              background: V.surf2,
              padding: "20px 16px",
              textAlign: "center",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "12px",
            }}
          >
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: V.rs,
                border: "1px solid " + (V.err || "#FF6C6C"),
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: V.err || "#FF6C6C",
              }}
            >
              <Icon name="package-x" size={22} />
            </div>
            <div>
              <div style={{ font: "700 14px/1.3 " + t.dfont, color: V.ink }}>
                INVENTORY FETCH TIMEOUT
              </div>
              <div
                style={{
                  font: "400 11.5px/1.5 " + t.font,
                  color: V.ink2,
                  marginTop: "4px",
                  maxWidth: "280px",
                }}
              >
                Asset server timeout while loading resident inventory. Managed
                async query recovery injected.
              </div>
            </div>
            <div
              onClick={() => {
                actions.runAsyncQuery(
                  "inventory",
                  () => new Promise((resolve) => setTimeout(resolve, 300))
                );
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  actions.runAsyncQuery(
                    "inventory",
                    () => new Promise((resolve) => setTimeout(resolve, 300))
                  );
                }
              }}
              style={{
                padding: "0 20px",
                height: "36px",
                borderRadius: V.rs,
                background: V.pri,
                color: V.onpri,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                font: "700 11px/1 " + t.font,
                letterSpacing: ".14em",
                cursor: "pointer",
              }}
              role="button"
              aria-label="Retry Inventory Fetch"
              tabIndex={0}
            >
              <Icon name="refresh-cw" size={14} />
              RETRY INVENTORY FETCH
            </div>
          </div>
        ) : nodes.length === 0 && q ? (
          <div
            style={{
              padding: "40px 16px",
              textAlign: "center",
              font: "400 12px/1.5 " + t.font,
              color: V.ink2,
            }}
          >
            No inventory items match '{(state.invFilterQuery || "").trim()}'
          </div>
        ) : (
          nodes.map((n) => {
            const indent = bleed
              ? {
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: pad + " 12px",
                  paddingLeft: 10 + n.depth * 16 + "px",
                  background: n.isSelected ? V.priC : V.surf,
                  borderLeft:
                    "4px solid " +
                    (n.isSelected
                      ? V.onpriC
                      : n.depth === 0
                        ? V.pri
                        : n.depth === 1
                          ? V.sec2
                          : "transparent"),
                  cursor: "pointer",
                }
              : {
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: pad + " 16px",
                  paddingLeft: 16 + n.depth * 18 + "px",
                  background: n.isSelected ? V.priC : "transparent",
                  borderBottom: "1px solid " + V.outv,
                  cursor: "pointer",
                };
            return (
              <KInteractive
                key={n.name}
                onClick={() => handleRowClick(n)}
                onPointerDown={() => handlePointerDown(n)}
                onPointerUp={handlePointerUpOrLeave}
                onPointerLeave={handlePointerUpOrLeave}
                label={n.name}
                style={indent}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleRowClick(n);
                  }
                }}
                role="button"
                aria-label={n.name}
                tabIndex={0}
              >
                {state.invSelectMode && !n.isFolder && (
                  <Icon
                    name={n.isSelected ? "check-square" : "square"}
                    size={16}
                    style={{ color: n.isSelected ? V.onpriC : V.pri, flexShrink: 0 }}
                  />
                )}
                <Icon
                  name={n.chev}
                  size={16}
                  style={{ color: n.isSelected ? V.onpriC : V.pri, flexShrink: 0 }}
                />
                <Icon
                  name={n.icon}
                  size={16}
                  style={{ color: n.isSelected ? V.onpriC : V.sec2, flexShrink: 0 }}
                />
                <span
                  style={{
                    flex: 1,
                    font: "400 13px/1.2 " + t.font,
                    color: n.isSelected ? V.onpriC : V.ink,
                    overflow: "hidden",
                    whiteSpace: "nowrap",
                    textOverflow: "ellipsis",
                  }}
                >
                  {n.name}
                </span>
                <span
                  style={{
                    font: "400 10px/1 " + t.font,
                    color: n.isSelected ? V.onpriC : V.ink2,
                  }}
                >
                  {n.ver}
                </span>
              </KInteractive>
            );
          })
        )}
      </div>

      <div
        data-notecard-editor={nc.mode}
        role="region"
        aria-label={
          nc.mode === "create"
            ? "New notecard editor, zero embedded items."
            : ncMalformed
              ? "Edit notecard, embedded item block unreadable, save blocked."
              : "Edit notecard, " + nc.embedded + " embedded items preserved on save."
        }
        style={{
          margin: bleed ? "8px 10px 10px" : "8px 16px 12px",
          padding: "10px",
          display: "flex",
          flexDirection: "column",
          gap: "8px",
          border: "1px solid " + (ncMalformed ? V.err : V.pri),
          borderRadius: V.rs,
          background: V.surf2,
          color: V.ink,
        }}
      >
        <div role={ncMalformed ? "alert" : "status"} aria-invalid={ncMalformed} style={{ minWidth: 0 }}>
          <div style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em" }}>
            {nc.mode === "create"
              ? "NEW NOTECARD · 0 EMBEDDED ITEMS"
              : ncMalformed
                ? "EDIT NOTECARD · EMBEDDED BLOCK UNREADABLE"
                : "EDIT NOTECARD · " + nc.embedded + " EMBEDDED ITEMS"}
          </div>
          <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
            {nc.mode === "create"
              ? "Creating a new notecard — no embedded items exist yet, so nothing needs preserving."
              : ncMalformed
                ? "The embedded-item block could not be read. Saving is blocked so items are not silently stripped."
                : nc.embedded + " embedded items will be preserved when this notecard is saved."}
          </div>
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          <div
            data-notecard-save="true"
            onClick={ncSave}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ncSave(); }
            }}
            role="button"
            tabIndex={0}
            aria-disabled={ncMalformed}
            aria-describedby="notecard-embedded-note"
            style={{
              flex: 1, minHeight: "44px", display: "flex", alignItems: "center",
              justifyContent: "center", padding: "0 10px", borderRadius: V.rs,
              cursor: "pointer",
              background: ncMalformed ? V.surf : V.pri,
              color: ncMalformed ? V.ink2 : V.onpri,
              border: "1px solid " + (ncMalformed ? V.err : V.pri),
              font: "700 10px/1.3 " + t.font, letterSpacing: ".08em",
            }}
          >
            {nc.mode === "create" ? "CREATE" : "SAVE"}
          </div>
          <div
            data-notecard-cycle="true"
            onClick={actions.cycleNotecardEditor}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") { e.preventDefault(); actions.cycleNotecardEditor(); }
            }}
            role="button"
            tabIndex={0}
            aria-label="Show next notecard editor state"
            style={{
              flex: 1, minHeight: "44px", display: "flex", alignItems: "center",
              justifyContent: "center", padding: "0 10px", borderRadius: V.rs,
              cursor: "pointer", background: V.surf, color: V.ink,
              border: "1px solid " + V.outv,
              font: "700 10px/1.3 " + t.font, letterSpacing: ".08em",
            }}
          >
            NEXT STATE
          </div>
        </div>
        <span id="notecard-embedded-note" style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
          {ncMalformed
            ? "Save stays disabled until the embedded block reads cleanly or you discard this edit."
            : "Embedded count is shown before save, not discovered after it."}
        </span>
      </div>

      {hasSelected && (
        <div
          style={{
            margin: bleed ? "8px 10px 10px" : "8px 16px 12px",
            padding: "10px",
            border: "1px solid " + V.pri,
            borderRadius: V.rs,
            background: V.surf2,
            boxShadow: "0 6px 20px rgba(0,0,0,0.4)",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span
              style={{
                font: "700 11px/1 " + t.font,
                color: V.pri,
                letterSpacing: ".12em",
              }}
            >
              {state.invSelected.length} SELECTED
            </span>
            <span
              onClick={actions.toggleInvSelectMode}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  actions.toggleInvSelectMode();
                }
              }}
              style={{
                font: "600 10px/1 " + t.font,
                color: V.ink2,
                cursor: "pointer",
                minHeight: "44px",
                display: "flex",
                alignItems: "center",
                padding: "0 8px",
              }}
              role="button"
              tabIndex={0}
            >
              CANCEL
            </span>
          </div>
          {protectedReason && (
            <span
              role="status"
              style={{
                font: "600 10px/1.5 " + t.font,
                color: V.ink2,
              }}
            >
              PROTECTED · {protectedReason}
            </span>
          )}
          <div style={{ display: "flex", gap: "8px" }}>
            <div
              onClick={actions.invWearSelected}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  actions.invWearSelected();
                }
              }}
              aria-disabled={!wearable || !!protectedReason}
              style={{
                flex: 1,
                height: "44px",
                borderRadius: V.rs,
                background: wearable && !protectedReason ? V.pri : V.surf2,
                color: wearable && !protectedReason ? V.onpri : V.ink2,
                opacity: wearable && !protectedReason ? 1 : 0.72,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                font: "700 11px/1 " + t.font,
                letterSpacing: ".1em",
                cursor:
                  wearable && !protectedReason ? "pointer" : "not-allowed",
              }}
              role="button"
              tabIndex={0}
            >
              <Icon name="shirt" size={16} /> WEAR
            </div>
            <div
              onClick={actions.invShareSelected}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  actions.invShareSelected();
                }
              }}
              style={{
                flex: 1,
                height: "44px",
                border: "1px solid " + V.outv,
                borderRadius: V.rs,
                background: V.surf,
                color: V.ink,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                font: "700 11px/1 " + t.font,
                letterSpacing: ".1em",
                cursor: "pointer",
              }}
              role="button"
              tabIndex={0}
            >
              <Icon name="share-2" size={16} /> SHARE
            </div>
            <div
              onClick={actions.invOpenMoveModal}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  actions.invOpenMoveModal();
                }
              }}
              aria-disabled={!!protectedReason}
              style={{
                flex: 1,
                height: "44px",
                border: "1px solid " + V.outv,
                borderRadius: V.rs,
                background: V.surf,
                color: V.ink,
                opacity: protectedReason ? 0.72 : 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                font: "700 11px/1 " + t.font,
                letterSpacing: ".1em",
                cursor: protectedReason ? "not-allowed" : "pointer",
              }}
              role="button"
              tabIndex={0}
            >
              <Icon name="folder-input" size={16} /> MOVE TO…
            </div>
            <div
              onClick={actions.invDeleteSelected}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  actions.invDeleteSelected();
                }
              }}
              aria-disabled={!!protectedReason}
              style={{
                flex: 1,
                height: "44px",
                borderRadius: V.rs,
                background: protectedReason ? V.surf2 : V.err || "#FF6C6C",
                color: protectedReason
                  ? V.ink2
                  : V.onerr || "var(--onerr, #fff)",
                opacity: protectedReason ? 0.72 : 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                font: "700 11px/1 " + t.font,
                letterSpacing: ".1em",
                cursor: protectedReason ? "not-allowed" : "pointer",
              }}
              role="button"
              tabIndex={0}
            >
              <Icon name="trash-2" size={16} /> TRASH
            </div>
          </div>
        </div>
      )}

      {state.invMoveModal && (
        <div
          style={{
            margin: bleed ? "8px 10px 10px" : "8px 16px 12px",
            padding: "12px",
            border: "1px solid " + V.pri,
            borderRadius: V.rs,
            background: V.surf2,
            display: "flex",
            flexDirection: "column",
            gap: "10px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span
              style={{
                font: "700 11px/1 " + t.font,
                color: V.pri,
                letterSpacing: ".12em",
              }}
            >
              MOVE TO FOLDER
            </span>
            <span
              onClick={actions.invCloseMoveModal}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  actions.invCloseMoveModal();
                }
              }}
              style={{
                font: "600 10px/1 " + t.font,
                color: V.ink2,
                cursor: "pointer",
                minHeight: "44px",
                display: "flex",
                alignItems: "center",
                padding: "0 8px",
              }}
              role="button"
              tabIndex={0}
            >
              CANCEL
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {targetFolders.map((folder) => (
              <div
                key={folder}
                onClick={() => actions.invMoveSelected(folder)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    actions.invMoveSelected(folder);
                  }
                }}
                style={{
                  height: "44px",
                  padding: "0 12px",
                  border: "1px solid " + V.outv,
                  borderRadius: V.rs,
                  background: V.surf,
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  cursor: "pointer",
                }}
                role="button"
                tabIndex={0}
              >
                <Icon name="folder" size={16} style={{ color: V.sec2 }} />
                <span style={{ font: "600 12px/1 " + t.font, color: V.ink }}>
                  {folder}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {state.invGiveModal && (
        <div
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              actions.invCloseGiveModal();
            }
          }}
          role="region"
          aria-label="Give selected items to a resident"
          style={{
            margin: bleed ? "8px 10px 10px" : "8px 16px 12px",
            padding: "12px",
            border: "1px solid " + V.pri,
            borderRadius: V.rs,
            background: V.surf2,
            display: "flex",
            flexDirection: "column",
            gap: "10px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ font: "700 11px/1 " + t.font, color: V.pri, letterSpacing: ".12em" }}>
              GIVE TO…
            </span>
            <span
              onClick={actions.invCloseGiveModal}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  actions.invCloseGiveModal();
                }
              }}
              style={{
                font: "600 10px/1 " + t.font,
                color: V.ink2,
                cursor: "pointer",
                minHeight: "44px",
                display: "flex",
                alignItems: "center",
                padding: "0 8px",
              }}
              role="button"
              tabIndex={0}
            >
              CANCEL
            </span>
          </div>
          <span style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
            {(state.invSelected || []).length} item
            {(state.invSelected || []).length === 1 ? "" : "s"} selected · no-copy items
            leave your inventory when the offer is accepted; a declined or expired offer
            returns them.
          </span>
          <div
            style={{
              height: "44px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "0 10px",
              border: "1px solid " + V.outv,
              borderRadius: V.rs,
              background: V.surf,
            }}
          >
            <Icon name="search" size={15} style={{ opacity: 0.55 }} />
            <input
              value={state.invGiveQuery || ""}
              onChange={(e) => actions.setInvGiveQuery(e.target.value)}
              placeholder="Directory search — resident name"
              aria-label="Search the Directory for a recipient"
              style={{
                flex: 1,
                minWidth: 0,
                border: "none",
                background: "transparent",
                font: "400 12px/1 " + t.font,
                color: V.ink,
              }}
            />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {[
              ["Nyx Vaher", "friend · online"],
              ["Kit Sandalwood", "friend · online"],
              ["Lyra Sunspire", "Directory"],
              ["Cove Ashworth", "Directory"],
            ]
              .filter(([name]) =>
                name.toLowerCase().includes((state.invGiveQuery || "").trim().toLowerCase())
              )
              .map(([name, meta]) => (
                <div
                  key={name}
                  onClick={() => actions.invGiveTo(name)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      actions.invGiveTo(name);
                    }
                  }}
                  style={{
                    height: "44px",
                    padding: "0 12px",
                    border: "1px solid " + V.outv,
                    borderRadius: V.rs,
                    background: V.surf,
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    cursor: "pointer",
                  }}
                  role="button"
                  tabIndex={0}
                >
                  <Icon name="user-round" size={16} style={{ color: V.sec2 }} />
                  <span style={{ font: "600 12px/1 " + t.font, color: V.ink }}>{name}</span>
                  <span style={{ font: "400 10px/1 " + t.font, color: V.ink2 }}>{meta}</span>
                </div>
              ))}
            {[
              "Nyx Vaher",
              "Kit Sandalwood",
              "Lyra Sunspire",
              "Cove Ashworth",
            ].every(
              (name) =>
                !name.toLowerCase().includes((state.invGiveQuery || "").trim().toLowerCase())
            ) && (
              <span style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
                No resident matches that search — try the UUID below.
              </span>
            )}
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <div
              style={{
                flex: 1,
                height: "44px",
                display: "flex",
                alignItems: "center",
                padding: "0 10px",
                border: "1px solid " + V.outv,
                borderRadius: V.rs,
                background: V.surf,
              }}
            >
              <input
                value={state.invGiveUuid || ""}
                onChange={(e) => actions.setInvGiveUuid(e.target.value)}
                placeholder="recipient UUID"
                aria-label="Recipient UUID"
                style={{
                  flex: 1,
                  minWidth: 0,
                  border: "none",
                  background: "transparent",
                  font: "400 12px/1 " + t.font,
                  color: V.ink,
                }}
              />
            </div>
            <div
              onClick={actions.invGiveByUuid}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  actions.invGiveByUuid();
                }
              }}
              style={{
                height: "44px",
                padding: "0 14px",
                border: "1px solid " + V.outv,
                borderRadius: V.rs,
                background: V.surf,
                color: V.ink,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                font: "700 11px/1 " + t.font,
                letterSpacing: ".1em",
                cursor: "pointer",
              }}
              role="button"
              tabIndex={0}
            >
              GIVE BY UUID
            </div>
          </div>
          <span style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
            Properties › Copy item UUID confirms as “Item UUID copied”.
          </span>
        </div>
      )}
    </>
  );
}
