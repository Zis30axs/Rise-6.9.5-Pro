import { ref, type Ref } from 'vue';

/** Resize only from the grip/title. The scrolling body and map keep native gestures. */
export function usePlaceSheet(panel: Ref<HTMLElement | undefined>) {
  const sheetExpanded = ref(false);
  const sheetHeight = ref<number>();
  let drag: { id: number; y: number; height: number; limit: number; moved: boolean } | undefined;
  let suppressClick = false;

  function resetSheetSize() {
    drag = undefined;
    sheetHeight.value = undefined;
  }

  function toggleSheet(event: MouseEvent) {
    // Pointer capture can dispatch a click after a drag. Keyboard clicks have detail 0.
    if (event.detail && suppressClick) {
      suppressClick = false;
      return;
    }
    resetSheetSize();
    sheetExpanded.value = !sheetExpanded.value;
  }

  function startSheetDrag(event: PointerEvent) {
    const side = panel.value;
    const handle = event.currentTarget as HTMLElement;
    if (drag || event.button !== 0 || !event.isPrimary || !side?.parentElement) return;
    if (!handle.classList.contains('fm-sheet-grip') && (event.target as Element).closest('button')) return;
    if (side.ownerDocument.defaultView?.matchMedia?.('(min-width: 761px)').matches) return;
    suppressClick = false;
    const stage = side.previousElementSibling;
    const room = side.parentElement.clientHeight;
    const stageMin = stage ? parseFloat(getComputedStyle(stage).minHeight) || 0 : 0;
    drag = { id: event.pointerId, y: event.clientY, height: side.getBoundingClientRect().height,
      limit: Math.max(0, room - stageMin), moved: false };
    handle.setPointerCapture(event.pointerId);
  }

  function moveSheetDrag(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return;
    const dy = drag.y - event.clientY;
    if (!drag.moved && Math.abs(dy) < 5) return;
    drag.moved = true;
    suppressClick = true;
    sheetHeight.value = Math.min(drag.limit, Math.max(78, drag.height + dy));
    // A short pull from the bottom still leaves the title in the compact state.
    sheetExpanded.value = sheetHeight.value >= Math.min(drag.limit * .85, 360);
  }

  function endSheetDrag(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return;
    drag = undefined;
    // Keep the last height through pointerup, pointercancel and lostpointercapture.
    // The browser releases capture automatically. No snapping and no scroll reset.
  }

  return { sheetExpanded, sheetHeight, resetSheetSize, toggleSheet,
    sheetDrag: { pointerdown: startSheetDrag, pointermove: moveSheetDrag, pointerup: endSheetDrag,
      pointercancel: endSheetDrag, lostpointercapture: endSheetDrag } };
}
