import { useRef, useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import {
  INVENTORY_SOURCE,
  INVENTORY_FOLDERS,
  INVENTORY_RECENTS,
  INVENTORY_ASSET_FILTERS,
  INVENTORY_RECENT_WINDOWS,
} from "../data/content.js";
import Icon from "../components/Icon.jsx";
import KInteractive from "../components/KInteractive.jsx";
import SearchCombobox from "../components/SearchCombobox.jsx";
import { subView } from "../theme/constants.js";
import { SkeletonTree } from "../components/Skeletons.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import AccessibleDialogPortal from "../components/AccessibleDialogPortal.jsx";
import FormInput from "../components/FormInput.jsx";
import { getTrashDescendantNames } from "../hooks/useAppState.js";

// Ported from the `isTree` <sc-if> block: search/grid toolbar, recent-items
// strip, and the folder tree with multi-selection batch action bar support.
export default function Inventory() {
  const { state, actions } = useApp();
  const {
    V,
    t,
    bleed,
    pad = "var(--ktheme-pad, 12px)",
    C,
    LK = {},
  } = useTheme();

  const timerRef = useRef(null);
  const isLongPressRef = useRef(false);
  const [viewMode, setViewMode] = useState("list");
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderError, setNewFolderError] = useState("");
  const [actionSheetItemName, setActionSheetItemName] = useState(null);
  const [actionSheetMode, setActionSheetMode] = useState("menu");
  const [renameValue, setRenameValue] = useState("");
  const [renameError, setRenameError] = useState("");
  const isGrid = viewMode === "grid";

  const isLoading = state?.cond === "loading";

  const invToolStyle = {
    flex: "none",
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: LK?.gap || "var(--ktheme-gap, 8px)",
    padding: bleed
      ? `0 0 calc(${pad} * 0.65) ${pad}`
      : `calc(${pad} * 0.25) calc(${pad} * 1.35) ${pad}`,
  };
  const invRecentStyle = {
    flex: "none",
    display: "flex",
    gap: LK?.gap || "var(--ktheme-gap, 8px)",
    overflowX: "auto",
    padding: bleed
      ? `0 0 calc(${pad} * 0.65) ${pad}`
      : `0 calc(${pad} * 1.35) ${pad}`,
  };

  const curSub = subView(state, "Inventory");
  const invOpen = state.invOpen || {};
  const rawItems =
    state.invItems ||
    INVENTORY_SOURCE.map(([name, icon, depth, parent, ver, tags, meta]) => ({
      name,
      icon,
      depth,
      parent,
      ver,
      tags: tags || [],
      assetType: meta?.assetType || null,
      createdHoursAgo:
        typeof meta?.createdHoursAgo === "number" ? meta.createdHoursAgo : null,
      isFolder: INVENTORY_FOLDERS.includes(name),
    }));

  const all = rawItems.map((item) => {
    const { name, icon, depth, parent, ver, tags, assetType, createdHoursAgo } =
      item;
    const isFolder = Boolean(item.isFolder) || INVENTORY_FOLDERS.includes(name);
    const open = invOpen[name] !== false;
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
      assetType: assetType || null,
      createdHoursAgo:
        typeof createdHoursAgo === "number" ? createdHoursAgo : null,
      chev: isFolder ? (open ? "chevron-down" : "chevron-right") : "dot",
    };
  });

  const nodesByName = new Map(all.map((n) => [n.name, n]));
  const isNodeVisible = (node) => {
    if (node.depth === 0) return true;
    let curParent = node.parent;
    const visited = new Set([node.name]);
    while (curParent && !visited.has(curParent)) {
      if (invOpen[curParent] === false) return false;
      visited.add(curParent);
      curParent = nodesByName.get(curParent)?.parent;
    }
    return Boolean(node.parent);
  };

  const q = (state.invFilterQuery || "").trim().toLowerCase();
  const activeAssetTypes = state.invAssetTypes || [];
  const activeRecentWindow = state.invRecentWindow || "since_login";
  const recentWindowConfig =
    INVENTORY_RECENT_WINDOWS.find((w) => w.id === activeRecentWindow) ||
    INVENTORY_RECENT_WINDOWS[0];

  const baseNodes =
    curSub === "ALL"
      ? q || activeAssetTypes.length > 0
        ? all
        : all.filter(isNodeVisible)
      : curSub === "RECENT"
        ? all
            .filter(
              (n) =>
                !n.isFolder &&
                (typeof n.createdHoursAgo === "number"
                  ? n.createdHoursAgo <= recentWindowConfig.maxHours
                  : n.tags.includes("recent"))
            )
            .map((n) => ({ ...n, depth: 0, isFolder: false, chev: "dot" }))
        : all
            .filter((n) => n.tags.includes(curSub.toLowerCase()))
            .map((n) => ({ ...n, depth: 0, isFolder: false, chev: "dot" }));

  const assetFilteredNodes =
    activeAssetTypes.length > 0
      ? baseNodes
          .filter(
            (n) =>
              !n.isFolder &&
              n.assetType &&
              activeAssetTypes.includes(n.assetType)
          )
          .map((n) => (curSub === "ALL" ? { ...n, depth: 0, chev: "dot" } : n))
      : baseNodes;

  const nodes = q
    ? assetFilteredNodes.filter((n) => n.name.toLowerCase().includes(q))
    : assetFilteredNodes;

  const activeActionItem = actionSheetItemName
    ? all.find((n) => n.name === actionSheetItemName && !n.isFolder) || null
    : null;

  const handleOpenActionSheet = (itemName) => {
    setActionSheetItemName(itemName);
    setActionSheetMode("menu");
    setRenameValue(itemName);
    setRenameError("");
  };

  const handleCloseActionSheet = () => {
    setActionSheetItemName(null);
    setActionSheetMode("menu");
    setRenameValue("");
    setRenameError("");
  };

  const handleRenameSubmit = (e) => {
    if (e) e.preventDefault();
    if (!activeActionItem) return;
    const result = actions.invRenameItem(activeActionItem.name, renameValue);
    if (result && !result.ok) {
      setRenameError(result.error);
    } else {
      handleCloseActionSheet();
    }
  };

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
      handleOpenActionSheet(n.name);
    }
  };

  const toggleViewMode = () => {
    setViewMode((m) => (m === "grid" ? "list" : "grid"));
  };

  const handleRecentClick = (recentLabel) => {
    const normalized = recentLabel.toLowerCase();
    const match = rawItems.find(
      (item) =>
        !(item.isFolder || INVENTORY_FOLDERS.includes(item.name)) &&
        (item.name.toLowerCase().includes(normalized) ||
          normalized
            .split(/\s+/)
            .some(
              (word) =>
                word.length > 3 && item.name.toLowerCase().includes(word)
            ))
    );
    const targetName = match ? match.name : recentLabel;
    actions.setInvFilterQuery(targetName);
    actions.notify(targetName + " — OPEN");
  };

  const hasSelected = (state.invSelected || []).length > 0;
  const targetFolders = all
    .filter((item) => item.isFolder && item.name !== "Inventory")
    .map((item) => item.name);
  const trashCount = getTrashDescendantNames(rawItems).size;
  const showEmptyTrash =
    curSub === "ALL" &&
    !isLoading &&
    (state.invActiveFolder === "Trash" ||
      (invOpen.Trash !== false && trashCount > 0));
  const newFolderParent =
    state.invActiveFolder && state.invActiveFolder !== "Trash"
      ? state.invActiveFolder
      : "Inventory";

  const handleOpenNewFolder = () => {
    setNewFolderName("");
    setNewFolderError("");
    actions.invOpenNewFolderModal();
  };

  const handleCloseNewFolder = () => {
    setNewFolderName("");
    setNewFolderError("");
    actions.invCloseNewFolderModal();
  };

  const handleCreateFolderSubmit = (e) => {
    if (e) e.preventDefault();
    const result = actions.invCreateFolder(newFolderName, newFolderParent);
    if (result && !result.ok) {
      setNewFolderError(result.error);
    } else {
      setNewFolderName("");
      setNewFolderError("");
    }
  };

  return (
    <>
      <div style={invToolStyle}>
        <div
          style={{
            flex: 1,
            minWidth: 0,
            height: "44px",
            display: "flex",
            alignItems: "center",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
            padding: `0 ${pad}`,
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
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-small, 12px)",
                lineHeight: "1",
                family: t.font,
              }),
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
                padding: `calc(${pad} * 0.35)`,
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
        <ActionButton
          label="New folder"
          onClick={handleOpenNewFolder}
          style={{
            padding: `0 calc(${pad} * 0.85)`,
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
            letterSpacing: ".08em",
          }}
        >
          <Icon name="folder-plus" size={16} />
          NEW FOLDER
        </ActionButton>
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
          onClick={toggleViewMode}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              toggleViewMode();
            }
          }}
          style={{
            width: "44px",
            height: "44px",
            border: "1px solid " + (isGrid ? V.pri : V.outv),
            borderRadius: V.rs,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: isGrid ? V.onpri : V.pri,
            background: isGrid ? V.pri : "transparent",
            cursor: "pointer",
          }}
          role="button"
          aria-label={isGrid ? "Switch to list view" : "Switch to grid view"}
          aria-pressed={isGrid}
          tabIndex={0}
        >
          <Icon name="layout-grid" size={17} />
        </div>
      </div>

      <div
        role="group"
        aria-label="Filter by asset type"
        style={{
          flex: "none",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: LK?.gap || "var(--ktheme-gap, 8px)",
          padding: bleed
            ? `0 ${pad} calc(${pad} * 0.65) ${pad}`
            : `0 calc(${pad} * 1.35) calc(${pad} * 0.75)`,
        }}
      >
        {INVENTORY_ASSET_FILTERS.map((chip) => {
          const isActive = activeAssetTypes.includes(chip.id);
          return (
            <KInteractive
              key={chip.id}
              as="button"
              type="button"
              aria-pressed={isActive}
              label={`Filter ${chip.label}`}
              onClick={() => actions.toggleInvAssetType(chip.id)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.6)`,
                minHeight: "32px",
                padding: `0 calc(${pad} * 0.75)`,
                borderRadius: V.rs,
                border: "1px solid " + (isActive ? V.pri : V.outv),
                background: isActive ? V.pri : V.surf,
                color: isActive ? V.onpri : V.ink2,
                cursor: "pointer",
                ...createTypographyStyle({
                  weight: isActive ? "700" : "500",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.font,
                }),
                letterSpacing: ".06em",
              }}
            >
              <Icon name={chip.icon} size={13} />
              <span>{chip.label}</span>
            </KInteractive>
          );
        })}
        {activeAssetTypes.length > 0 && (
          <KInteractive
            as="button"
            type="button"
            label="Clear asset type filters"
            onClick={actions.clearInvAssetTypes}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
              minHeight: "32px",
              padding: `0 calc(${pad} * 0.65)`,
              borderRadius: V.rs,
              border: "1px solid " + V.outv,
              background: "transparent",
              color: V.ink2,
              cursor: "pointer",
              ...createTypographyStyle({
                weight: "600",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font,
              }),
              letterSpacing: ".06em",
            }}
          >
            <Icon name="x" size={12} />
            <span>CLEAR</span>
          </KInteractive>
        )}
      </div>

      {curSub === "RECENT" && (
        <div
          role="radiogroup"
          aria-label="Recent time window"
          style={{
            flex: "none",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
            padding: bleed
              ? `0 ${pad} calc(${pad} * 0.65) ${pad}`
              : `0 calc(${pad} * 1.35) calc(${pad} * 0.75)`,
          }}
        >
          <span
            style={{
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font,
              }),
              color: V.ink2,
              letterSpacing: ".08em",
              marginRight: "4px",
            }}
          >
            WINDOW
          </span>
          {INVENTORY_RECENT_WINDOWS.map((win) => {
            const checked = activeRecentWindow === win.id;
            return (
              <KInteractive
                key={win.id}
                as="button"
                type="button"
                role="radio"
                aria-checked={checked}
                label={`Recent window ${win.label}`}
                onClick={() => actions.setInvRecentWindow(win.id)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  minHeight: "30px",
                  padding: `0 calc(${pad} * 0.75)`,
                  borderRadius: V.rs,
                  border: "1px solid " + (checked ? V.sec2 || V.pri : V.outv),
                  background: checked ? V.priC : V.surf,
                  color: checked ? V.onpriC : V.ink2,
                  cursor: "pointer",
                  ...createTypographyStyle({
                    weight: checked ? "700" : "500",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                  letterSpacing: ".05em",
                }}
              >
                {win.label}
              </KInteractive>
            );
          })}
        </div>
      )}

      <div style={invRecentStyle}>
        {INVENTORY_RECENTS.map((ir) => (
          <KInteractive
            key={ir}
            as="button"
            onClick={() => handleRecentClick(ir)}
            label={`Open recent item ${ir}`}
            style={{
              flex: "none",
              width: "62px",
              minHeight: "62px",
              padding: 0,
              border: "none",
              background: "transparent",
              textAlign: "left",
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div
              style={{
                width: "62px",
                height: "62px",
                border: "1px solid " + V.outv,
                borderRadius: V.rs,
                background:
                  "repeating-linear-gradient(135deg, var(--md-sys-color-surface-variant, var(--ktheme-surf2)) 0 6px, var(--md-sys-color-surface, var(--ktheme-surf)) 6px 12px)",
              }}
            />
            <div
              style={{
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1.3",
                  family: t.font,
                }),
                color: V.ink2,
                marginTop: "4px",
                overflow: "hidden",
                whiteSpace: "nowrap",
                textOverflow: "ellipsis",
                width: "100%",
              }}
            >
              {ir}
            </div>
          </KInteractive>
        ))}
      </div>

      <ScreenContainer
        id="inventory-results-tree"
        data-view-mode={viewMode}
        padding={0}
        gap={bleed ? C.gap + "px" : 0}
        style={{
          minHeight: "320px",
          background: bleed ? V.bg : "transparent",
        }}
      >
        {isLoading || state.asyncQueryState?.inventory?.status === "loading" ? (
          <SkeletonTree style={{ minHeight: "320px" }} />
        ) : state.asyncQueryState?.inventory?.status === "timeout" ||
          state.asyncQueryState?.inventory?.status === "error" ? (
          <SurfacePanel
            accent={V.err || "#FF6C6C"}
            pad="20px 16px"
            style={{
              margin: "16px",
              background: V.surf2,
              textAlign: "center",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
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
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-medium, 14px)",
                    lineHeight: "1.3",
                    family: t.dfont,
                  }),
                  color: V.ink,
                }}
              >
                INVENTORY FETCH TIMEOUT
              </div>
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-small, 12px)",
                    lineHeight: "1.5",
                    family: t.font,
                  }),
                  color: V.ink2,
                  marginTop: "4px",
                  maxWidth: "280px",
                }}
              >
                Asset server timeout while loading resident inventory. Managed
                async query recovery injected.
              </div>
            </div>
            <ActionButton
              variant="primary"
              label="Retry Inventory Fetch"
              onClick={() => {
                actions.runAsyncQuery(
                  "inventory",
                  () => new Promise((resolve) => setTimeout(resolve, 300))
                );
              }}
              style={{
                padding: `0 calc(${pad} * 1.35)`,
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
                letterSpacing: ".14em",
              }}
            >
              <Icon name="refresh-cw" size={14} />
              RETRY INVENTORY FETCH
            </ActionButton>
          </SurfacePanel>
        ) : nodes.length === 0 &&
          (q || activeAssetTypes.length > 0 || curSub === "RECENT") ? (
          <div
            style={{
              padding: `calc(${pad} * 2) calc(${pad} * 1.35)`,
              textAlign: "center",
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-small, 12px)",
                lineHeight: "1.5",
                family: t.font,
              }),
              color: V.ink2,
            }}
          >
            {q
              ? `No inventory items match '${(state.invFilterQuery || "").trim()}'`
              : "No inventory items match the active filters"}
          </div>
        ) : isGrid ? (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(136px, 1fr))",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
              padding: bleed
                ? `calc(${pad} * 0.65) ${pad}`
                : `calc(${pad} * 0.65) calc(${pad} * 1.35)`,
              alignContent: "start",
            }}
          >
            {nodes.map((n) => (
              <KInteractive
                key={n.name}
                onClick={() => handleRowClick(n)}
                onPointerDown={() => handlePointerDown(n)}
                onPointerUp={handlePointerUpOrLeave}
                onPointerLeave={handlePointerUpOrLeave}
                label={n.name}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "flex-start",
                  justifyContent: "space-between",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  minHeight: "88px",
                  padding: pad,
                  border: "1px solid " + (n.isSelected ? V.pri : V.outv),
                  borderRadius: V.rs,
                  background: n.isSelected ? V.priC : V.surf,
                  cursor: "pointer",
                  textAlign: "left",
                }}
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
                <div
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    }}
                  >
                    {state.invSelectMode && !n.isFolder && (
                      <Icon
                        name={n.isSelected ? "check-square" : "square"}
                        size={15}
                        style={{
                          color: n.isSelected ? V.onpriC : V.pri,
                          flexShrink: 0,
                        }}
                      />
                    )}
                    <Icon
                      name={n.icon}
                      size={18}
                      style={{
                        color: n.isSelected ? V.onpriC : V.sec2,
                        flexShrink: 0,
                      }}
                    />
                  </div>
                  {n.isFolder ? (
                    <Icon
                      name={n.chev}
                      size={14}
                      style={{
                        color: n.isSelected ? V.onpriC : V.pri,
                        flexShrink: 0,
                      }}
                    />
                  ) : n.ver ? (
                    <span
                      style={{
                        ...createTypographyStyle({
                          weight: 400,
                          size: "var(--ktheme-font-size-micro, 10px)",
                          lineHeight: 1,
                          family: t.font,
                        }),
                        color: n.isSelected ? V.onpriC : V.ink2,
                      }}
                    >
                      {n.ver}
                    </span>
                  ) : null}
                </div>
                <span
                  style={{
                    width: "100%",
                    ...createTypographyStyle({
                      weight: 500,
                      size: "var(--ktheme-font-size-small, 12px)",
                      lineHeight: 1.25,
                      family: t.font,
                    }),
                    color: n.isSelected ? V.onpriC : V.ink,
                    overflow: "hidden",
                    whiteSpace: "nowrap",
                    textOverflow: "ellipsis",
                  }}
                >
                  {n.name}
                </span>
              </KInteractive>
            ))}
          </div>
        ) : (
          nodes.map((n) => {
            const indent = bleed
              ? {
                  display: "flex",
                  alignItems: "center",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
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
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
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
                    style={{
                      color: n.isSelected ? V.onpriC : V.pri,
                      flexShrink: 0,
                    }}
                  />
                )}
                <Icon
                  name={n.chev}
                  size={16}
                  style={{
                    color: n.isSelected ? V.onpriC : V.pri,
                    flexShrink: 0,
                  }}
                />
                <Icon
                  name={n.icon}
                  size={16}
                  style={{
                    color: n.isSelected ? V.onpriC : V.sec2,
                    flexShrink: 0,
                  }}
                />
                <span
                  style={{
                    flex: 1,
                    ...createTypographyStyle({
                      weight: "400",
                      size: "var(--ktheme-font-size-body, 13px)",
                      lineHeight: "1.2",
                      family: t.font,
                    }),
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
                    ...createTypographyStyle({
                      weight: "400",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1",
                      family: t.font,
                    }),
                    color: n.isSelected ? V.onpriC : V.ink2,
                  }}
                >
                  {n.ver}
                </span>
              </KInteractive>
            );
          })
        )}
      </ScreenContainer>

      {showEmptyTrash && (
        <SurfacePanel
          accent={V.err || "#FF6C6C"}
          pad="10px 12px"
          style={{
            margin: bleed ? "8px 10px 4px" : "8px 16px 4px",
            background: V.surf2,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
              minWidth: 0,
            }}
          >
            <Icon
              name="trash-2"
              size={16}
              style={{ color: V.err || "#FF6C6C", flexShrink: 0 }}
            />
            <span
              style={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1.2",
                  family: t.font,
                }),
                color: V.ink,
              }}
            >
              {trashCount > 0
                ? `${trashCount} item${trashCount === 1 ? "" : "s"} in Trash`
                : "Trash is empty"}
            </span>
          </div>
          <ActionButton
            variant="danger"
            label="Empty Trash"
            disabled={trashCount === 0}
            onClick={actions.invOpenPurgeModal}
            style={{
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
              letterSpacing: ".1em",
              padding: `0 ${pad}`,
            }}
          >
            <Icon name="trash-2" size={15} /> EMPTY TRASH
          </ActionButton>
        </SurfacePanel>
      )}

      {hasSelected && (
        <SurfacePanel
          accent={V.pri}
          pad="10px"
          style={{
            margin: bleed ? "8px 10px 10px" : "8px 16px 12px",
            background: V.surf2,
            boxShadow: "0 6px 20px rgba(0,0,0,0.4)",
            display: "flex",
            flexDirection: "column",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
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
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.font,
                }),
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
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.font,
                }),
                color: V.ink2,
                cursor: "pointer",
              }}
              role="button"
              tabIndex={0}
            >
              CANCEL
            </span>
          </div>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <ActionButton
              variant="primary"
              flex={1}
              label="Wear selected items"
              onClick={actions.invWearSelected}
              style={{
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
                letterSpacing: ".1em",
              }}
            >
              <Icon name="shirt" size={16} /> WEAR
            </ActionButton>
            <ActionButton
              flex={1}
              label="Add selected items"
              onClick={actions.invAddSelected}
              style={{
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
                letterSpacing: ".1em",
              }}
            >
              <Icon name="plus" size={16} /> ADD
            </ActionButton>
            <ActionButton
              flex={1}
              label="Move selected items to folder"
              onClick={actions.invOpenMoveModal}
              style={{
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
                letterSpacing: ".1em",
              }}
            >
              <Icon name="folder-input" size={16} /> MOVE TO…
            </ActionButton>
            <ActionButton
              variant="danger"
              flex={1}
              label="Delete selected items"
              onClick={actions.invDeleteSelected}
              style={{
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
                letterSpacing: ".1em",
              }}
            >
              <Icon name="trash-2" size={16} /> DELETE
            </ActionButton>
          </div>
        </SurfacePanel>
      )}

      {state.invMoveModal && (
        <SurfacePanel
          accent={V.pri}
          pad="12px"
          style={{
            margin: bleed ? "8px 10px 10px" : "8px 16px 12px",
            background: V.surf2,
            display: "flex",
            flexDirection: "column",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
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
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.font,
                }),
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
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.font,
                }),
                color: V.ink2,
                cursor: "pointer",
              }}
              role="button"
              tabIndex={0}
            >
              CANCEL
            </span>
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            {targetFolders.map((folder) => (
              <ActionButton
                key={folder}
                fullWidth
                label={`Move to ${folder}`}
                onClick={() => actions.invMoveSelected(folder)}
                style={{
                  justifyContent: "flex-start",
                  padding: `0 ${pad}`,
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                }}
              >
                <Icon name="folder" size={16} style={{ color: V.sec2 }} />
                <span
                  style={{
                    ...createTypographyStyle({
                      weight: "600",
                      size: "var(--ktheme-font-size-small, 12px)",
                      lineHeight: "1",
                      family: t.font,
                    }),
                    color: V.ink,
                  }}
                >
                  {folder}
                </span>
              </ActionButton>
            ))}
          </div>
        </SurfacePanel>
      )}

      <AccessibleDialogPortal
        isOpen={Boolean(activeActionItem)}
        onClose={handleCloseActionSheet}
        role="dialog"
        ariaLabelledby="inv-item-sheet-title"
        ariaDescribedby="inv-item-sheet-desc"
      >
        {activeActionItem && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 1000,
              background: "rgba(0,0,0,0.62)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: pad,
            }}
          >
            <SurfacePanel
              accent={V.pri}
              pad="18px 16px"
              style={{
                width: "100%",
                maxWidth: "360px",
                background: V.surf,
                display: "flex",
                flexDirection: "column",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    minWidth: 0,
                  }}
                >
                  <Icon
                    name={activeActionItem.icon}
                    size={18}
                    style={{ color: V.pri, flexShrink: 0 }}
                  />
                  <span
                    id="inv-item-sheet-title"
                    style={{
                      ...createTypographyStyle({
                        weight: "700",
                        size: "var(--ktheme-font-size-medium, 14px)",
                        lineHeight: "1.2",
                        family: t.dfont,
                      }),
                      color: V.ink,
                      overflow: "hidden",
                      whiteSpace: "nowrap",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {activeActionItem.name}
                  </span>
                </div>
                <ActionButton
                  label="Close item actions"
                  onClick={handleCloseActionSheet}
                  style={{ minWidth: "36px", padding: "0 8px" }}
                >
                  <Icon name="x" size={15} />
                </ActionButton>
              </div>
              <p
                id="inv-item-sheet-desc"
                style={{
                  margin: 0,
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1.4",
                    family: t.font,
                  }),
                  color: V.ink2,
                  letterSpacing: ".06em",
                  textTransform: "uppercase",
                }}
              >
                {(
                  INVENTORY_ASSET_FILTERS.find(
                    (f) => f.id === activeActionItem.assetType
                  )?.label || "Item"
                ).toUpperCase()}
                {activeActionItem.tags.includes("worn") ? " · WORN" : ""}
              </p>

              {actionSheetMode === "rename" ? (
                <form
                  onSubmit={handleRenameSubmit}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  }}
                >
                  <FormInput
                    aria-label="New item name"
                    placeholder="Enter new item name…"
                    value={renameValue}
                    data-primary="true"
                    aria-invalid={renameError ? "true" : undefined}
                    onChange={(e) => {
                      setRenameValue(e.target.value);
                      if (renameError) setRenameError("");
                    }}
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      height: "44px",
                      padding: `0 ${pad}`,
                      border:
                        "1px solid " +
                        (renameError ? V.err || "#FF6C6C" : V.outv),
                      borderRadius: V.rs,
                      background: V.surf2,
                      color: V.ink,
                      ...createTypographyStyle({
                        weight: "400",
                        size: "var(--ktheme-font-size-small, 12px)",
                        lineHeight: "1",
                        family: t.font,
                      }),
                    }}
                  />
                  {renameError && (
                    <div
                      role="alert"
                      style={{
                        ...createTypographyStyle({
                          weight: "500",
                          size: "var(--ktheme-font-size-micro, 10px)",
                          lineHeight: "1.3",
                          family: t.font,
                        }),
                        color: V.err || "#FF6C6C",
                      }}
                    >
                      {renameError}
                    </div>
                  )}
                  <div
                    style={{
                      display: "flex",
                      gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    }}
                  >
                    <ActionButton
                      flex={1}
                      label="Cancel rename"
                      onClick={() => {
                        setActionSheetMode("menu");
                        setRenameError("");
                      }}
                    >
                      BACK
                    </ActionButton>
                    <ActionButton
                      as="button"
                      type="submit"
                      variant="primary"
                      flex={1}
                      label="Save item name"
                    >
                      SAVE NAME
                    </ActionButton>
                  </div>
                </form>
              ) : actionSheetMode === "move" ? (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  }}
                >
                  {targetFolders.map((folder) => (
                    <ActionButton
                      key={folder}
                      fullWidth
                      label={`Move item to ${folder}`}
                      onClick={() => {
                        actions.invMoveItem(activeActionItem.name, folder);
                        handleCloseActionSheet();
                      }}
                      style={{
                        justifyContent: "flex-start",
                        padding: `0 ${pad}`,
                        gap: LK?.gap || "var(--ktheme-gap, 8px)",
                      }}
                    >
                      <Icon name="folder" size={16} style={{ color: V.sec2 }} />
                      <span>{folder}</span>
                    </ActionButton>
                  ))}
                  <ActionButton
                    fullWidth
                    label="Cancel move"
                    onClick={() => setActionSheetMode("menu")}
                  >
                    BACK
                  </ActionButton>
                </div>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    }}
                  >
                    <ActionButton
                      variant="primary"
                      flex={1}
                      data-primary="true"
                      label={`Wear ${activeActionItem.name}`}
                      onClick={() => {
                        actions.invWearItem(activeActionItem.name);
                        handleCloseActionSheet();
                      }}
                      style={{
                        gap: LK?.gap || "var(--ktheme-gap, 8px)",
                        letterSpacing: ".1em",
                      }}
                    >
                      <Icon name="shirt" size={15} /> WEAR
                    </ActionButton>
                    <ActionButton
                      flex={1}
                      label={`Add ${activeActionItem.name}`}
                      onClick={() => {
                        actions.invAddItem(activeActionItem.name);
                        handleCloseActionSheet();
                      }}
                      style={{
                        gap: LK?.gap || "var(--ktheme-gap, 8px)",
                        letterSpacing: ".1em",
                      }}
                    >
                      <Icon name="plus" size={15} /> ADD
                    </ActionButton>
                  </div>
                  <ActionButton
                    fullWidth
                    label={`Rename ${activeActionItem.name}`}
                    onClick={() => {
                      setRenameValue(activeActionItem.name);
                      setRenameError("");
                      setActionSheetMode("rename");
                    }}
                    style={{
                      justifyContent: "flex-start",
                      padding: `0 ${pad}`,
                      gap: LK?.gap || "var(--ktheme-gap, 8px)",
                      letterSpacing: ".08em",
                    }}
                  >
                    <Icon name="pencil" size={15} /> RENAME
                  </ActionButton>
                  <ActionButton
                    fullWidth
                    label={`Move ${activeActionItem.name}`}
                    onClick={() => setActionSheetMode("move")}
                    style={{
                      justifyContent: "flex-start",
                      padding: `0 ${pad}`,
                      gap: LK?.gap || "var(--ktheme-gap, 8px)",
                      letterSpacing: ".08em",
                    }}
                  >
                    <Icon name="folder-input" size={15} /> MOVE
                  </ActionButton>
                  <ActionButton
                    fullWidth
                    label={`Share ${activeActionItem.name}`}
                    onClick={() => {
                      actions.invShareItem(activeActionItem.name);
                      handleCloseActionSheet();
                    }}
                    style={{
                      justifyContent: "flex-start",
                      padding: `0 ${pad}`,
                      gap: LK?.gap || "var(--ktheme-gap, 8px)",
                      letterSpacing: ".08em",
                    }}
                  >
                    <Icon name="share-2" size={15} /> SHARE
                  </ActionButton>
                  <ActionButton
                    variant="danger"
                    fullWidth
                    label={`Delete ${activeActionItem.name}`}
                    onClick={() => {
                      actions.invDeleteItem(activeActionItem.name);
                      handleCloseActionSheet();
                    }}
                    style={{
                      justifyContent: "flex-start",
                      padding: `0 ${pad}`,
                      gap: LK?.gap || "var(--ktheme-gap, 8px)",
                      letterSpacing: ".08em",
                    }}
                  >
                    <Icon name="trash-2" size={15} /> DELETE
                  </ActionButton>
                </div>
              )}
            </SurfacePanel>
          </div>
        )}
      </AccessibleDialogPortal>

      <AccessibleDialogPortal
        isOpen={Boolean(state.invPurgeModal)}
        onClose={actions.invClosePurgeModal}
        role="alertdialog"
        ariaLabelledby="inv-purge-trash-title"
        ariaDescribedby="inv-purge-trash-desc"
      >
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(0,0,0,0.62)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: pad,
          }}
        >
          <SurfacePanel
            accent={V.err || "#FF6C6C"}
            pad="18px 16px"
            style={{
              width: "100%",
              maxWidth: "360px",
              background: V.surf,
              display: "flex",
              flexDirection: "column",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
              }}
            >
              <Icon
                name="trash-2"
                size={18}
                style={{ color: V.err || "#FF6C6C" }}
              />
              <span
                id="inv-purge-trash-title"
                style={{
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-medium, 14px)",
                    lineHeight: "1.2",
                    family: t.dfont,
                  }),
                  color: V.ink,
                  letterSpacing: ".1em",
                }}
              >
                EMPTY TRASH?
              </span>
            </div>
            <p
              id="inv-purge-trash-desc"
              style={{
                margin: 0,
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1.5",
                  family: t.font,
                }),
                color: V.ink2,
              }}
            >
              Permanently delete {trashCount} item{trashCount === 1 ? "" : "s"}{" "}
              in Trash? System folders will not be affected. This action cannot
              be undone.
            </p>
            <div
              style={{
                display: "flex",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
                marginTop: "4px",
              }}
            >
              <ActionButton
                flex={1}
                label="Cancel purge trash"
                onClick={actions.invClosePurgeModal}
                style={{ letterSpacing: ".1em" }}
              >
                CANCEL
              </ActionButton>
              <ActionButton
                variant="danger"
                flex={1}
                data-primary="true"
                label="Confirm purge trash"
                onClick={actions.invPurgeTrash}
                style={{
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  letterSpacing: ".1em",
                }}
              >
                <Icon name="trash-2" size={15} /> PURGE TRASH
              </ActionButton>
            </div>
          </SurfacePanel>
        </div>
      </AccessibleDialogPortal>

      <AccessibleDialogPortal
        isOpen={Boolean(state.invNewFolderModal)}
        onClose={handleCloseNewFolder}
        role="dialog"
        ariaLabelledby="inv-new-folder-title"
        ariaDescribedby="inv-new-folder-desc"
      >
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(0,0,0,0.62)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: pad,
          }}
        >
          <SurfacePanel
            accent={V.pri}
            pad="18px 16px"
            style={{
              width: "100%",
              maxWidth: "360px",
              background: V.surf,
              display: "flex",
              flexDirection: "column",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
              }}
            >
              <Icon name="folder-plus" size={18} style={{ color: V.pri }} />
              <span
                id="inv-new-folder-title"
                style={{
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-medium, 14px)",
                    lineHeight: "1.2",
                    family: t.dfont,
                  }),
                  color: V.ink,
                  letterSpacing: ".1em",
                }}
              >
                NEW FOLDER
              </span>
            </div>
            <p
              id="inv-new-folder-desc"
              style={{
                margin: 0,
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1.4",
                  family: t.font,
                }),
                color: V.ink2,
              }}
            >
              Create a custom folder in <strong>{newFolderParent}</strong>.
            </p>
            <form
              onSubmit={handleCreateFolderSubmit}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
              }}
            >
              <FormInput
                aria-label="Folder name"
                placeholder="Enter folder name…"
                value={newFolderName}
                data-primary="true"
                aria-invalid={newFolderError ? "true" : undefined}
                onChange={(e) => {
                  setNewFolderName(e.target.value);
                  if (newFolderError) setNewFolderError("");
                }}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  height: "44px",
                  padding: `0 ${pad}`,
                  border:
                    "1px solid " +
                    (newFolderError ? V.err || "#FF6C6C" : V.outv),
                  borderRadius: V.rs,
                  background: V.surf2,
                  color: V.ink,
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-small, 12px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                }}
              />
              {newFolderError && (
                <div
                  role="alert"
                  style={{
                    ...createTypographyStyle({
                      weight: "500",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1.3",
                      family: t.font,
                    }),
                    color: V.err || "#FF6C6C",
                  }}
                >
                  {newFolderError}
                </div>
              )}
              <div
                style={{
                  display: "flex",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  marginTop: "2px",
                }}
              >
                <ActionButton
                  flex={1}
                  label="Cancel new folder"
                  onClick={handleCloseNewFolder}
                  style={{ letterSpacing: ".1em" }}
                >
                  CANCEL
                </ActionButton>
                <ActionButton
                  as="button"
                  type="submit"
                  variant="primary"
                  flex={1}
                  label="Create folder"
                  style={{
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    letterSpacing: ".1em",
                  }}
                >
                  <Icon name="folder-plus" size={15} /> CREATE FOLDER
                </ActionButton>
              </div>
            </form>
          </SurfacePanel>
        </div>
      </AccessibleDialogPortal>
    </>
  );
}
