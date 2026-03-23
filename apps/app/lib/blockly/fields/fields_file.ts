/**
 * @license
 * Copyright 2025 AIBEE Project
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview Custom fields for file upload and download operations.
 */

import * as Blockly from "blockly/core";

/**
 * Creates a file upload image field.
 * @param args Untyped args passed to the handler when the field is clicked.
 * @returns The file upload field.
 */
export function createFileUploadField(args?: any): Blockly.FieldImage {
  const fileUploadField = new Blockly.FieldImage(
    "data:image/svg+xml,\
    %3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16'%3E\
    %3Crect x='1' y='1' width='14' height='14' rx='2' fill='%234CAF50' stroke='%23388E3C' stroke-width='1'/%3E\
    %3Cpath d='M8 3 L11 6 L9 6 L9 10 L7 10 L7 6 L5 6 Z' fill='white'/%3E\
    %3Cpath d='M4 12 L12 12' stroke='white' stroke-width='1.5' stroke-linecap='round'/%3E\
    %3C/svg%3E",
    16,
    16,
    "Upload file",
    onClickFileUpload_
  );
  /**
   * Untyped args passed to handler when the field is clicked.
   */
  (fileUploadField as any).args_ = args;
  return fileUploadField;
}

/**
 * Creates a file download image field.
 * @param args Untyped args passed to the handler when the field is clicked.
 * @returns The file download field.
 */
export function createFileDownloadField(args?: any): Blockly.FieldImage {
  const fileDownloadField = new Blockly.FieldImage(
    "data:image/svg+xml,\
    %3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16'%3E\
    %3Crect x='1' y='1' width='14' height='14' rx='2' fill='%232196F3' stroke='%231976D2' stroke-width='1'/%3E\
    %3Cpath d='M8 13 L5 10 L7 10 L7 6 L9 6 L9 10 L11 10 Z' fill='white'/%3E\
    %3Cpath d='M4 3 L12 3' stroke='white' stroke-width='1.5' stroke-linecap='round'/%3E\
    %3C/svg%3E",
    16,
    16,
    "Download file",
    onClickFileDownload_
  );
  /**
   * Untyped args passed to handler when the field is clicked.
   */
  (fileDownloadField as any).args_ = args;
  return fileDownloadField;
}

/**
 * Handler for file upload field click - triggers file selection and upload.
 * @param fileUploadField The field being clicked.
 */
function onClickFileUpload_(fileUploadField: Blockly.FieldImage): void {
  const block = fileUploadField.getSourceBlock();

  if (!block || block.isInFlyout) {
    return;
  }

  // Call the block's handleFileUpload method if it exists
  if ((block as any).handleFileUpload) {
    (block as any)
      .handleFileUpload()
      .then((result: any) => {
        if (result) {
          console.log("File upload completed:", result);
        }
      })
      .catch((error: any) => {
        console.error("File upload error:", error);
      });
  } else {
    console.error("Block does not have handleFileUpload method");
  }
}

/**
 * Handler for file download field click (disabled for now).
 * @param fileDownloadField The field being clicked.
 */
function onClickFileDownload_(fileDownloadField: Blockly.FieldImage): void {
  const block = fileDownloadField.getSourceBlock();

  if (!block || block.isInFlyout) {
    return;
  }

  // Download functionality is disabled for now
  console.log("Download functionality is disabled");

  // Call the block's handleFileDownload method if it exists (for logging purposes)
  if ((block as any).handleFileDownload) {
    (block as any).handleFileDownload();
  }
}

/**
 * Alternative upload field with different styling (purple background).
 * @param args Untyped args passed to the handler when the field is clicked.
 * @returns The styled file upload field.
 */
export function createStyledFileUploadField(args?: any): Blockly.FieldImage {
  const fileUploadField = new Blockly.FieldImage(
    "data:image/svg+xml,\
    %3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16'%3E\
    %3Crect x='1' y='1' width='14' height='14' rx='2' fill='%239C27B0' stroke='%237B1FA2' stroke-width='1'/%3E\
    %3Cpath d='M8 3 L11 6 L9 6 L9 10 L7 10 L7 6 L5 6 Z' fill='white'/%3E\
    %3Cpath d='M4 12 L12 12' stroke='white' stroke-width='1.5' stroke-linecap='round'/%3E\
    %3C/svg%3E",
    16,
    16,
    "Upload file (styled)",
    onClickFileUpload_
  );
  (fileUploadField as any).args_ = args;
  return fileUploadField;
}

/**
 * Alternative download field with different styling (orange background).
 * @param args Untyped args passed to the handler when the field is clicked.
 * @returns The styled file download field.
 */
export function createStyledFileDownloadField(args?: any): Blockly.FieldImage {
  const fileDownloadField = new Blockly.FieldImage(
    "data:image/svg+xml,\
    %3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16'%3E\
    %3Crect x='1' y='1' width='14' height='14' rx='2' fill='%23FF9800' stroke='%23F57C00' stroke-width='1'/%3E\
    %3Cpath d='M8 13 L5 10 L7 10 L7 6 L9 6 L9 10 L11 10 Z' fill='white'/%3E\
    %3Cpath d='M4 3 L12 3' stroke='white' stroke-width='1.5' stroke-linecap='round'/%3E\
    %3C/svg%3E",
    16,
    16,
    "Download file (styled)",
    onClickFileDownload_
  );
  (fileDownloadField as any).args_ = args;
  return fileDownloadField;
}
