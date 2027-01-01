import { useEffect, useRef, useState } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { FRIEND_ROWS, PROFILE_BLOCKS } from "../data/content.js";
import { subView } from "../theme/constants.js";
import Icon from "../components/Icon.jsx";
import Heading from "../components/Heading.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";

// Ported from the `isProfile` <sc-if> block.
export default function Profile() {
  const { state } = useAppStateContext();
  const { startIm, notify } = useAppActions();
  const { LK = {}, pad = "var(--ktheme-pad, 12px)" } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mutedByResident, setMutedByResident] = useState({});
  const [friendRequestedByResident, setFriendRequestedByResident] = useState(
    {}
  );
  const menuContainerRef = useRef(null);
  const triggerRef = useRef(null);
  const itemRefs = useRef([]);

  const residentName = state.chip || "Nyx Vaher";
  const residentHandle = residentName.toLowerCase().replace(/\s+/g, ".");
  const friendEntry = FRIEND_ROWS.find(([name]) => name === residentName);
  const isResidentOffline = Boolean(friendEntry && !friendEntry[2]);
  const isOfflineMode = state.loginMode === "offline";
  const isOffline = isResidentOffline || isOfflineMode;
  const isMuted = Boolean(mutedByResident[residentName]);
  const isFriendRequested = Boolean(friendRequestedByResident[residentName]);

  const offlineMeta = isResidentOffline
    ? friendEntry[1].replace(/^OFFLINE\s*·\s*/i, "").trim()
    : "";
  const statusLine = isOfflineMode
    ? `${residentHandle} · offline · Local Grid`
    : isResidentOffline
      ? offlineMeta
        ? `${residentHandle} · offline · ${offlineMeta}`
        : `${residentHandle} · offline`
      : `${residentHandle} · online · Da Boom`;

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (e) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target)
      ) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (menuOpen) {
      itemRefs.current[0]?.focus();
    }
  }, [menuOpen]);

  const handleIm = () => {
    if (isOfflineMode) {
      notify("Cannot send IM while offline");
      return;
    }
    startIm(residentName);
    if (isResidentOffline) {
      notify(`${residentName} is offline — IM will be queued`);
    }
  };

  const handleOfferTp = () => {
    if (isOfflineMode) {
      notify("Cannot offer teleport while offline");
      return;
    }
    if (isResidentOffline) {
      notify(`${residentName} is offline — cannot send teleport offer`);
      return;
    }
    notify(`${residentName} — TELEPORT OFFER SENT`);
  };

  const handleAddFriend = () => {
    const nextRequested = !isFriendRequested;
    setFriendRequestedByResident((prev) => ({
      ...prev,
      [residentName]: nextRequested,
    }));
    setMenuOpen(false);
    notify(
      nextRequested
        ? `Friend request sent to ${residentName}`
        : `Cancelled friend request for ${residentName}`
    );
  };

  const handleMute = () => {
    const nextMuted = !isMuted;
    setMutedByResident((prev) => ({
      ...prev,
      [residentName]: nextMuted,
    }));
    setMenuOpen(false);
    notify(
      nextMuted
        ? `Muted resident: ${residentName}`
        : `Unmuted resident: ${residentName}`
    );
  };

  const handleShareProfile = () => {
    setMenuOpen(false);
    const profileUri = `secondlife:///app/agent/${residentHandle}/about`;
    if (navigator?.clipboard?.writeText) {
      Promise.resolve(navigator.clipboard.writeText(profileUri)).catch(
        () => {}
      );
    }
    notify(`Shared profile: ${residentName}`);
  };

  const handleCopyName = () => {
    setMenuOpen(false);
    if (navigator?.clipboard?.writeText) {
      Promise.resolve(navigator.clipboard.writeText(residentName)).catch(
        () => {}
      );
    }
    notify(`Copied name: ${residentName}`);
  };

  const handleReport = () => {
    setMenuOpen(false);
    notify(`Reported resident: ${residentName}`);
  };

  const menuItems = [
    {
      id: "add-friend",
      label: isFriendRequested ? "Friend Request Sent" : "Add Friend",
      icon: isFriendRequested ? "user-check" : "user-plus",
      onSelect: handleAddFriend,
      danger: false,
    },
    {
      id: "mute",
      label: isMuted ? "Unmute Resident" : "Mute Resident",
      icon: isMuted ? "volume-2" : "volume-x",
      onSelect: handleMute,
      danger: false,
    },
    {
      id: "share",
      label: "Share Profile",
      icon: "share-2",
      onSelect: handleShareProfile,
      danger: false,
    },
    {
      id: "copy",
      label: "Copy Name",
      icon: "copy",
      onSelect: handleCopyName,
      danger: false,
    },
    {
      id: "report",
      label: "Report Resident",
      icon: "flag",
      onSelect: handleReport,
      danger: true,
    },
  ];

  const handleMenuKeyDown = (e, idx) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      itemRefs.current[(idx + 1) % menuItems.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      itemRefs.current[
        (idx - 1 + menuItems.length) % menuItems.length
      ]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      itemRefs.current[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      itemRefs.current[menuItems.length - 1]?.focus();
    }
  };

  return (
    <ScreenContainer padding={0}>
      <div
        style={{
          position: "relative",
          height: "158px",
          background:
            "repeating-linear-gradient(135deg, var(--ktheme-surf2) 0 10px, var(--ktheme-surf) 10px 20px)",
          display: "flex",
          alignItems: "flex-end",
          padding: pad,
        }}
      >
        <span
          style={{
            ...createTypographyStyle({
              weight: "400",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: "var(--ktheme-font, system-ui, sans-serif)",
            }),
            color: "var(--ktheme-ink2)",
          }}
        >
          profile banner — drop 2nd Life picture
        </span>
      </div>
      <div
        style={{
          padding: `0 calc(${pad} * 1.35)`,
          marginTop: "-36px",
          display: "flex",
          alignItems: "flex-end",
          gap: LK?.gap || "var(--ktheme-gap, 8px)",
        }}
      >
        <div
          style={{
            width: "76px",
            height: "76px",
            border: "1px solid var(--ktheme-outv)",
            background:
              "repeating-linear-gradient(45deg, var(--ktheme-surf2) 0 6px, var(--ktheme-surf) 6px 12px)",
          }}
        />
        <div style={{ paddingBottom: "6px" }}>
          <Heading
            level={1}
            style={{
              ...createTypographyStyle({
                weight: "600",
                size: "var(--ktheme-font-size-large, 18px)",
                lineHeight: "1.2",
                family: "var(--ktheme-font, system-ui, sans-serif)",
              }),
            }}
          >
            {residentName}
          </Heading>
          <div
            style={{
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1.3",
                family: "var(--ktheme-font, system-ui, sans-serif)",
              }),
              color: "var(--ktheme-ink2)",
              marginTop: "4px",
            }}
          >
            {statusLine}
          </div>
        </div>
      </div>
      <div
        style={{
          display: "flex",
          gap: LK?.gap || "var(--ktheme-gap, 8px)",
          padding: `${pad} calc(${pad} * 1.35)`,
        }}
      >
        <ActionButton primary flex={1} aria-label="Send IM" onClick={handleIm}>
          <Icon name="message-square" size={16} />
          IM
        </ActionButton>
        <ActionButton
          flex={1}
          aria-label="Offer Teleport"
          aria-disabled={isOffline || undefined}
          onClick={handleOfferTp}
          style={isOffline ? { opacity: 0.6 } : undefined}
        >
          <Icon name="zap" size={16} />
          OFFER TP
        </ActionButton>
        <div ref={menuContainerRef} style={{ position: "relative" }}>
          <ActionButton
            ref={triggerRef}
            as="button"
            type="button"
            aria-label="More options"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            style={{
              width: "44px",
              height: "44px",
              border:
                "1px solid " +
                (menuOpen ? "var(--ktheme-pri)" : "var(--ktheme-outv)"),
              borderRadius: "var(--ktheme-rs)",
              background: menuOpen ? "var(--ktheme-surf2)" : "transparent",
              color: "var(--ktheme-ink)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              padding: 0,
            }}
          >
            <Icon name="more-horizontal" size={18} />
          </ActionButton>
          {menuOpen && (
            <div
              role="menu"
              aria-label={`More options for ${residentName}`}
              style={{
                position: "absolute",
                top: "calc(100% + 6px)",
                right: 0,
                minWidth: "184px",
                background: "var(--ktheme-surf)",
                border: "1px solid var(--ktheme-outv)",
                borderRadius: "var(--ktheme-rs)",
                boxShadow: "0 8px 24px rgba(0, 0, 0, 0.35)",
                zIndex: 20,
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
              }}
            >
              {menuItems.map((item, idx) => (
                <ActionButton
                  key={item.id}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  type="button"
                  role="menuitem"
                  variant={item.danger ? "danger" : "default"}
                  onClick={item.onSelect}
                  onKeyDown={(e) => handleMenuKeyDown(e, idx)}
                  style={{
                    minHeight: "44px",
                    padding: `0 ${pad}`,
                    border: "none",
                    borderBottom:
                      idx < menuItems.length - 1
                        ? "1px solid var(--ktheme-outv)"
                        : "none",
                    borderRadius: "0px",
                    background: "transparent",
                    color: item.danger
                      ? "var(--ktheme-err)"
                      : "var(--ktheme-ink)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "flex-start",
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    ...createTypographyStyle({
                      weight: "500",
                      size: "var(--ktheme-font-size-small, 12px)",
                      lineHeight: "1",
                      family: "var(--ktheme-font, system-ui, sans-serif)",
                    }),
                    textAlign: "left",
                    textTransform: "none",
                    letterSpacing: "normal",
                    cursor: "pointer",
                    width: "100%",
                  }}
                >
                  <Icon name={item.icon} size={15} />
                  <span>{item.label}</span>
                </ActionButton>
              ))}
            </div>
          )}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: LK.gap ?? "12px",
          padding: `0 calc(${pad} * 1.35) calc(${pad} * 1.35)`,
        }}
      >
        {(
          PROFILE_BLOCKS[subView(state, "Profile")] ||
          PROFILE_BLOCKS["2ND LIFE"]
        ).map((pb) => (
          <SurfacePanel key={pb.label}>
            <Heading
              level={2}
              style={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: "var(--ktheme-font, system-ui, sans-serif)",
                }),
                letterSpacing: ".26em",
                color: "var(--ktheme-pri)",
                marginBottom: "8px",
              }}
            >
              {pb.label}
            </Heading>
            <div
              style={{
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1.65",
                  family: "var(--ktheme-font, system-ui, sans-serif)",
                }),
                color: "var(--ktheme-ink2)",
              }}
            >
              {pb.body}
            </div>
          </SurfacePanel>
        ))}
      </div>
    </ScreenContainer>
  );
}
