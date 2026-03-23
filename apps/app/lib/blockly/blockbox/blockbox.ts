/**
 * @license
 * Copyright 2024 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview A blockbox that lives on top of the workspace.
 * @author Based on backpack by kozbial@google.com (Monica Kozbial)
 */

/* eslint-disable @typescript-eslint/naming-convention */

import * as Blockly from "blockly/core";

import { registerBlockboxContextMenus } from "./helpers";
import { BlockboxOptions, parseOptions } from "./options";
import { BlockboxChange, BlockboxOpen } from "./ui_events";
import { Blockboxable, isBlockboxable } from "./blockboxable";

/**
 * Class for blockbox that can be used save blocks from the workspace for
 * future use.
 */
export class Blockbox
  extends Blockly.DragTarget
  implements Blockly.IAutoHideable, Blockly.IPositionable
{
  /** The unique id for this component. */
  id = "blockbox";

  /**
   * The blockbox options, such as which context menus to show, whether to
   * allow opening the blockbox when empty and whether to use a different
   * image when the blockbox contains blocks.
   */
  private options: BlockboxOptions;

  /** The blockbox flyout. Initialized during init. */
  protected flyout_: Blockly.IFlyout | null = null;

  /** A list of JSON (stored as strings) representing blocks in the blockbox. */
  protected contents_: string[] = [];

  /** Array holding info needed to unbind events. Used for disposing. */
  private boundEvents: Blockly.browserEvents.Data[] = [];

  /** Left coordinate of the blockbox in pixels. */
  protected left_ = 0;

  /** Top coordinate of the blockbox in pixels. */
  protected top_ = 0;

  /** Width of the blockbox in pixels. Used for clip path. */
  protected readonly WIDTH_ = 50;

  /** Height of the blockbox in pixels. Used for clip path. */
  protected readonly HEIGHT_ = 50;

  /** Distance between blockbox and bottom/top edge of workspace in pixels. */
  protected readonly MARGIN_VERTICAL_ = 20;

  /** Distance between blockbox and right/left edge of workspace in pixels. */
  protected readonly MARGIN_HORIZONTAL_ = 20;

  /** Extent of hotspot on all sides beyond the size of the image in pixels. */
  protected readonly HOTSPOT_MARGIN_ = 10;

  /** The SVG group containing the blockbox. */
  protected svgGroup_: SVGElement | null = null;

  /** The SVG image of the blockbox. */
  protected svgImg_: SVGImageElement | null = null;

  /** Top offset for blockbox svg in pixels. */
  private spriteTop = 10;

  /** Left offset for blockbox svg in pixels. */
  private spriteLeft = 10;

  /** Width/Height of svg in pixels. */
  private readonly spriteSize = 80;

  /** Whether or not the plugin has been initialized. */
  protected initialized_ = false;

  /**
   * Constructor for a blockbox.
   *
   * @param workspace_ The target workspace that
   *     the blockbox will be added to.
   * @param blockboxOptions The blockbox options to use.
   */
  constructor(
    protected workspace_: Blockly.WorkspaceSvg,
    blockboxOptions?: BlockboxOptions
  ) {
    super();
    this.options = parseOptions(blockboxOptions);
    this.registerSerializer();
  }

  /**
   * Registers serializer if options.skipSerializerRegistration is false
   * and it hasn't been registered already.
   */
  private registerSerializer() {
    if (this.options.skipSerializerRegistration) {
      return;
    }

    if (
      Blockly.registry.hasItem(Blockly.registry.Type.SERIALIZER, "blockbox")
    ) {
      return;
    }

    Blockly.serialization.registry.register(
      "blockbox",
      new BlockboxSerializer()
    );
  }

  /**
   * Initializes the blockbox.
   */
  init() {
    this.workspace_.getComponentManager().addComponent({
      component: this,
      weight: 2,
      capabilities: [
        Blockly.ComponentManager.Capability.AUTOHIDEABLE,
        Blockly.ComponentManager.Capability.DRAG_TARGET,
        Blockly.ComponentManager.Capability.POSITIONABLE,
      ],
    });
    this.initFlyout();
    this.createDom();
    this.attachListeners();
    if (this.options.contextMenu) {
      registerBlockboxContextMenus(this.options.contextMenu, this.workspace_);
    }
    this.initialized_ = true;
    this.workspace_.resize();
  }

  /**
   * Disposes of workspace search.
   * Unlink from all DOM elements and remove all event listeners
   * to prevent memory leaks.
   */
  dispose() {
    if (this.svgGroup_) {
      Blockly.utils.dom.removeNode(this.svgGroup_);
    }
    for (const event of this.boundEvents) {
      Blockly.browserEvents.unbind(event);
    }
    this.boundEvents.length = 0;
  }

  /**
   * Creates and initializes the flyout and inserts it into the dom.
   */
  protected initFlyout() {
    // Create flyout options.
    const flyoutWorkspaceOptions = new Blockly.Options({
      scrollbars: true,
      parentWorkspace: this.workspace_,
      rtl: this.workspace_.RTL,
      oneBasedIndex: this.workspace_.options.oneBasedIndex,
      renderer: this.workspace_.options.renderer,
      rendererOverrides: this.workspace_.options.rendererOverrides || undefined,
      move: {
        scrollbars: true,
      },
    });
    // Create vertical or horizontal flyout.
    if (this.workspace_.horizontalLayout) {
      flyoutWorkspaceOptions.toolboxPosition =
        this.workspace_.toolboxPosition === Blockly.utils.toolbox.Position.TOP
          ? Blockly.utils.toolbox.Position.BOTTOM
          : Blockly.utils.toolbox.Position.TOP;
      const HorizontalFlyout = Blockly.registry.getClassFromOptions(
        Blockly.registry.Type.FLYOUTS_HORIZONTAL_TOOLBOX,
        this.workspace_.options,
        true
      );
      if (HorizontalFlyout) {
        this.flyout_ = new HorizontalFlyout(flyoutWorkspaceOptions);
      } else {
        throw new Error("HorizontalFlyout does not exist");
      }
    } else {
      flyoutWorkspaceOptions.toolboxPosition =
        this.workspace_.toolboxPosition === Blockly.utils.toolbox.Position.RIGHT
          ? Blockly.utils.toolbox.Position.LEFT
          : Blockly.utils.toolbox.Position.RIGHT;
      const VerticalFlyout = Blockly.registry.getClassFromOptions(
        Blockly.registry.Type.FLYOUTS_VERTICAL_TOOLBOX,
        this.workspace_.options,
        true
      );
      if (VerticalFlyout) {
        this.flyout_ = new VerticalFlyout(flyoutWorkspaceOptions);
      } else {
        throw new Error("VerticalFlyout does not exist");
      }
    }
    // Add flyout to DOM.
    const parentNode = this.workspace_.getParentSvg().parentNode;
    parentNode?.appendChild(this.flyout_?.createDom(Blockly.utils.Svg.SVG));
    this.flyout_.init(this.workspace_);
    
    // Configure flyout to limit width to 300px
    if (this.flyout_) {
      const flyout = this.flyout_ as any;
      
      // Set max width properties
      flyout.maxWidth_ = 300;
      flyout.MAX_WIDTH = 300;
      flyout.autoClose = false; // Prevent auto-close on scroll
      
      // Override the getWidth method to always return max 300
      const originalGetWidth = flyout.getWidth?.bind(flyout);
      if (originalGetWidth) {
        flyout.getWidth = function() {
          const width = originalGetWidth();
          return Math.min(width, 300);
        };
      }
      
      // Override reflowInternal to enforce width
      const originalReflow = flyout.reflowInternal?.bind(flyout);
      if (originalReflow) {
        flyout.reflowInternal = function() {
          // Call original reflow
          originalReflow();
          
          // Force width to 300
          this.width_ = Math.min(this.width_ || 300, 300);
          
          // Update SVG elements
          if (this.svgBackground_) {
            this.svgBackground_.setAttribute('width', '300');
          }
          
          // Set up scrollable area for the workspace
          if (this.workspace_) {
            const workspace = this.workspace_;
            const svg = workspace.getParentSvg();
            
            if (svg) {
              // Set SVG dimensions to create scrollable viewport
              svg.setAttribute('width', '300');
              svg.style.width = '300px';
              svg.style.overflowX = 'auto';
              svg.style.overflowY = 'hidden';
              
              // Create a scrollable container if needed
              const parent = svg.parentElement;
              if (parent) {
                parent.style.width = '300px';
                parent.style.overflowX = 'auto';
                parent.style.overflowY = 'hidden';
              }
            }
            
            // Set workspace's cached width
            workspace.cachedParentSvgSize_ = { width: 300, height: workspace.cachedParentSvgSize_?.height || 600 };
          }
        };
      }
      
      // Override layout_ method if it exists (handles block positioning)
      const originalLayout = flyout.layout_?.bind(flyout);
      if (originalLayout) {
        flyout.layout_ = function(blocks: any, gaps: any) {
          // Call original layout
          originalLayout(blocks, gaps);
          
          // After layout, ensure width is constrained
          this.width_ = Math.min(this.width_ || 300, 300);
        };
      }
    }
  }

  /**
   * Creates DOM for UI element.
   */
  protected createDom() {
    this.svgGroup_ = Blockly.utils.dom.createSvgElement(
      Blockly.utils.Svg.G,
      {},
      null
    );
    const rnd = Blockly.utils.idGenerator.genUid();
    const clip = Blockly.utils.dom.createSvgElement(
      Blockly.utils.Svg.CLIPPATH,
      { id: "blocklyBlockboxClipPath" + rnd },
      this.svgGroup_
    );
    Blockly.utils.dom.createSvgElement(
      Blockly.utils.Svg.RECT,
      {
        width: this.WIDTH_,
        height: this.HEIGHT_,
      },
      clip
    );
    this.svgImg_ = Blockly.utils.dom.createSvgElement(
      Blockly.utils.Svg.IMAGE,
      {
        class: "blocklyBlockbox",
        "clip-path": "url(#blocklyBlockboxClipPath" + rnd + ")",
        width: this.spriteSize + "px",
        x: -this.spriteLeft,
        height: this.spriteSize + "px",
        y: -this.spriteTop,
      },
      this.svgGroup_
    );
    this.svgImg_.setAttributeNS(
      Blockly.utils.dom.XLINK_NS,
      "xlink:href",
      blockboxSvgDataUri
    );

    Blockly.utils.dom.insertAfter(
      this.svgGroup_,
      this.workspace_.getBubbleCanvas()
    );
  }

  /**
   * Attaches event listeners.
   */
  protected attachListeners() {
    if (!this.svgGroup_) return;
    this.addEvent(
      this.svgGroup_,
      "mousedown",
      this,
      this.blockMouseDownWhenOpenable
    );
    this.addEvent(this.svgGroup_, "mouseup", this, this.onClick);
    this.addEvent(this.svgGroup_, "mouseover", this, this.onMouseOver);
    this.addEvent(this.svgGroup_, "mouseout", this, this.onMouseOut);
  }

  /**
   * Helper method for adding an event.
   *
   * @param node Node upon which to listen.
   * @param name Event name to listen to (e.g. 'mousedown').
   * @param thisObject The value of 'this' in the function.
   * @param func Function to call when event is triggered.
   */
  private addEvent(
    node: Element,
    name: string,
    thisObject: object,
    func: (event: Event) => void
  ) {
    const event = Blockly.browserEvents.bind(node, name, thisObject, func);
    this.boundEvents.push(event);
  }

  /**
   * Returns the blockbox flyout.
   *
   * @returns The blockbox flyout.
   */
  getFlyout(): Blockly.IFlyout | null {
    return this.flyout_;
  }

  /**
   * Returns the bounding rectangle of the drag target area in pixel units
   * relative to viewport.
   *
   * @returns The component's bounding box. Null if drag
   *   target area should be ignored.
   */
  getClientRect(): Blockly.utils.Rect | null {
    if (!this.svgGroup_) {
      return null;
    }

    const clientRect = this.svgGroup_.getBoundingClientRect();
    const top = clientRect.top + this.spriteTop - this.HOTSPOT_MARGIN_;
    const bottom = top + this.HEIGHT_ + 2 * this.HOTSPOT_MARGIN_;
    const left = clientRect.left + this.spriteLeft - this.HOTSPOT_MARGIN_;
    const right = left + this.WIDTH_ + 2 * this.HOTSPOT_MARGIN_;
    return new Blockly.utils.Rect(top, bottom, left, right);
  }

  /**
   * Returns the bounding rectangle of the UI element in pixel units relative to
   * the Blockly injection div.
   *
   * @returns The component's bounding box.
   */
  getBoundingRectangle(): Blockly.utils.Rect {
    return new Blockly.utils.Rect(
      this.top_,
      this.top_ + this.HEIGHT_,
      this.left_,
      this.left_ + this.WIDTH_
    );
  }

  /**
   * Positions the blockbox.
   * It is positioned in the opposite corner to the corner the
   * categories/toolbox starts at.
   *
   * @param metrics The workspace metrics.
   * @param savedPositions List of rectangles that
   *     are already on the workspace.
   */
  position(
    metrics: Blockly.MetricsManager.UiMetrics,
    savedPositions: Blockly.utils.Rect[]
  ) {
    if (!this.initialized_) {
      return;
    }

    const scrollbars = this.workspace_.scrollbar;
    const hasVerticalScrollbars =
      scrollbars && scrollbars.isVisible() && scrollbars.canScrollVertically();
    const hasHorizontalScrollbars =
      scrollbars &&
      scrollbars.isVisible() &&
      scrollbars.canScrollHorizontally();

    if (
      metrics.toolboxMetrics.position === Blockly.TOOLBOX_AT_LEFT ||
      (this.workspace_.horizontalLayout && !this.workspace_.RTL)
    ) {
      // Right corner placement.
      this.left_ =
        metrics.absoluteMetrics.left +
        metrics.viewMetrics.width -
        this.WIDTH_ -
        this.MARGIN_HORIZONTAL_;
      if (hasVerticalScrollbars && !this.workspace_.RTL) {
        this.left_ -= Blockly.Scrollbar.scrollbarThickness;
      }
    } else {
      // Left corner placement.
      this.left_ = this.MARGIN_HORIZONTAL_;
      if (hasVerticalScrollbars && this.workspace_.RTL) {
        this.left_ += Blockly.Scrollbar.scrollbarThickness;
      }
    }

    const startAtBottom =
      metrics.toolboxMetrics.position === Blockly.TOOLBOX_AT_BOTTOM;
    if (startAtBottom) {
      // Bottom corner placement - position higher than backpack
      this.top_ =
        metrics.absoluteMetrics.top +
        metrics.viewMetrics.height -
        this.HEIGHT_ -
        this.MARGIN_VERTICAL_ -
        80; // Additional offset to position above backpack
      if (hasHorizontalScrollbars) {
        // The horizontal scrollbars are always positioned on the bottom.
        this.top_ -= Blockly.Scrollbar.scrollbarThickness;
      }
    } else {
      // Upper corner placement - equidistant from top and right
      this.top_ = metrics.absoluteMetrics.top + this.MARGIN_VERTICAL_;
    }

    // Check for collision and bump if needed.
    let boundingRect = this.getBoundingRectangle();
    for (let i = 0, otherEl; (otherEl = savedPositions[i]); i++) {
      if (boundingRect.intersects(otherEl)) {
        if (startAtBottom) {
          // Bump up.
          this.top_ = otherEl.top - this.HEIGHT_ - this.MARGIN_VERTICAL_;
        } else {
          // Bump down.
          this.top_ = otherEl.bottom + this.MARGIN_VERTICAL_;
        }
        // Recheck other savedPositions
        boundingRect = this.getBoundingRectangle();
        i = -1;
      }
    }

    if (this.svgGroup_) {
      this.svgGroup_.setAttribute(
        "transform",
        `translate(${this.left_},${this.top_})`
      );
    }
  }

  /**
   * Returns the count of items in the blockbox.
   *
   * @returns The count of items.
   */
  getCount(): number {
    return this.contents_.length;
  }

  /**
   * Returns blockbox contents.
   *
   * @returns The blockbox contents.
   */
  getContents(): string[] {
    // Return a shallow copy of the contents array.
    return [...this.contents_];
  }

  /**
   * Handles when a block or bubble is dropped on this component.
   * Should not handle delete here.
   *
   * @param dragElement The block or bubble currently
   *   being dragged.
   */
  onDrop(dragElement: Blockly.IDraggable) {
    if (isBlockboxable(dragElement)) {
      this.addBlockboxable(dragElement);
    }
  }

  /**
   * Converts the provided block into a JSON string and
   * cleans the JSON of any unnecessary attributes
   *
   * @param block The block to convert.
   * @returns The JSON object as a string.
   */
  private blockToJsonString(block: Blockly.Block): string {
    const json = Blockly.serialization.blocks.save(block);

    // Add a 'kind' key so the flyout can recognize it as a block.
    (json as Blockly.utils.toolbox.FlyoutItemInfo).kind = "BLOCK";

    // The keys to remove.
    const keys = ["id", "height", "width", "pinned", "enabled"];

    // Traverse the JSON recursively.
    const traverseJson = function (json: StateWithIndex, keys: string[]) {
      for (const key in json) {
        if (key) {
          if (keys.indexOf(key) !== -1) {
            delete json[key];
          }
          if (json[key] && typeof json[key] === "object") {
            traverseJson(json[key] as StateWithIndex, keys);
          }
        }
      }
    };

    if (json) {
      traverseJson(json as StateWithIndex, keys);
    }
    return JSON.stringify(json);
  }

  /**
   * Converts serialized XML to its equivalent serialized JSON string
   *
   * @param blockXml The XML serialized block.
   * @returns The JSON object as a string.
   */
  private blockXmlToJsonString(blockXml: string): string {
    if (!blockXml.startsWith("<block")) {
      throw new Error("Unrecognized XML format");
    }

    const workspace = new Blockly.Workspace();
    try {
      const block = Blockly.Xml.domToBlock(
        Blockly.utils.xml.textToDom(blockXml),
        workspace
      );
      return this.blockToJsonString(block);
    } finally {
      workspace.dispose();
    }
  }

  /**
   * Returns whether the blockbox contains a duplicate of the provided Block.
   *
   * @param block The block to check.
   * @returns Whether the blockbox contains a duplicate of the
   *     provided block.
   */
  containsBlock(block: Blockly.Block): boolean {
    if (isBlockboxable(block)) {
      return this.containsBlockboxable(block);
    } else {
      return this.contents_.indexOf(this.blockToJsonString(block)) !== -1;
    }
  }

  /**
   * Adds the specified block to blockbox.
   *
   * @param block The block to be added to the blockbox.
   */
  addBlock(block: Blockly.Block) {
    if (isBlockboxable(block)) {
      this.addBlockboxable(block);
    } else {
      this.addItem(this.blockToJsonString(block));
    }
  }

  /**
   * Adds the provided blocks to blockbox.
   *
   * @param blocks The blocks to be added to the
   *     blockbox.
   */
  addBlocks(blocks: Blockly.Block[]) {
    for (const block of blocks) {
      if (isBlockboxable(block)) {
        this.addBlockboxable(block);
      } else {
        this.addItem(this.blockToJsonString(block));
      }
    }
  }

  /**
   * Removes the specified block from the blockbox.
   *
   * @param block The block to be removed from the blockbox.
   */
  removeBlock(block: Blockly.Block) {
    if (isBlockboxable(block)) {
      this.removeBlockboxable(block);
    } else {
      this.removeItem(this.blockToJsonString(block));
    }
  }

  /**
   * @param blockboxable The blockboxable we want to check for existence within
   *     the blockbox.
   * @return whether the blockbox contains a duplicate of the provided
   *     blockboxable.
   */
  containsBlockboxable(blockboxable: Blockboxable): boolean {
    return blockboxable
      .toFlyoutInfo()
      .every(
        (info: Blockly.utils.toolbox.FlyoutItemInfo) =>
          this.contents_.indexOf(JSON.stringify(info)) !== -1
      );
  }

  /**
   * @param blockboxable The blockboxable to add to the blockbox.
   */
  addBlockboxable(blockboxable: Blockboxable) {
    this.addBlockboxables([blockboxable]);
  }

  /** @param blockboxables The blockboxables to add to the blockbox. */
  addBlockboxables(blockboxables: Blockboxable[]) {
    this.addItems(
      blockboxables
        .map((b) => b.toFlyoutInfo())
        .reduce((acc, curr) => [...acc, ...curr])
        .map((info: Blockly.utils.toolbox.FlyoutItemInfo) =>
          JSON.stringify(info)
        )
    );
  }

  /** @param blockboxable The blockboxable to remove from the blockbox. */
  removeBlockboxable(blockboxable: Blockboxable) {
    for (const info of blockboxable.toFlyoutInfo()) {
      this.removeItem(JSON.stringify(info));
    }
  }

  /**
   * Adds item to blockbox.
   *
   * @param item Text representing the JSON of a block to add,
   *     cleaned of all unnecessary attributes.
   */
  addItem(item: string) {
    this.addItems([item]);
  }

  /**
   * Adds multiple items to the blockbox.
   *
   * @param items The blockbox contents to add.
   */
  addItems(items: string[]) {
    const addedItems = this.filterDuplicates(items);
    if (addedItems.length) {
      this.contents_.unshift(...addedItems);
      this.onContentChange();
    }
  }

  /**
   * Removes item from the blockbox.
   *
   * @param item Text representing the JSON of a block to remove,
   * cleaned of all unnecessary attributes.
   */
  removeItem(item: string) {
    const itemIndex = this.contents_.indexOf(item);
    if (itemIndex !== -1) {
      this.contents_.splice(itemIndex, 1);
      this.onContentChange();
    }
  }

  /**
   * Sets blockbox contents.
   *
   * @param contents The new blockbox contents.
   */
  setContents(contents: string[]) {
    this.contents_ = [];
    this.contents_ = this.filterDuplicates(
      // Support XML serialized content for backwards compatiblity:
      // https://github.com/google/blockly-samples/issues/1827
      contents.map((content) =>
        content.startsWith("<block")
          ? this.blockXmlToJsonString(content)
          : content
      )
    );
    this.onContentChange();
  }

  /**
   * Empties the blockbox's contents. If the contents-flyout is currently open
   * it will be closed.
   */
  empty() {
    if (!this.getCount()) {
      return;
    }
    if (this.contents_.length) {
      this.contents_ = [];
      this.onContentChange();
    }
    this.close();
  }

  /**
   * Handles content change.
   */
  protected onContentChange() {
    this.maybeRefreshFlyoutContents();
    Blockly.Events.fire(new BlockboxChange(this.workspace_.id));

    if (!this.options.useFilledBlockboxImage || !this.svgImg_) return;
    if (this.contents_.length > 0) {
      this.svgImg_.setAttributeNS(
        Blockly.utils.dom.XLINK_NS,
        "xlink:href",
        blockboxFilledSvgDataUri
      );
    } else {
      this.svgImg_.setAttributeNS(
        Blockly.utils.dom.XLINK_NS,
        "xlink:href",
        blockboxSvgDataUri
      );
    }
  }

  /**
   * Returns a filtered list without duplicates within itself and without any
   * shared elements with this.contents_.
   *
   * @param array The array of items to filter.
   * @returns The filtered list.
   */
  private filterDuplicates(array: string[]): string[] {
    return array.filter((item, idx) => {
      return array.indexOf(item) === idx && this.contents_.indexOf(item) === -1;
    });
  }

  /**
   * Returns whether the blockbox is open-able.
   *
   * @returns Whether the blockbox is open-able.
   */
  protected isOpenable(): boolean {
    return !this.isOpen() && this.options.allowEmptyBlockboxOpen
      ? true
      : this.getCount() > 0;
  }

  /**
   * Returns whether the blockbox is open.
   *
   * @returns Whether the blockbox is open.
   */
  isOpen(): boolean {
    return this.flyout_ ? this.flyout_.isVisible() : false;
  }

  /**
   * Opens the blockbox flyout.
   */
  open() {
    if (!this.isOpenable()) {
      return;
    }
    const jsons = this.contents_.map((text) => {
      const json = JSON.parse(text);
      // Ensure the kind property is set for each block
      if (!json.kind) {
        json.kind = "BLOCK";
      }
      return json;
    });
    this.flyout_?.show(jsons);
    
    // Apply width constraint and clipping
    if (this.flyout_) {
      const flyout = this.flyout_ as any;
      
      // Force reflow to apply width constraint
      if (flyout.reflowInternal) {
        flyout.reflowInternal();
      }
      
      // Apply clipping to the flyout workspace
      if (flyout.workspace_ && flyout.workspace_.svgGroup_) {
        const workspace = flyout.workspace_;
        const svg = workspace.getParentSvg();
        
        if (svg) {
          // Create or update clip path
          let defs = svg.querySelector('defs');
          if (!defs) {
            defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
            svg.insertBefore(defs, svg.firstChild);
          }
          
          // Create unique clip ID
          const clipId = 'blockboxFlyoutClip';
          let clipPath = defs.querySelector('#' + clipId);
          
          if (!clipPath) {
            clipPath = document.createElementNS('http://www.w3.org/2000/svg', 'clipPath');
            clipPath.setAttribute('id', clipId);
            defs.appendChild(clipPath);
            
            const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            rect.setAttribute('x', '0');
            rect.setAttribute('y', '0');
            rect.setAttribute('width', '300');
            rect.setAttribute('height', '9999'); // Large height to not clip vertically
            clipPath.appendChild(rect);
          } else {
            // Update existing clip rect width
            const rect = clipPath.querySelector('rect');
            if (rect) {
              rect.setAttribute('width', '300');
            }
          }
          
          // Apply clip-path to the workspace group
          workspace.svgGroup_.setAttribute('clip-path', `url(#${clipId})`);
          
          // Also constrain the SVG viewport
          svg.setAttribute('width', '300');
          svg.style.width = '300px';
        }
      }
      
      // Set flyout width
      flyout.width_ = 300;
      if (flyout.svgBackground_) {
        flyout.svgBackground_.setAttribute('width', '300');
      }
    }
    
    // TODO: We can remove the setVisible check when updating from ^10.0.0 to
    //    ^11.
    /* eslint-disable @typescript-eslint/no-explicit-any */
    if (
      this.workspace_.scrollbar &&
      (this.workspace_.scrollbar as any).setVisible
    ) {
      (this.workspace_.scrollbar as any).setVisible(false);
    }
    /* eslint-enable @typescript-eslint/no-explicit-any */
    Blockly.Events.fire(new BlockboxOpen(true, this.workspace_.id));
  }

  /**
   * Refreshes blockbox flyout contents if the flyout is open.
   */
  protected maybeRefreshFlyoutContents() {
    if (!this.isOpen()) {
      return;
    }
    const json = this.contents_.map((text) => {
      const item = JSON.parse(text);
      // Ensure the kind property is set for each block
      if (!item.kind) {
        item.kind = "BLOCK";
      }
      return item;
    });
    this.flyout_?.show(json);
  }

  /**
   * Closes the blockbox flyout.
   */
  close() {
    if (!this.isOpen()) {
      return;
    }
    this.flyout_?.hide();
    // TODO: We can remove the setVisible check when updating from ^10.0.0 to
    //    ^11.
    /* eslint-disable @typescript-eslint/no-explicit-any */
    if (
      this.workspace_.scrollbar &&
      (this.workspace_.scrollbar as any).setVisible
    ) {
      (this.workspace_.scrollbar as any).setVisible(true);
    }
    /* eslint-enable @typescript-eslint/no-explicit-any */
    Blockly.Events.fire(new BlockboxOpen(false, this.workspace_.id));
  }

  /**
   * Hides the component. Called in Blockly.hideChaff.
   *
   * @param onlyClosePopups Whether only popups should be closed.
   *     Flyouts should not be closed if this is true.
   */
  autoHide(onlyClosePopups: boolean) {
    // The blockbox flyout always autocloses because it overlays the blockbox UI
    // (no blockbox to click to close it).
    if (!onlyClosePopups) {
      this.close();
    }
  }

  /**
   * Handle click event.
   *
   * @param e Mouse event.
   */
  protected onClick(e: Event) {
    if (e instanceof MouseEvent && Blockly.browserEvents.isRightButton(e)) {
      return;
    }
    this.open();
    const uiEvent = new (Blockly.Events.get(Blockly.Events.CLICK))(
      null,
      this.workspace_.id,
      "blockbox"
    );
    Blockly.Events.fire(uiEvent);
  }

  /**
   * Handles when a cursor with a block or bubble enters this drag target.
   *
   * @param dragElement The block or bubble currently
   *   being dragged.
   */
  onDragEnter(dragElement: Blockly.IDraggable) {
    if (dragElement instanceof Blockly.BlockSvg) {
      this.updateHoverStying(true);
    }
  }

  /**
   * Handles when a cursor with a block or bubble exits this drag target.
   *
   * @param _dragElement The block or bubble currently
   *   being dragged.
   */
  onDragExit(_dragElement: Blockly.IDraggable) {
    this.updateHoverStying(false);
  }

  /**
   * Handles a mouseover event.
   */
  private onMouseOver() {
    if (this.isOpenable()) {
      this.updateHoverStying(true);
    }
  }

  /**
   * Handles a mouseout event.
   */
  private onMouseOut() {
    this.updateHoverStying(false);
  }

  /**
   * Adds or removes styling to darken the blockbox to show it is interactable.
   *
   * @param addClass True to add styling, false to remove.
   */
  protected updateHoverStying(addClass: boolean) {
    const blockboxDarken = "blocklyBlockboxDarken";
    if (this.svgImg_) {
      if (addClass) {
        Blockly.utils.dom.addClass(this.svgImg_, blockboxDarken);
      } else {
        Blockly.utils.dom.removeClass(this.svgImg_, blockboxDarken);
      }
    }
  }

  /**
   * Returns whether the provided block or bubble should not be moved after
   * being dropped on this component. If true, the element will return to where
   * it was when the drag started.
   *
   * @param dragElement The block or bubble currently
   *   being dragged.
   * @returns Whether the block or bubble provided should be returned
   *   to drag start.
   */
  shouldPreventMove(dragElement: Blockly.IDraggable): boolean {
    return dragElement instanceof Blockly.BlockSvg;
  }

  /**
   * Prevents a workspace scroll and click event if the blockbox is openable.
   *
   * @param e A mouse down event.
   */
  protected blockMouseDownWhenOpenable(e: Event) {
    if (
      e instanceof MouseEvent &&
      !Blockly.browserEvents.isRightButton(e) &&
      this.isOpenable()
    ) {
      e.stopPropagation(); // Don't start a workspace scroll.
    }
  }
}

/**
 * Base64 encoded data uri for blockbox icon.
 * Using a 2D-style monochrome open treasure chest icon (80x80).
 */
const blockboxSvgDataUri =
  "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4MCIgaGVpZ2h0PSI4MCIgdmlld0JveD0iMCAwIDgwIDgwIj4KICA8IS0tIE9wZW4gbGlkICh0aWx0ZWQgYmFjaykgLS0+CiAgPGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoNDAsIDI1KSByb3RhdGUoLTI1KSB0cmFuc2xhdGUoLTQwLCAtMjUpIj4KICAgIDwhLS0gTGlkIC0tPgogICAgPHJlY3QgeD0iMTUiIHk9IjIwIiB3aWR0aD0iNTAiIGhlaWdodD0iMTAiIHJ4PSIyIiBmaWxsPSIjODg4ODg4IiBzdHJva2U9IiM2NjY2NjYiIHN0cm9rZS13aWR0aD0iMSIvPgogICAgPCEtLSBMaWQgYmFuZHMgLS0+CiAgICA8cmVjdCB4PSIxNSIgeT0iMjIiIHdpZHRoPSI1MCIgaGVpZ2h0PSIxIiBmaWxsPSIjNjY2NjY2Ii8+CiAgICA8cmVjdCB4PSIxNSIgeT0iMjciIHdpZHRoPSI1MCIgaGVpZ2h0PSIxIiBmaWxsPSIjNjY2NjY2Ii8+CiAgICA8IS0tIExvY2sgaGFzcCAtLT4KICAgIDxyZWN0IHg9IjM3IiB5PSIyOCIgd2lkdGg9IjYiIGhlaWdodD0iNCIgZmlsbD0iIzY2NjY2NiIgc3Ryb2tlPSIjNTU1NTU1IiBzdHJva2Utd2lkdGg9IjAuNSIvPgogIDwvZz4KICAKICA8IS0tIENoZXN0IGJvZHkgLS0+CiAgPHJlY3QgeD0iMTUiIHk9IjM1IiB3aWR0aD0iNTAiIGhlaWdodD0iMzAiIHJ4PSIyIiBmaWxsPSIjODg4ODg4IiBzdHJva2U9IiM2NjY2NjYiIHN0cm9rZS13aWR0aD0iMS41Ii8+CiAgCiAgPCEtLSBXb29kIGdyYWluIGxpbmVzIC0tPgogIDxsaW5lIHgxPSIxNSIgeTE9IjQyIiB4Mj0iNjUiIHkyPSI0MiIgc3Ryb2tlPSIjNzc3Nzc3IiBzdHJva2Utd2lkdGg9IjAuNSIgb3BhY2l0eT0iMC41Ii8+CiAgPGxpbmUgeDE9IjE1IiB5MT0iNDgiIHgyPSI2NSIgeTI9IjQ4IiBzdHJva2U9IiM3Nzc3NzciIHN0cm9rZS13aWR0aD0iMC41IiBvcGFjaXR5PSIwLjUiLz4KICA8bGluZSB4MT0iMTUiIHkxPSI1NCIgeDI9IjY1IiB5Mj0iNTQiIHN0cm9rZT0iIzc3Nzc3NyIgc3Ryb2tlLXdpZHRoPSIwLjUiIG9wYWNpdHk9IjAuNSIvPgogIDxsaW5lIHgxPSIxNSIgeTE9IjYwIiB4Mj0iNjUiIHkyPSI2MCIgc3Ryb2tlPSIjNzc3Nzc3IiBzdHJva2Utd2lkdGg9IjAuNSIgb3BhY2l0eT0iMC41Ii8+CiAgCiAgPCEtLSBNZXRhbCBiYW5kcyBvbiBjaGVzdCAtLT4KICA8cmVjdCB4PSIxNSIgeT0iMzgiIHdpZHRoPSI1MCIgaGVpZ2h0PSIyIiBmaWxsPSIjNjY2NjY2IiBzdHJva2U9IiM1NTU1NTUiIHN0cm9rZS13aWR0aD0iMC41Ii8+CiAgPHJlY3QgeD0iMTUiIHk9IjYwIiB3aWR0aD0iNTAiIGhlaWdodD0iMiIgZmlsbD0iIzY2NjY2NiIgc3Ryb2tlPSIjNTU1NTU1IiBzdHJva2Utd2lkdGg9IjAuNSIvPgogIAogIDwhLS0gQ29ybmVyIHJlaW5mb3JjZW1lbnRzIC0tPgogIDxyZWN0IHg9IjE1IiB5PSIzNSIgd2lkdGg9IjUiIGhlaWdodD0iNSIgZmlsbD0iIzY2NjY2NiIgc3Ryb2tlPSIjNTU1NTU1IiBzdHJva2Utd2lkdGg9IjAuNSIvPgogIDxyZWN0IHg9IjYwIiB5PSIzNSIgd2lkdGg9IjUiIGhlaWdodD0iNSIgZmlsbD0iIzY2NjY2NiIgc3Ryb2tlPSIjNTU1NTU1IiBzdHJva2Utd2lkdGg9IjAuNSIvPgogIDxyZWN0IHg9IjE1IiB5PSI2MCIgd2lkdGg9IjUiIGhlaWdodD0iNSIgZmlsbD0iIzY2NjY2NiIgc3Ryb2tlPSIjNTU1NTU1IiBzdHJva2Utd2lkdGg9IjAuNSIvPgogIDxyZWN0IHg9IjYwIiB5PSI2MCIgd2lkdGg9IjUiIGhlaWdodD0iNSIgZmlsbD0iIzY2NjY2NiIgc3Ryb2tlPSIjNTU1NTU1IiBzdHJva2Utd2lkdGg9IjAuNSIvPgogIAogIDwhLS0gTG9jayAtLT4KICA8Y2lyY2xlIGN4PSI0MCIgY3k9IjUwIiByPSI0IiBmaWxsPSIjNTU1NTU1IiBzdHJva2U9IiM2NjY2NjYiIHN0cm9rZS13aWR0aD0iMSIvPgogIDxwYXRoIGQ9Ik0gMzggNTAgTCAzOCA1MiBMIDQyIDUyIEwgNDIgNTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzk5OTk5OSIgc3Ryb2tlLXdpZHRoPSIwLjUiLz4KICAKICA8IS0tIElubmVyIGRhcmtuZXNzIChlbXB0eSBjaGVzdCkgLS0+CiAgPHJlY3QgeD0iMTgiIHk9IjQwIiB3aWR0aD0iNDQiIGhlaWdodD0iMTgiIGZpbGw9IiM0NDQ0NDQiIG9wYWNpdHk9IjAuNSIvPgo8L3N2Zz4=";

/**
 * Base64 encoded data uri for blockbox icon when filled.
 * Using a 3D isometric filled treasure chest icon at 45° angle (80x80).
 */
const blockboxFilledSvgDataUri =
  "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4MCIgaGVpZ2h0PSI4MCIgdmlld0JveD0iMCAwIDgwIDgwIj4KICA8IS0tIENoZXN0IGJvZHkgLS0+CiAgPHJlY3QgeD0iMTUiIHk9IjM1IiB3aWR0aD0iNTAiIGhlaWdodD0iMzAiIHJ4PSIyIiBmaWxsPSIjODg4ODg4IiBzdHJva2U9IiM2NjY2NjYiIHN0cm9rZS13aWR0aD0iMS41Ii8+CiAgCiAgPCEtLSBXb29kIGdyYWluIGxpbmVzIC0tPgogIDxsaW5lIHgxPSIxNSIgeTE9IjQyIiB4Mj0iNjUiIHkyPSI0MiIgc3Ryb2tlPSIjNzc3Nzc3IiBzdHJva2Utd2lkdGg9IjAuNSIgb3BhY2l0eT0iMC41Ii8+CiAgPGxpbmUgeDE9IjE1IiB5MT0iNDgiIHgyPSI2NSIgeTI9IjQ4IiBzdHJva2U9IiM3Nzc3NzciIHN0cm9rZS13aWR0aD0iMC41IiBvcGFjaXR5PSIwLjUiLz4KICA8bGluZSB4MT0iMTUiIHkxPSI1NCIgeDI9IjY1IiB5Mj0iNTQiIHN0cm9rZT0iIzc3Nzc3NyIgc3Ryb2tlLXdpZHRoPSIwLjUiIG9wYWNpdHk9IjAuNSIvPgogIDxsaW5lIHgxPSIxNSIgeTE9IjYwIiB4Mj0iNjUiIHkyPSI2MCIgc3Ryb2tlPSIjNzc3Nzc3IiBzdHJva2Utd2lkdGg9IjAuNSIgb3BhY2l0eT0iMC41Ii8+CiAgCiAgPCEtLSBDbG9zZWQgbGlkIC0tPgogIDxyZWN0IHg9IjE1IiB5PSIyNSIgd2lkdGg9IjUwIiBoZWlnaHQ9IjEyIiByeD0iMiIgZmlsbD0iIzg4ODg4OCIgc3Ryb2tlPSIjNjY2NjY2IiBzdHJva2Utd2lkdGg9IjEuNSIvPgogIAogIDwhLS0gTGlkIGJhbmRzIC0tPgogIDxyZWN0IHg9IjE1IiB5PSIyOCIgd2lkdGg9IjUwIiBoZWlnaHQ9IjEuNSIgZmlsbD0iIzY2NjY2NiIgc3Ryb2tlPSIjNTU1NTU1IiBzdHJva2Utd2lkdGg9IjAuNSIvPgogIDxyZWN0IHg9IjE1IiB5PSIzMyIgd2lkdGg9IjUwIiBoZWlnaHQ9IjEuNSIgZmlsbD0iIzY2NjY2NiIgc3Ryb2tlPSIjNTU1NTU1IiBzdHJva2Utd2lkdGg9IjAuNSIvPgogIAogIDwhLS0gTWV0YWwgYmFuZHMgb24gY2hlc3QgLS0+CiAgPHJlY3QgeD0iMTUiIHk9IjM4IiB3aWR0aD0iNTAiIGhlaWdodD0iMiIgZmlsbD0iIzY2NjY2NiIgc3Ryb2tlPSIjNTU1NTU1IiBzdHJva2Utd2lkdGg9IjAuNSIvPgogIDxyZWN0IHg9IjE1IiB5PSI2MCIgd2lkdGg9IjUwIiBoZWlnaHQ9IjIiIGZpbGw9IiM2NjY2NjYiIHN0cm9rZT0iIzU1NTU1NSIgc3Ryb2tlLXdpZHRoPSIwLjUiLz4KICAKICA8IS0tIENvcm5lciByZWluZm9yY2VtZW50cyBvbiBib2R5IC0tPgogIDxyZWN0IHg9IjE1IiB5PSIzNSIgd2lkdGg9IjUiIGhlaWdodD0iNSIgZmlsbD0iIzY2NjY2NiIgc3Ryb2tlPSIjNTU1NTU1IiBzdHJva2Utd2lkdGg9IjAuNSIvPgogIDxyZWN0IHg9IjYwIiB5PSIzNSIgd2lkdGg9IjUiIGhlaWdodD0iNSIgZmlsbD0iIzY2NjY2NiIgc3Ryb2tlPSIjNTU1NTU1IiBzdHJva2Utd2lkdGg9IjAuNSIvPgogIDxyZWN0IHg9IjE1IiB5PSI2MCIgd2lkdGg9IjUiIGhlaWdodD0iNSIgZmlsbD0iIzY2NjY2NiIgc3Ryb2tlPSIjNTU1NTU1IiBzdHJva2Utd2lkdGg9IjAuNSIvPgogIDxyZWN0IHg9IjYwIiB5PSI2MCIgd2lkdGg9IjUiIGhlaWdodD0iNSIgZmlsbD0iIzY2NjY2NiIgc3Ryb2tlPSIjNTU1NTU1IiBzdHJva2Utd2lkdGg9IjAuNSIvPgogIAogIDwhLS0gQ29ybmVyIHJlaW5mb3JjZW1lbnRzIG9uIGxpZCAtLT4KICA8cmVjdCB4PSIxNSIgeT0iMjUiIHdpZHRoPSI1IiBoZWlnaHQ9IjUiIGZpbGw9IiM2NjY2NjYiIHN0cm9rZT0iIzU1NTU1NSIgc3Ryb2tlLXdpZHRoPSIwLjUiLz4KICA8cmVjdCB4PSI2MCIgeT0iMjUiIHdpZHRoPSI1IiBoZWlnaHQ9IjUiIGZpbGw9IiM2NjY2NjYiIHN0cm9rZT0iIzU1NTU1NSIgc3Ryb2tlLXdpZHRoPSIwLjUiLz4KICA8cmVjdCB4PSIxNSIgeT0iMzIiIHdpZHRoPSI1IiBoZWlnaHQ9IjUiIGZpbGw9IiM2NjY2NjYiIHN0cm9rZT0iIzU1NTU1NSIgc3Ryb2tlLXdpZHRoPSIwLjUiLz4KICA8cmVjdCB4PSI2MCIgeT0iMzIiIHdpZHRoPSI1IiBoZWlnaHQ9IjUiIGZpbGw9IiM2NjY2NjYiIHN0cm9rZT0iIzU1NTU1NSIgc3Ryb2tlLXdpZHRoPSIwLjUiLz4KICAKICA8IS0tIExvY2sgLS0+CiAgPGNpcmNsZSBjeD0iNDAiIGN5PSI1MCIgcj0iNCIgZmlsbD0iIzU1NTU1NSIgc3Ryb2tlPSIjNjY2NjY2IiBzdHJva2Utd2lkdGg9IjEiLz4KICA8cGF0aCBkPSJNIDM4IDUwIEwgMzggNTIgTCA0MiA1MiBMIDQyIDUwIiBmaWxsPSJub25lIiBzdHJva2U9IiM5OTk5OTkiIHN0cm9rZS13aWR0aD0iMC41Ii8+CiAgCiAgPCEtLSBMb2NrIGhhc3AgZnJvbSBsaWQgLS0+CiAgPHJlY3QgeD0iMzciIHk9IjM1IiB3aWR0aD0iNiIgaGVpZ2h0PSI1IiBmaWxsPSIjNjY2NjY2IiBzdHJva2U9IiM1NTU1NTUiIHN0cm9rZS13aWR0aD0iMC41Ii8+CiAgCiAgPCEtLSBUcmVhc3VyZSBnbG93IHNlZXBpbmcgdGhyb3VnaCBsaWQgZ2FwIChpbiBncmF5KSAtLT4KICA8cmVjdCB4PSIxNiIgeT0iMzYiIHdpZHRoPSI0OCIgaGVpZ2h0PSIyIiBmaWxsPSIjOTk5OTk5IiBvcGFjaXR5PSIwLjMiLz4KICAKICA8IS0tIEZsb2F0aW5nIGNvaW5zL3NwYXJrbGVzIChub3cgZ3JheSkgLS0+CiAgPGNpcmNsZSBjeD0iMjUiIGN5PSIxNSIgcj0iMiIgZmlsbD0iIzk5OTk5OSIgb3BhY2l0eT0iMC42Ij4KICAgIDxhbmltYXRlIGF0dHJpYnV0ZU5hbWU9ImN5IiB2YWx1ZXM9IjE1OzEzOzE1IiBkdXI9IjJzIiByZXBlYXRDb3VudD0iaW5kZWZpbml0ZSIvPgogIDwvY2lyY2xlPgogIDxjaXJjbGUgY3g9IjQwIiBjeT0iMTIiIHI9IjIuNSIgZmlsbD0iIzk5OTk5OSIgb3BhY2l0eT0iMC43Ij4KICAgIDxhbmltYXRlIGF0dHJpYnV0ZU5hbWU9ImN5IiB2YWx1ZXM9IjEyOzEwOzEyIiBkdXI9IjIuNXMiIHJlcGVhdENvdW50PSJpbmRlZmluaXRlIi8+CiAgPC9jaXJjbGU+CiAgPGNpcmNsZSBjeD0iNTUiIGN5PSIxNiIgcj0iMiIgZmlsbD0iIzk5OTk5OSIgb3BhY2l0eT0iMC41Ij4KICAgIDxhbmltYXRlIGF0dHJpYnV0ZU5hbWU9ImN5IiB2YWx1ZXM9IjE2OzE0OzE2IiBkdXI9IjIuMnMiIHJlcGVhdENvdW50PSJpbmRlZmluaXRlIi8+CiAgPC9jaXJjbGU+Cjwvc3ZnPgo=";

Blockly.Css.register(`
.blocklyBlockbox {
  opacity: 0.4;
}
.blocklyBlockboxDarken {
  opacity: 0.6;
}
.blocklyBlockbox:active {
  opacity: 0.8;
}
/* Constrain blockbox flyout width */
.blocklyFlyout[data-id="blockbox"] {
  max-width: 300px !important;
  overflow-x: auto !important;
}
.blocklyFlyout[data-id="blockbox"] > svg {
  max-width: 300px !important;
}
.blocklyFlyout[data-id="blockbox"] .blocklyBlockCanvas {
  max-width: 300px !important;
}
`);

/**
 * Custom serializer so that the blockbox can save and later recall which
 * blocks have been saved in a workspace.
 */
class BlockboxSerializer {
  /**
   * The priority for deserializing block suggestion data.
   * Should be after blocks, procedures, and variables.
   */
  priority = Blockly.serialization.priorities.BLOCKS - 10;

  /**
   * Saves a target workspace's state to serialized JSON.
   *
   * @param workspace the workspace to save
   * @returns the serialized JSON if present
   */
  save(workspace: Blockly.WorkspaceSvg): object[] {
    const componentManager = workspace.getComponentManager();
    const blockbox = componentManager.getComponent("blockbox") as Blockbox;
    return blockbox?.getContents().map((text) => JSON.parse(text));
  }

  /**
   * Loads a serialized state into the target workspace.
   *
   * @param state the serialized state JSON
   * @param workspace the workspace to load into
   */
  load(state: object[], workspace: Blockly.WorkspaceSvg) {
    const jsonStrings = state.map((j) => JSON.stringify(j));
    const componentManager = workspace.getComponentManager();
    const blockbox = componentManager.getComponent("blockbox") as Blockbox;
    blockbox?.setContents(jsonStrings);
  }

  /**
   * Resets the state of a workspace.
   *
   * @param workspace the workspace to reset
   */
  clear(workspace: Blockly.WorkspaceSvg) {
    const componentManager = workspace.getComponentManager();
    const blockbox = componentManager.getComponent("blockbox") as Blockbox;
    blockbox?.empty();
  }
}

interface StateWithIndex extends Blockly.serialization.blocks.State {
  [key: string]: unknown;
}
