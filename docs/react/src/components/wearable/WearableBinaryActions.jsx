import wearableErgonomics from "../../../../wearable-ergonomics.v1.json";
import WearableActionChip from "./WearableActionChip.jsx";
import { resolveWearableLucideIcon } from "./WearableGroupedList.jsx";

/**
 * Resolves whether binary actions (e.g. Offer Accept/Decline) should stack
 * vertically on narrow round watch viewports (192dp) or sit side-by-side on
 * wider viewports (>= 210dp).
 */
export function resolveBinaryActionLayout(
  viewportDp = wearableErgonomics.roundSafeInsets.referenceViewportDp
) {
  const cfg = wearableErgonomics.binaryActions;
  return viewportDp < cfg.stackBelowViewportDp
    ? cfg.narrowViewportLayout
    : cfg.wideViewportLayout;
}

/**
 * Responsive Accept / Decline action pair that stacks vertically on 192dp
 * round watch screens and switches to compact horizontal layout on >= 210dp
 * viewports, always keeping >= 48dp touch targets and leading monochrome icons.
 */
export default function WearableBinaryActions({
  viewportDp = wearableErgonomics.roundSafeInsets.referenceViewportDp,
  acceptLabel = "Accept",
  declineLabel = "Decline",
  acceptIcon = resolveWearableLucideIcon(
    wearableErgonomics.binaryActions.acceptIconKey,
    "check"
  ),
  declineIcon = resolveWearableLucideIcon(
    wearableErgonomics.binaryActions.declineIconKey,
    "x"
  ),
  onAccept,
  onDecline,
  disabled = false,
  testId = "wearable-binary-actions",
}) {
  const layout = resolveBinaryActionLayout(viewportDp);
  const isStacked = layout === "vertical_stacked";
  const gapDp = wearableErgonomics.binaryActions.actionGapDp;
  const minHeightDp = wearableErgonomics.binaryActions.minButtonHeightDp;

  return (
    <div
      role="group"
      aria-label={`${acceptLabel} or ${declineLabel}`}
      data-testid={testId}
      data-layout={layout}
      data-viewport-dp={String(viewportDp)}
      style={{
        display: "flex",
        flexDirection: isStacked ? "column" : "row",
        gap: `${gapDp}px`,
        width: "100%",
        boxSizing: "border-box",
      }}
    >
      <WearableActionChip
        icon={acceptIcon}
        label={acceptLabel}
        tone="success"
        disabled={disabled}
        onClick={onAccept}
        testId={`${testId}-accept`}
        style={{
          minHeight: `${minHeightDp}px`,
          flex: isStacked ? "none" : "1 1 0",
          minWidth: 0,
        }}
      />
      <WearableActionChip
        icon={declineIcon}
        label={declineLabel}
        tone="danger"
        disabled={disabled}
        onClick={onDecline}
        testId={`${testId}-decline`}
        style={{
          minHeight: `${minHeightDp}px`,
          flex: isStacked ? "none" : "1 1 0",
          minWidth: 0,
        }}
      />
    </div>
  );
}
