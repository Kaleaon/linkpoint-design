import { useState, useRef, useMemo, useContext } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { ThemeContext, ThemeTokensContext } from "../context/ThemeContext.jsx";
import { subView } from "../theme/constants.js";
import { REGIONS, REGION_META, checkRegionHealth } from "../data/content.js";
import Icon from "../components/Icon.jsx";
import KInteractive, { KButton } from "../components/KInteractive.jsx";
import SearchCombobox from "../components/SearchCombobox.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import DirectionalPad from "../components/DirectionalPad.jsx";
import TeleportRecoverySheet from "../components/TeleportRecoverySheet.jsx";
import AccessibleDialogPortal from "../components/AccessibleDialogPortal.jsx";

export default function Map() {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const tokensCtx = useContext(ThemeTokensContext);
  const themeCtx = useContext(ThemeContext);
  const ctx = tokensCtx || themeCtx;
  const V = ctx?.V || { rs: "var(--ktheme-rs, 4px)" };
  const LK = ctx?.LK || { gap: "var(--ktheme-gap, 8px)" };
  const pad = ctx?.pad || "var(--ktheme-pad, 12px)";
  const [tileOk, setTileOk] = useState(true);

  // Viewport scale (zoom) and offset (pan)
  const [zoom, setZoom] = useState(1.0);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const panStartRef = useRef({ x: 0, y: 0 });

  // Search query & auto-completion state
  const [query, setQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const [selectedRegion, setSelectedRegion] = useState("Da Boom");
  const [targetCoords, setTargetCoords] = useState(null);
  const [showControlsSheet, setShowControlsSheet] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);

  const mini = subView(state, "Map") === "MINI";

  // Coordinate regex parser for forms like <112, 44, 51>, 112,44,51 or 112/44/51
  const parsedCoords = useMemo(() => {
    if (!query) return null;
    const match = query.match(
      /(?:<)?\s*(\d+)\s*[\s,/]\s*(\d+)(?:\s*[\s,/]\s*(\d+))?\s*(?:>)?/
    );
    if (match) {
      return `<${match[1]}, ${match[2]}, ${match[3] || 20}>`;
    }
    return null;
  }, [query]);

  // Generate suggestions matching query from REGION_META and REGIONS
  const suggestions = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase().trim();
    const results = [];

    // Check REGION_META
    Object.entries(REGION_META).forEach(([key, meta]) => {
      const matchKey = key.toLowerCase().includes(q);
      const matchName = meta.name.toLowerCase().includes(q);
      const matchCoords = meta.coords.toLowerCase().includes(q);
      if (matchKey || matchName || matchCoords) {
        if (!results.some((r) => r.name === meta.name)) {
          results.push({
            name: meta.name,
            sub: meta.coords + " · " + meta.avatars,
            meta,
          });
        }
      }
    });

    // Check REGIONS
    REGIONS.forEach(([name, info]) => {
      if (name.toLowerCase().includes(q) || info.toLowerCase().includes(q)) {
        if (!results.some((r) => r.name === name)) {
          results.push({
            name,
            sub: info,
          });
        }
      }
    });

    // If query parses as coordinates, add explicit coordinate jump option
    if (parsedCoords) {
      results.unshift({
        name: `Jump to coordinates ${parsedCoords}`,
        sub: "Coordinate search result",
        coords: parsedCoords,
        isCoord: true,
      });
    }

    return results;
  }, [query, parsedCoords]);

  // Pan offsets for regions in grid
  const regionOffsets = {
    "Da Boom": { x: 60, y: 60 },
    "Bay City — Hollywood": { x: -60, y: 60 },
    Ahern: { x: 60, y: -60 },
    "Sansara Ridge": { x: -60, y: -60 },
  };

  const handleSelectSuggestion = (sug) => {
    if (sug.isCoord) {
      setQuery(sug.coords);
      setTargetCoords(sug.coords);
      setSelectedRegion("Coordinates: " + sug.coords);
      setPan({ x: -40, y: 40 });
    } else {
      setQuery(sug.name);
      setSelectedRegion(sug.name);
      const offset = regionOffsets[sug.name] ||
        regionOffsets[sug.name.split("—")[0].trim()] || { x: -50, y: 30 };
      setPan(offset);
      if (sug.meta) {
        setTargetCoords(sug.meta.coords);
      } else {
        setTargetCoords(null);
      }
    }
    setShowSuggestions(false);
    setActiveSuggestionIndex(-1);
  };

  const isSuggestionsOpen = showSuggestions && suggestions.length > 0;
  const activeOptionId =
    isSuggestionsOpen &&
    activeSuggestionIndex >= 0 &&
    activeSuggestionIndex < suggestions.length
      ? `map-suggestion-option-${activeSuggestionIndex}`
      : undefined;

  const handleSearchKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      if (suggestions.length > 0) {
        e.preventDefault();
        setShowSuggestions(true);
        setActiveSuggestionIndex((prev) =>
          prev < 0 || prev >= suggestions.length - 1 ? 0 : prev + 1
        );
      }
    } else if (e.key === "ArrowUp") {
      if (suggestions.length > 0) {
        e.preventDefault();
        setShowSuggestions(true);
        setActiveSuggestionIndex((prev) =>
          prev <= 0 ? suggestions.length - 1 : prev - 1
        );
      }
    } else if (e.key === "Home") {
      if (isSuggestionsOpen) {
        e.preventDefault();
        setActiveSuggestionIndex(0);
      }
    } else if (e.key === "End") {
      if (isSuggestionsOpen) {
        e.preventDefault();
        setActiveSuggestionIndex(suggestions.length - 1);
      }
    } else if (e.key === "Escape") {
      if (showSuggestions) {
        e.preventDefault();
        setShowSuggestions(false);
        setActiveSuggestionIndex(-1);
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (suggestions.length > 0) {
        const idx =
          activeSuggestionIndex >= 0 &&
          activeSuggestionIndex < suggestions.length
            ? activeSuggestionIndex
            : 0;
        handleSelectSuggestion(suggestions[idx]);
      } else if (parsedCoords) {
        setTargetCoords(parsedCoords);
        setSelectedRegion("Coordinates: " + parsedCoords);
        setPan({ x: -40, y: 40 });
        setShowSuggestions(false);
        setActiveSuggestionIndex(-1);
      }
    }
  };

  // Zoom handlers (0.5x min to 3.0x max in 0.25x steps)
  const handleZoomIn = () => {
    setZoom((z) => Math.min(3.0, +(z + 0.25).toFixed(2)));
    actions.notify("Zoomed in map view");
  };

  const handleZoomOut = () => {
    setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)));
    actions.notify("Zoomed out map view");
  };

  const handleReset = () => {
    setZoom(1.0);
    setPan({ x: 0, y: 0 });
    setQuery("");
    setSelectedRegion("Da Boom");
    setTargetCoords(null);
    setShowSuggestions(false);
    setActiveSuggestionIndex(-1);
    actions.notify("Centered on current location");
  };

  const handlePanBy = (dx, dy, direction) => {
    setPan((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
    if (direction) {
      actions.notify(`Panned map ${direction}`);
    }
  };

  const handleResetPan = () => {
    setPan({ x: 0, y: 0 });
    actions.notify("Reset map pan offset");
  };

  const currentSlurl = `secondlife://${encodeURIComponent(
    selectedRegion
  )}/128/128/26`;

  // Viewport drag pan handlers
  const handleMouseDown = (e) => {
    if (e.target.closest(".map-control-overlay")) return;
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    panStartRef.current = { ...pan };
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({
      x: panStartRef.current.x + dx,
      y: panStartRef.current.y + dy,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleTouchStart = (e) => {
    if (e.target.closest(".map-control-overlay")) return;
    if (e.touches.length === 1) {
      setIsDragging(true);
      dragStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
      };
      panStartRef.current = { ...pan };
    }
  };

  const handleTouchMove = (e) => {
    if (!isDragging || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - dragStartRef.current.x;
    const dy = e.touches[0].clientY - dragStartRef.current.y;
    setPan({
      x: panStartRef.current.x + dx,
      y: panStartRef.current.y + dy,
    });
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  const mapBoxStyle = {
    flex: 1,
    minHeight: 0,
    margin: "2px 16px",
    position: "relative",
    overflow: "hidden",
  };
  const mapFootStyle = {
    flex: "0 0 auto",
    flexShrink: 0,
    display: "flex",
    gap: LK?.gap || "var(--ktheme-gap, 8px)",
    padding: `${pad} ${pad} calc(${pad} + env(safe-area-inset-bottom, 0px))`,
  };

  return (
    <ScreenContainer
      fullBleed
      padding={0}
      gap={0}
      style={{ overflow: "hidden" }}
    >
      <SurfacePanel
        pad="0"
        style={mapBoxStyle}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Floating Search Input Overlay */}
        <div
          className="map-control-overlay"
          style={{
            position: "absolute",
            left: "10px",
            top: "10px",
            right: "64px",
            zIndex: 12,
          }}
        >
          <div
            style={{
              position: "relative",
              display: "flex",
              alignItems: "center",
            }}
          >
            <div
              style={{
                position: "absolute",
                left: "10px",
                color: "var(--ktheme-ink2)",
                pointerEvents: "none",
                display: "flex",
                alignItems: "center",
              }}
            >
              <Icon name="search" size={14} />
            </div>
            <SearchCombobox
              id="map-region-search"
              type="text"
              controlsId="map-suggestions-listbox"
              activeDescendantId={activeOptionId}
              expanded={isSuggestionsOpen}
              resultCount={suggestions.length}
              itemLabel="regions"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setShowSuggestions(true);
                setActiveSuggestionIndex(-1);
              }}
              onFocus={() => setShowSuggestions(true)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search region or <x, y, z>..."
              ariaLabel="Search map region or coordinates"
              style={{
                width: "100%",
                height: "44px",
                paddingLeft: "30px",
                paddingRight: query ? "28px" : "10px",
                borderRadius: V.rs,
                border: "1px solid var(--ktheme-outv)",
                background: "var(--ktheme-surf)",
                color: "var(--ktheme-ink)",
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1",
                  family: "var(--ktheme-font, system-ui, sans-serif)",
                }),
                boxShadow: "0 2px 8px rgba(0,0,0,0.25)",
              }}
            />
            {query ? (
              <KButton
                onClick={() => {
                  setQuery("");
                  setShowSuggestions(false);
                  setActiveSuggestionIndex(-1);
                }}
                label="Clear search"
                style={{
                  position: "absolute",
                  right: "8px",
                  cursor: "pointer",
                  background: "transparent",
                  border: "none",
                  color: "var(--ktheme-ink2)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: `calc(${pad} * 0.25)`,
                }}
              >
                <Icon name="x" size={14} />
              </KButton>
            ) : null}
          </div>

          {/* Auto-complete suggestions dropdown */}
          {isSuggestionsOpen ? (
            <SurfacePanel
              id="map-suggestions-listbox"
              role="listbox"
              aria-label="Region suggestions"
              pad="0"
              tone="elevated"
              elevation="floating"
              style={{
                position: "absolute",
                top: "40px",
                left: 0,
                right: 0,
                maxHeight: "180px",
                overflowY: "auto",
                zIndex: 20,
              }}
            >
              {suggestions.map((sug, idx) => {
                const isActive = activeSuggestionIndex === idx;
                return (
                  <div
                    key={sug.name}
                    id={`map-suggestion-option-${idx}`}
                    role="option"
                    aria-selected={isActive}
                    onMouseEnter={() => setActiveSuggestionIndex(idx)}
                    onClick={() => handleSelectSuggestion(sug)}
                    style={{
                      padding: `calc(${pad} * 0.65) ${pad}`,
                      borderBottom:
                        idx < suggestions.length - 1
                          ? "1px solid var(--ktheme-outv)"
                          : "none",
                      background: isActive
                        ? "color-mix(in srgb, var(--ktheme-pri) 15%, transparent)"
                        : "transparent",
                      cursor: "pointer",
                      display: "flex",
                      flexDirection: "column",
                      gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
                    }}
                  >
                    <span
                      style={{
                        ...createTypographyStyle({
                          weight: "600",
                          size: "var(--ktheme-font-size-micro, 10px)",
                          lineHeight: "1.2",
                          family: "var(--ktheme-font, system-ui, sans-serif)",
                        }),
                        color: "var(--ktheme-pri)",
                      }}
                    >
                      {sug.name}
                    </span>
                    <span
                      style={{
                        ...createTypographyStyle({
                          weight: "400",
                          size: "var(--ktheme-font-size-micro, 10px)",
                          lineHeight: "1.2",
                          family: "var(--ktheme-font, system-ui, sans-serif)",
                        }),
                        color: "var(--ktheme-ink2)",
                      }}
                    >
                      {sug.sub}
                    </span>
                  </div>
                );
              })}
            </SurfacePanel>
          ) : null}
        </div>

        {/* Dynamic Transformed Map Viewport Layer (Zoom + Pan) */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: "center center",
            transition: isDragging ? "none" : "transform 0.15s ease-out",
            cursor: isDragging ? "grabbing" : "grab",
          }}
        >
          {/* Region Grid Ground */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gridTemplateRows: "1fr 1fr",
            }}
          >
            {(mini ? [] : REGIONS).map(([name, meta], i) => {
              const isSelected = selectedRegion
                ? selectedRegion === name || selectedRegion.includes(name)
                : i === 0;
              const health = checkRegionHealth(name);
              const statusColor =
                health.status === "offline"
                  ? "var(--ktheme-err)"
                  : health.status === "full"
                    ? "var(--ktheme-warn, var(--ktheme-err))"
                    : "var(--ktheme-ok, var(--ktheme-pri))";
              const statusLabel =
                health.status === "offline"
                  ? "OFFLINE"
                  : health.status === "full"
                    ? "FULL"
                    : "ONLINE";
              return (
                <KInteractive
                  key={name}
                  onClick={() => {
                    setSelectedRegion(name);
                    actions.notify(`Selected region: ${name}`);
                    const offset = regionOffsets[name] || { x: 0, y: 0 };
                    setPan(offset);
                  }}
                  label={`Select region ${name}`}
                  style={{
                    border: "1px solid var(--ktheme-outv)",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "flex-end",
                    padding: `calc(${pad} * 0.65)`,
                    background: isSelected
                      ? "color-mix(in srgb, var(--ktheme-pri) 15%, transparent)"
                      : "var(--ktheme-surf2)",
                    borderColor: isSelected
                      ? "var(--ktheme-pri)"
                      : "var(--ktheme-outv)",
                    boxShadow: isSelected
                      ? "inset 0 0 0 2px var(--ktheme-pri)"
                      : "none",
                    cursor: "pointer",
                    textAlign: "left",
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
                    <span
                      style={{
                        ...createTypographyStyle({
                          weight: "600",
                          size: "var(--ktheme-font-size-micro, 10px)",
                          lineHeight: "1.25",
                          family: "var(--ktheme-font, system-ui, sans-serif)",
                        }),
                        color: "var(--ktheme-ink)",
                        display: "block",
                      }}
                    >
                      {name}
                    </span>
                    <span
                      data-testid={`map-region-status-${name}`}
                      style={{
                        ...createTypographyStyle({
                          weight: "700",
                          size: "var(--ktheme-font-size-micro, 10px)",
                          lineHeight: "1",
                          family: "var(--ktheme-font, system-ui, sans-serif)",
                        }),
                        color: statusColor,
                        letterSpacing: ".08em",
                      }}
                    >
                      {statusLabel}
                    </span>
                  </div>
                  <span
                    style={{
                      ...createTypographyStyle({
                        weight: "400",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1.25",
                        family: "var(--ktheme-font, system-ui, sans-serif)",
                      }),
                      color: "var(--ktheme-ink2)",
                      display: "block",
                    }}
                  >
                    {meta}
                  </span>
                </KInteractive>
              );
            })}
          </div>

          {/* SL Map Tile Image Layer */}
          <div
            style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
          >
            {tileOk ? (
              <img
                src="https://secondlife-maps-cdn.akamaized.net/map-1-1000-1000-objects.jpg"
                alt="Map Tile"
                onError={() => setTileOk(false)}
                style={{
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  opacity: 0.9,
                }}
              />
            ) : null}
          </div>

          {/* User / Target Marker Pin */}
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              width: "14px",
              height: "14px",
              margin: "-7px 0 0 -7px",
              borderRadius: V.rs,
              background: "var(--ktheme-pri)",
              border: "2px solid var(--ktheme-bg)",
              boxShadow: "0 0 8px var(--ktheme-pri)",
              zIndex: 5,
              pointerEvents: "none",
            }}
          />
        </div>

        {/* Minimap Position Readout Overlay (if subView is MINI) */}
        {mini ? (
          <SurfacePanel
            className="map-control-overlay"
            pad="8px 10px"
            style={{
              position: "absolute",
              left: "10px",
              top: "54px",
              zIndex: 10,
              display: "flex",
              flexDirection: "column",
              gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
            }}
          >
            {[
              ["REGION", selectedRegion || "Da Boom"],
              ["POSITION", targetCoords || "<128, 128, 26>"],
              ["HEADING", "214\u00b0 \u00b7 SW"],
              ["DRAW", state.prefs?.draw || "128m"],
            ].map(([k, v]) => (
              <div
                key={k}
                style={{
                  display: "flex",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1.4",
                    family: "var(--ktheme-font, system-ui, sans-serif)",
                  }),
                  color: "var(--ktheme-ink2)",
                }}
              >
                <span
                  style={{
                    width: "62px",
                    flex: "none",
                    letterSpacing: ".16em",
                    color: "var(--ktheme-pri)",
                  }}
                >
                  {k}
                </span>
                <span>{v}</span>
              </div>
            ))}
          </SurfacePanel>
        ) : null}

        {/* Floating Zoom, Recenter, and Map Controls (capped at 4 buttons) */}
        <div
          className="map-control-overlay"
          data-testid="map-floating-controls"
          style={{
            position: "absolute",
            right: "10px",
            top: "10px",
            zIndex: 10,
            display: "flex",
            flexDirection: "column",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
          }}
        >
          <ActionButton
            onClick={handleZoomIn}
            label="Zoom in map"
            style={{
              width: "44px",
              height: "44px",
              padding: 0,
            }}
          >
            <Icon name="plus" size={16} />
          </ActionButton>
          <ActionButton
            onClick={handleZoomOut}
            label="Zoom out map"
            style={{
              width: "44px",
              height: "44px",
              padding: 0,
            }}
          >
            <Icon name="minus" size={16} />
          </ActionButton>
          <ActionButton
            onClick={handleReset}
            label="Recenter map viewport"
            style={{
              width: "44px",
              height: "44px",
              padding: 0,
              color: "var(--ktheme-pri)",
            }}
          >
            <Icon name="locate-fixed" size={16} />
          </ActionButton>
          <ActionButton
            data-testid="map-controls-button"
            aria-expanded={showControlsSheet}
            onClick={() => setShowControlsSheet((v) => !v)}
            label="Map controls"
            style={{
              width: "44px",
              height: "44px",
              padding: 0,
              color: showControlsSheet ? "var(--ktheme-pri)" : undefined,
            }}
          >
            <Icon name="sliders" size={16} />
          </ActionButton>
        </div>

        {/* Map Controls Sheet (Refresh, Jump to Grid, Legend, Directional Pan) */}
        <AccessibleDialogPortal
          isOpen={showControlsSheet}
          isModal={false}
          inline={true}
          closeOnEscape={true}
          onClose={() => setShowControlsSheet(false)}
          role="dialog"
          ariaLabel="Map controls"
          contentTestId="map-controls-sheet"
          contentClassName="map-control-overlay"
          contentStyle={{
            position: "absolute",
            right: "62px",
            top: "10px",
            zIndex: 15,
            minWidth: "200px",
          }}
        >
          <SurfacePanel
            pad="10px"
            elevation="floating"
            style={{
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
                    family: "var(--ktheme-font, system-ui, sans-serif)",
                  }),
                  letterSpacing: ".14em",
                  color: "var(--ktheme-pri)",
                }}
              >
                MAP CONTROLS
              </span>
              <ActionButton
                compact
                onClick={() => setShowControlsSheet(false)}
                label="Close map controls"
              >
                <Icon name="x" size={13} />
              </ActionButton>
            </div>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
              }}
            >
              <ActionButton
                compact
                onClick={() => {
                  actions.notify("Refreshed map tiles");
                  setShowControlsSheet(false);
                }}
                label="Refresh map"
              >
                REFRESH
              </ActionButton>
              <ActionButton
                compact
                onClick={() => {
                  actions.notify("Jump to grid coordinates");
                  setShowControlsSheet(false);
                }}
                label="Jump to grid"
              >
                JUMP TO GRID
              </ActionButton>
              <ActionButton
                compact
                onClick={() => {
                  actions.notify("Opened map legend");
                  setShowControlsSheet(false);
                }}
                label="Map legend"
              >
                LEGEND
              </ActionButton>
            </div>
          </SurfacePanel>
        </AccessibleDialogPortal>

        {/* Visible Single-Pointer Directional Pan Pad (WCAG 2.5.7 / 2.5.8 44x44px) */}
        <div
          className="map-control-overlay"
          data-testid="map-pan-pad"
          style={{
            position: "absolute",
            right: "10px",
            bottom: "10px",
            zIndex: 10,
          }}
        >
          <DirectionalPad
            useActionButton
            buttonSize="44px"
            iconSize={16}
            gap={`calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`}
            groupLabel="Map pan controls"
            testIdPrefix="map-pan"
            onUp={() => handlePanBy(0, 40, "north")}
            onDown={() => handlePanBy(0, -40, "south")}
            onLeft={() => handlePanBy(40, 0, "west")}
            onRight={() => handlePanBy(-40, 0, "east")}
            onReset={handleResetPan}
            labels={{
              up: "Pan map north",
              down: "Pan map south",
              left: "Pan map west",
              right: "Pan map east",
              reset: "Reset map pan",
            }}
          />
        </div>

        {/* Map Attribution and Zoom Status Note — under the search field
            in the full map (top:64), clear of the bottom-row region
            labels it used to cover (D171); in MINI mode the readout
            occupies the top, so it stays at the bottom where there are
            no labels to cover (regions=[] there). */}
        <SurfacePanel
          className="map-control-overlay"
          pad="4px 6px"
          style={{
            position: "absolute",
            left: "10px",
            ...(mini ? { bottom: "10px" } : { top: "64px" }),
            zIndex: 10,
            ...createTypographyStyle({
              weight: "400",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1.35",
              family: "var(--ktheme-font, system-ui, sans-serif)",
            }),
            color: "var(--ktheme-ink2)",
            maxWidth: "74%",
          }}
        >
          {mini
            ? "minimap · north up · draw " + (state.prefs?.draw || "128m")
            : tileOk
              ? `live SL map tile · zoom ${zoom.toFixed(2)}x`
              : "tile CDN unreachable — themed vector grid fallback"}
        </SurfacePanel>
      </SurfacePanel>

      {/* Teleport Error Recovery Sheet */}
      <TeleportRecoverySheet style={{ margin: "8px 16px 0", flexShrink: 0 }} />

      {/* Compact Share Overflow Menu (Copy SLURL, Show QR, Scan QR) */}
      <AccessibleDialogPortal
        isOpen={showShareMenu}
        isModal={false}
        inline={true}
        closeOnEscape={true}
        onClose={() => setShowShareMenu(false)}
        role="dialog"
        ariaLabel="Share location"
        contentTestId="map-share-menu"
        contentStyle={{
          margin: "8px 16px 0",
          flexShrink: 0,
        }}
      >
        <SurfacePanel
          pad="10px"
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <ActionButton
              compact
              onClick={() => {
                actions.notify(`Copied SLURL: ${currentSlurl}`);
                setShowShareMenu(false);
              }}
              label="Copy SLURL"
            >
              <Icon name="copy" size={13} />
              <span>COPY SLURL</span>
            </ActionButton>
            <ActionButton
              compact
              onClick={() => {
                actions.notify(`Showing QR for ${selectedRegion}`);
                setShowShareMenu(false);
              }}
              label="Show QR"
            >
              <Icon name="qr-code" size={13} />
              <span>SHOW QR</span>
            </ActionButton>
            <ActionButton
              compact
              onClick={() => {
                actions.notify("Opened QR scanner");
                setShowShareMenu(false);
              }}
              label="Scan QR"
            >
              <Icon name="scan-line" size={13} />
              <span>SCAN QR</span>
            </ActionButton>
          </div>
          <ActionButton
            compact
            onClick={() => setShowShareMenu(false)}
            label="Close share menu"
          >
            <Icon name="x" size={13} />
          </ActionButton>
        </SurfacePanel>
      </AccessibleDialogPortal>

      {/* Map Action Footer */}
      <div style={mapFootStyle}>
        <ActionButton
          variant="primary"
          flex={1}
          onClick={() =>
            targetCoords
              ? actions.teleportToRegion(selectedRegion, targetCoords)
              : actions.teleportToRegion(selectedRegion)
          }
          label="Teleport to region"
          style={{
            flexShrink: 0,
            height: "46px",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-small, 12px)",
              lineHeight: "1",
              family: "var(--ktheme-font, system-ui, sans-serif)",
            }),
            letterSpacing: ".2em",
          }}
        >
          <Icon name="zap" size={16} />
          TELEPORT
        </ActionButton>
        <ActionButton
          data-testid="map-open-places-button"
          onClick={() => actions.setScreen("Teleport")}
          label="Open Places"
          style={{
            flexShrink: 0,
            height: "46px",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
          }}
        >
          <Icon name="map-pin" size={16} />
          <span>PLACES</span>
        </ActionButton>
        <ActionButton
          data-testid="map-share-button"
          aria-expanded={showShareMenu}
          onClick={() => setShowShareMenu((v) => !v)}
          label="Share SLURL or QR"
          style={{
            flexShrink: 0,
            minWidth: "46px",
            height: "46px",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
            color: showShareMenu ? "var(--ktheme-pri)" : undefined,
          }}
        >
          <Icon name="share-2" size={16} />
          <span>SHARE</span>
        </ActionButton>
        <ActionButton
          onClick={() => actions.saveLandmark(selectedRegion)}
          label="Bookmark location"
          style={{
            flexShrink: 0,
            minWidth: "46px",
            width: "46px",
            height: "46px",
            padding: 0,
            color: "var(--ktheme-pri)",
          }}
        >
          <Icon name="star" size={18} />
        </ActionButton>
      </div>
    </ScreenContainer>
  );
}
