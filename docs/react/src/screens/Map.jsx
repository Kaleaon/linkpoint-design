import { useState, useRef, useMemo } from "react";
import { useApp } from "../context/AppContext.jsx";
import { subView } from "../theme/constants.js";
import { REGIONS, REGION_META } from "../data/content.js";
import Icon from "../components/Icon.jsx";
import KInteractive from "../components/KInteractive.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";

export default function Map() {
  const { state, actions } = useApp();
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
  const [selectedRegion, setSelectedRegion] = useState("Da Boom");
  const [targetCoords, setTargetCoords] = useState(null);

  const mini = subView(state, "Map") === "MINI";

  // Coordinate regex parser for forms like <112, 44, 51>, 112,44,51 or 112/44/51
  const parsedCoords = useMemo(() => {
    if (!query) return null;
    const match = query.match(
      /(?:<)?\s*(\d+)\s*[\s,\/]\s*(\d+)(?:\s*[\s,\/]\s*(\d+))?\s*(?:>)?/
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
  };

  const handleSearchSubmit = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (suggestions.length > 0) {
        handleSelectSuggestion(suggestions[0]);
      } else if (parsedCoords) {
        setTargetCoords(parsedCoords);
        setSelectedRegion("Coordinates: " + parsedCoords);
        setPan({ x: -40, y: 40 });
        setShowSuggestions(false);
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
    actions.notify("Centered on current location");
  };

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
    border: "1px solid var(--ktheme-outv)",
    borderRadius: "var(--ktheme-rs)",
    background: "var(--ktheme-surf)",
  };
  const mapFootStyle = {
    flex: "0 0 auto",
    flexShrink: 0,
    display: "flex",
    gap: "8px",
    padding: "12px 16px calc(12px + env(safe-area-inset-bottom, 0px))",
  };

  return (
    <>
      <div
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
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              onKeyDown={handleSearchSubmit}
              placeholder="Search region or <x, y, z>..."
              aria-label="Search map region or coordinates"
              style={{
                width: "100%",
                height: "44px",
                paddingLeft: "30px",
                paddingRight: query ? "28px" : "10px",
                borderRadius: "var(--ktheme-rs)",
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
              <div
                onClick={() => {
                  setQuery("");
                  setShowSuggestions(false);
                }}
                style={{
                  position: "absolute",
                  right: "8px",
                  cursor: "pointer",
                  color: "var(--ktheme-ink2)",
                  display: "flex",
                  alignItems: "center",
                  padding: "2px",
                }}
                role="button"
                aria-label="Clear search"
                tabIndex={0}
              >
                <Icon name="x" size={14} />
              </div>
            ) : null}
          </div>

          {/* Auto-complete suggestions dropdown */}
          {showSuggestions && suggestions.length > 0 ? (
            <div
              style={{
                position: "absolute",
                top: "40px",
                left: 0,
                right: 0,
                maxHeight: "180px",
                overflowY: "auto",
                background: "var(--ktheme-surf2)",
                border: "1px solid var(--ktheme-outv)",
                borderRadius: "var(--ktheme-rs)",
                boxShadow: "0 4px 12px rgba(0,0,0,0.35)",
                zIndex: 20,
              }}
            >
              {suggestions.map((sug, idx) => (
                <div
                  key={idx}
                  onClick={() => handleSelectSuggestion(sug)}
                  style={{
                    padding: "8px 10px",
                    borderBottom:
                      idx < suggestions.length - 1
                        ? "1px solid var(--ktheme-outv)"
                        : "none",
                    cursor: "pointer",
                    display: "flex",
                    flexDirection: "column",
                    gap: "2px",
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
              ))}
            </div>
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
                    padding: "8px",
                    background: isSelected
                      ? "rgba(212,175,55,0.15)"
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
              borderRadius: "7px",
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
          <div
            className="map-control-overlay"
            style={{
              position: "absolute",
              left: "10px",
              top: "54px",
              zIndex: 10,
              display: "flex",
              flexDirection: "column",
              gap: "3px",
              background: "var(--ktheme-surf)",
              border: "1px solid var(--ktheme-outv)",
              borderRadius: "var(--ktheme-rs)",
              padding: "8px 10px",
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
                  gap: "12px",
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
          </div>
        ) : null}

        {/* Floating Zoom and Pan Controls (Plus, Minus, Reset) */}
        <div
          className="map-control-overlay"
          style={{
            position: "absolute",
            right: "10px",
            top: "10px",
            zIndex: 10,
            display: "flex",
            flexDirection: "column",
            gap: "6px",
          }}
        >
          <KInteractive
            onClick={handleZoomIn}
            label="Zoom in map"
            style={{
              width: "44px",
              height: "44px",
              border: "1px solid var(--ktheme-outv)",
              borderRadius: "var(--ktheme-rs)",
              background: "var(--ktheme-surf)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--ktheme-ink)",
              cursor: "pointer",
            }}
          >
            <Icon name="plus" size={16} />
          </KInteractive>
          <KInteractive
            onClick={handleZoomOut}
            label="Zoom out map"
            style={{
              width: "44px",
              height: "44px",
              border: "1px solid var(--ktheme-outv)",
              borderRadius: "var(--ktheme-rs)",
              background: "var(--ktheme-surf)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--ktheme-ink)",
              cursor: "pointer",
            }}
          >
            <Icon name="minus" size={16} />
          </KInteractive>
          <KInteractive
            onClick={handleReset}
            label="Recenter map viewport"
            style={{
              width: "44px",
              height: "44px",
              border: "1px solid var(--ktheme-outv)",
              borderRadius: "var(--ktheme-rs)",
              background: "var(--ktheme-surf)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--ktheme-pri)",
              cursor: "pointer",
            }}
          >
            <Icon name="locate-fixed" size={16} />
          </KInteractive>
        </div>

        {/* Map Attribution and Zoom Status Note — under the search field
            in the full map (top:64), clear of the bottom-row region
            labels it used to cover (D171); in MINI mode the readout
            occupies the top, so it stays at the bottom where there are
            no labels to cover (regions=[] there). */}
        <div
          className="map-control-overlay"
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
            background: "var(--ktheme-surf)",
            border: "1px solid var(--ktheme-outv)",
            padding: "4px 6px",
            maxWidth: "74%",
          }}
        >
          {mini
            ? "minimap · north up · draw " + (state.prefs?.draw || "128m")
            : tileOk
              ? `live SL map tile · zoom ${zoom.toFixed(2)}x`
              : "tile CDN unreachable — themed vector grid fallback"}
        </div>
      </div>

      {/* Map Action Footer */}
      <div style={mapFootStyle}>
        <KInteractive
          onClick={() => actions.teleportToRegion(selectedRegion)}
          label="Teleport to region"
          style={{
            flex: 1,
            flexShrink: 0,
            minHeight: "44px",
            height: "46px",
            borderRadius: "var(--ktheme-rs)",
            background: "var(--ktheme-pri)",
            color: "var(--ktheme-onpri)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-small, 12px)",
              lineHeight: "1",
              family: "var(--ktheme-font, system-ui, sans-serif)",
            }),
            letterSpacing: ".2em",
            cursor: "pointer",
          }}
        >
          <Icon name="zap" size={16} />
          TELEPORT
        </KInteractive>
        <KInteractive
          onClick={() => actions.saveLandmark(selectedRegion)}
          label="Bookmark location"
          style={{
            flexShrink: 0,
            minWidth: "46px",
            minHeight: "44px",
            width: "46px",
            height: "46px",
            border: "1px solid var(--ktheme-outv)",
            borderRadius: "var(--ktheme-rs)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--ktheme-pri)",
            cursor: "pointer",
          }}
        >
          <Icon name="star" size={18} />
        </KInteractive>
      </div>
    </>
  );
}
