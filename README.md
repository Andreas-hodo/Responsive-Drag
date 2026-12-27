[README.md](https://github.com/user-attachments/files/36898782/README.md)
# ResponsiveEvent: Responsive Drag & Drop API

A small vanilla JavaScript drag & drop API built on Pointer Events, so it works with mouse, touch and pen.

While you drag, a **clone** of the element follows the pointer. The original stays in place at 50% opacity until the drag ends. The API never moves your elements for you: it tells you where the drag started, where it is, and where it ended, and you decide what to do.

## Contents

- [Requirements and loading](#requirements-and-loading)
- [Quick start](#quick-start)
- [API reference](#api-reference)
- [Events](#events)
- [Containers and dropping](#containers-and-dropping)
- [Transforms (scale, rotate)](#transforms-scale-rotate)
- [Automatic cancellation](#automatic-cancellation)
- [The drag clone](#the-drag-clone)
- [Complete example](#complete-example)
- [Troubleshooting](#troubleshooting)
- [Known limitations](#known-limitations)
- [Preview](#Preview)
- [Licence](#Licence)

## Requirements and loading

- Load the script before any code that uses it. It creates a global singleton, `ResEvent`, and registers its listeners on `document` and `window` when it loads.
- Uses Pointer Events, private class methods, `MutationObserver`, `DOMMatrix`, optional chaining (`?.`) and nullish coalescing (`??`). In practice this means Chrome 84+, Firefox 90+ and Safari 15+. Verify on MDN or caniuse before you promise support.
- The `inert` attribute on the clone is a progressive enhancement and is ignored by browsers that do not support it.
- Anything not documented here (for example `setOverElement` or `getData`) is internal and may change.

## Quick start

```html
<div class="container">
  <div class="popup" id="popup1">
    <button class="movebtn">⠿</button> Some content
  </div>
</div>
<div class="container"></div>
```

```js
const popup  = document.querySelector("#popup1")
const handle = popup.querySelector(".movebtn")

ResEvent.initEvent(popup, handle, { dropTags: ".container" })
ResEvent.enableEvent(popup, "start")   // required: without it no drag starts
ResEvent.enableEvent(popup, "drop")

handle.addEventListener("ResponsiveDrop", e => {
  e.detail.drop.appendChild(e.detail.drag)
})
```

## API reference

### `ResEvent.initEvent(element, button = element, options = {})`

Registers `element` as draggable. `button` is the handle that starts the drag. It must be `element` itself or a descendant of it, and `element` must have an element parent.

| Option | Default | Description |
|---|---|---|
| `label` | `"dragging"` | CSS class added to the handle while a drag is in progress. |
| `dropTags` | `".container"` | CSS selector that matches the drop areas (a single string, despite the plural name). |
| `transforms` | `["translate(0px,0px)","scale(1)","rotate(0deg)"]` | List of CSS transform functions. See [Transforms](#transforms-scale-rotate). |
| `enableButtons` | `[0,1,2,3,4]` | Mouse buttons that can start a drag. |

Side effects of `initEvent`:

- Sets `draggable = true` on the handle.
- Sets `user-select`, `-webkit-touch-callout`, `-webkit-user-drag` and `touch-action` to `none` on the element and on the handle. As a result, touch scrolling does not start from them.
- Writes `transforms` as the inline `transform` of the element, which overrides any existing transform on it.
- Enables the `move` and `cancel` events.

Elements do not need an `id`. Registrations are kept in a `WeakMap` keyed by the element, so an element that is removed and re-attached keeps working.

### `ResEvent.enableEvent(element, name)` / `ResEvent.disableEvent(element, name)`

Turns an event on or off for one element. Valid names:

`start`, `move`, `over`, `enter`, `leave`, `drop`, `end`, `cancel`

All events start **disabled**, except `move` and `cancel`. `disableEvent` has no effect on those two. Disabling any other event logs a warning to the console.

### `ResEvent.Dragging` / `ResEvent.getDragging()`

The original element that is currently being dragged, or `null`. Treat it as read-only.

### `ResEvent.getEvent(element)`

Returns the internal record created by `initEvent` (advanced use), or `null` if the element is not registered.

## Events

Events are dispatched on the **handle** (the `button` you passed to `initEvent`), not on the element. They do **not** bubble, so attach your listeners directly to the handle.

Every event has `detail.currParentNode` (the element's parent at the moment the drag started), except `ResponsiveDragStart`.

| Event | Fired when | `detail` |
|---|---|---|
| `ResponsiveDragStart` | The drag has started and the clone exists. | `tag` (the label), `element` (the clone), `button` (the clone's handle) |
| `ResponsiveDragMove` | On every pointer move. | `element` (the clone), `button` (the clone's handle) |
| `ResponsiveDragOver` | On every pointer move while over a container. | `element` (the dragged original), `parent` (the container) |
| `ResponsiveDragEnter` | The pointer enters a container. | `element` (the container), `target` (the dragged original) |
| `ResponsiveDragLeave` | The pointer leaves a container, including when it leaves the viewport. | `element` (the container), `target` (the dragged original) |
| `ResponsiveDragEnd` | On `pointerup`, and on forced cancellation. | `element`, `button` (the original element and handle), `EndoverElement` (the container under the pointer, or `null`) |
| `ResponsiveDragCancel` | The pointer is released outside every container or over the element's own container, or on forced cancellation. | `element`, `button` (the original element and handle), `CanceloverElement` (the container under the pointer, or `null`) |
| `ResponsiveDrop` | The pointer is released over a container that is **not** the element's current parent. | `drag` (the dragged original), `drop` (the container) |

**Order.** On every pointer move: `move`, `over`, `enter`, `leave`. On `pointerup`: `end`, then `cancel`, then `drop` (`cancel` and `drop` never both fire).

**`leave` is not fired when the drag ends.** After a drop, cancel or forced cancellation no `leave` is sent. Clean up highlights in your `end` handler. It fires for every drag that ends normally or is forcibly cancelled, and `EndoverElement` tells you which container to clean up.

Note that in `ResponsiveDragStart` and `ResponsiveDragMove`, `detail.element` and `detail.button` refer to the **clone**, while in all other events they refer to the **originals**.

## Containers and dropping

A *container* is the closest ancestor of the element under the pointer that matches `dropTags`. The element's *own* container is its **direct parent**, so that parent should itself be the container.

The API does **not** move the element. Do it yourself in the `ResponsiveDrop` handler, for example with `appendChild`.

## Transforms (scale, rotate)

```js
ResEvent.initEvent(popup, handle, {
  transforms: ["translate(0px,0px)", "scale(1.2)", "rotate(10deg)"]
})
```

- Every `translate…` entry is ignored for the clone, because its position is set by the pointer. The entries are still written to the original, so a non-zero initial `translate` shifts the original.
- The remaining entries (scale, rotate) are applied to the clone in the order you wrote them, around the clone's center, and to the original as its static transform.
- The pointer stays at the **center of the handle** of the clone, both when the drag starts and while it moves, including when scale and rotate are used.
- Use `px` and `deg` (or `rad`/`turn`) units. Relative units such as `%` are not supported by `DOMMatrix`.

## Automatic cancellation

A drag is cancelled, with `ResponsiveDragEnd` followed by `ResponsiveDragCancel`, when:

- the original element is **removed** from the DOM, or **moved to another parent**, or one of its ancestors is removed, or
- the browser window loses focus (`blur`).

Because moving the original cancels the drag, move elements yourself only in the `ResponsiveDrop` handler, where the drag has already finished.

Two cases clean up **silently**, without any event:

- the browser's `pointercancel`, and
- pressing any registered handle while a drag is already in progress. The current drag is cancelled and the new press does not start a new drag.

Only one drag can be active at a time, and only events from the pointer that started it are handled.

## The drag clone

- It is a deep copy of the element with `position: fixed`, `pointer-events: none`, `z-index: 9999` and `margin: 0`. It has the same layout size as the original and its `transform-origin` is its center.
- It is inserted into the same parent as the original, and is removed when the drag ends.
- It gets `inert`, `aria-hidden="true"` and the class `responsive-clone`, which you can use for your own styles.
- If the element has an `id`, the clone's `id` is `<id>-clone`. The `id` attributes of all its descendants are removed, so styles written with `#id` selectors do **not** apply to the clone. Use classes.
- Event listeners and internal state (canvas content, a playing video, iframes, text typed into inputs) are **not** copied.
- If any ancestor of the element has `transform`, `filter` or `contain`, `position: fixed` is no longer relative to the viewport and the clone will be offset.

## Complete example

```js
document.querySelectorAll(".popup").forEach(popup => {
  const handle = popup.querySelector(".movebtn")

  ResEvent.initEvent(popup, handle, {
    label: "dragging",
    dropTags: ".container",
    transforms: ["translate(0px,0px)", "scale(1)", "rotate(0deg)"],
    enableButtons: [0]
  })

  for (const name of ["start", "over", "enter", "leave", "drop", "end"]) {
    ResEvent.enableEvent(popup, name)
  }

  handle.addEventListener("ResponsiveDragStart", e => {
    e.detail.button.style.backgroundColor = "red"        // the clone's handle
  })

  handle.addEventListener("ResponsiveDragEnter", e => e.detail.element.classList.add("highlight"))
  handle.addEventListener("ResponsiveDragLeave", e => e.detail.element.classList.remove("highlight"))

  handle.addEventListener("ResponsiveDrop", e => {
    e.detail.drop.appendChild(e.detail.drag)
  })

  // Fires for every drag that ends, so it is the place to clean up highlights
  handle.addEventListener("ResponsiveDragEnd", e => {
    e.detail.EndoverElement?.classList.remove("highlight")
  })

  handle.addEventListener("ResponsiveDragCancel", e => {
    console.log("Drag cancelled, original parent:", e.detail.currParentNode)
  })
})
```

## Troubleshooting

- **Nothing happens when I press the handle.** `start` is disabled by default: call `ResEvent.enableEvent(element, "start")`.
- **My listener never fires.** Events are dispatched on the handle and do not bubble. Attach the listener to the handle, and enable the event with `enableEvent` (everything except `move` and `cancel` is off by default).
- **The clone is offset from the pointer.** An ancestor has `transform`, `filter` or `contain` (see [The drag clone](#the-drag-clone)).
- **The clone has no styles.** The styles depend on `#id` selectors. Use classes, or target `.responsive-clone`.
- **`drop` never fires when I release over my own container.** That is by design: releasing over the element's current parent produces `cancel`, not `drop`.
- **The drag stops when I move the element in a handler.** Moving the original during a drag cancels the drag. Move it in `ResponsiveDrop`.

## Known limitations

- There is no keyboard support and no auto-scroll near the viewport edges.
- There is no `destroy()` method yet: the `pointerdown` listener stays attached to the handle.
- The label class is added to the handle on every press, even if the drag does not start (for example when `start` is disabled or the mouse button is not allowed in `enableButtons`). It is only removed when a drag ends.
- When a drag ends, the original's inline `opacity` is set to `1` instead of being restored to its previous value.
- If the element has a CSS `transition`, the clone inherits it through its classes and can appear to lag behind the pointer.
- `draggable = true` is set on the handle. In some browsers (Firefox is not verified) the native drag-and-drop of the browser might start and interrupt the drag.
- The `element` and `button` fields of `detail` mean different things depending on the event (see [Events](#events)).

## Preview

- Follow this link to preview this API: [Responsive Drag & Drop API](https://andreas-hodo.github.io/Responsive-Drag/Testfordragging/testfordraagging.html)

## Licence

- This API is Free to use with no limitations 
