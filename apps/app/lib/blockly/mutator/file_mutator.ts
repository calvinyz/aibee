/**
 * @license
 * Copyright 2025 AIBEE Project
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview File mutator for handling upload/download functionality.
 */

import * as Blockly from "blockly/core";
import {
  createFileUploadField,
  createFileDownloadField,
} from "../fields/fields_file";

/**
 * File mutator mixin for handling upload/download functionality
 */
export const fileMutator = {
  /**
   * Create the mutator UI - save file information
   */
  mutationToDom: function (this: any) {
    const container = Blockly.utils.xml.createElement("mutation");
    const fileName = this.getFieldValue("FILE") || "";
    container.setAttribute("filename", fileName);
    if (this.fileData_) {
      container.setAttribute("hasdata", "true");
    }
    if (this.isFileUploaded_) {
      container.setAttribute("isuploaded", "true");
    }
    return container;
  },

  /**
   * Parse the mutator UI - restore file information
   */
  domToMutation: function (this: any, xmlElement: Element) {
    const fileName = xmlElement.getAttribute("filename");
    if (fileName) {
      this.setFieldValue(fileName, "FILE");
      this.fileName_ = fileName;
    }
    const hasData = xmlElement.getAttribute("hasdata");
    if (hasData === "true") {
      // File data would need to be stored separately (e.g., in workspace)
      this.fileData_ = true;
    }
    const isUploaded = xmlElement.getAttribute("isuploaded");
    if (isUploaded === "true") {
      this.isFileUploaded_ = true;
    }

    // Ensure the block has the custom fields after loading
    if (!this.getField("UPLOAD_FIELD")) {
      fileMutatorHelper.call(this);
    }

    // Disable FILE field if file was uploaded
    if (this.isFileUploaded_ && this.getField("FILE")) {
      this.getField("FILE").setEnabled(false);
    }
  },

  /**
   * Handle file upload through dialog
   */
  handleFileUpload: async function (this: any) {
    try {
      // Create a file input element
      const fileInput = document.createElement("input");
      fileInput.type = "file";
      fileInput.accept = ".py,.txt,.csv,.json,.ipynb"; // Accept common file types

      // Create a promise to handle the file selection
      const fileSelected = new Promise<File | null>((resolve) => {
        fileInput.onchange = (event: Event) => {
          const target = event.target as HTMLInputElement;
          const file = target.files ? target.files[0] : null;
          resolve(file);
        };

        // Handle cancel
        fileInput.addEventListener("cancel", () => {
          resolve(null);
        });
      });

      // Trigger the file dialog
      fileInput.click();

      // Wait for file selection
      const file = await fileSelected;

      if (!file) {
        console.log("File selection cancelled");
        return null;
      }

      // Create FormData for upload
      const formData = new FormData();
      formData.append("file", file);

      // Get projectId from workspace if available
      const workspace = this.workspace;
      if (workspace && (workspace as any).projectId) {
        console.log("Project ID:", (workspace as any).projectId);
        formData.append("projectId", (workspace as any).projectId);
      }

      // Get the API URL from environment variable or use default
      console.log("Uploading file:", file.name);

      const response = await fetch(`/api/upload`, {
        method: "POST",
        body: formData,
      });

      if (response.ok) {
        const result = await response.json();

        // Update the FILE field with the uploaded filename
        this.getField("FILE").setEnabled(false);
        this.setFieldValue(file.name, "FILE");
        this.fileName_ = file.name;
        this.fileData_ = result;
        this.isFileUploaded_ = true;

        console.log("File uploaded successfully:", file.name);

        // Trigger a workspace change event
        const workspace = this.workspace;
        if (workspace) {
          Blockly.Events.fire(
            new Blockly.Events.BlockChange(this, "field", "FILE", "", file.name)
          );
        }

        return result;
      } else {
        const errorText = await response.text();
        console.error("Upload failed:", response.status, errorText);
        alert(`Upload failed: ${response.statusText}`);
        return null;
      }
    } catch (error) {
      console.error("Error uploading file:", error);
      alert(`Error uploading file: ${error}`);
      return null;
    }
  },

  /**
   * Handle file download and trigger browser save prompt
   */
  handleFileDownload: async function (this: any) {
    const fieldValue = this.getFieldValue("FILE");
    if (!fieldValue || fieldValue === "no file selected") {
      alert("No file available for download.");
      return;
    }

    const downloadTarget = String(fieldValue);
    const relativePath = downloadTarget.replace(/^_USERDATA_\/?/, "").trim();
    if (!relativePath) {
      alert("Invalid file reference.");
      return;
    }

    const storedInfo =
      this.fileData_ &&
      typeof this.fileData_ === "object" &&
      "path" in this.fileData_
        ? (this.fileData_ as { path?: string }).path
        : null;
    const requestUrl = storedInfo
      ? `/api/download?path=${encodeURIComponent(String(storedInfo))}`
      : `/api/download?${new URLSearchParams({
          file: relativePath,
        }).toString()}`;

    const downloadName =
      (this.fileName_ &&
        typeof this.fileName_ === "string" &&
        this.fileName_.trim()) ||
      relativePath.split("/").pop() ||
      "download";

    try {
      const response = await fetch(requestUrl);
      if (!response.ok) {
        const errorText = await response.text().catch(() => "");
        console.error("Download failed:", response.status, errorText);
        alert(`Download failed: ${response.statusText}`);
        return;
      }

      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = downloadName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
      console.log("File downloaded successfully:", downloadTarget);
    } catch (error) {
      console.error("Error downloading file:", error);
      const message = error instanceof Error ? error.message : String(error);
      alert(`Error downloading file: ${message}`);
    }
  },

  /**
   * Return the state of this block as a JSON serializable object.
   */
  saveExtraState: function (this: any) {
    return {
      fileName: this.fileName_ || this.getFieldValue("FILE"),
      hasData: !!this.fileData_,
      isUploaded: !!this.isFileUploaded_,
    };
  },

  /**
   * Apply the given state to this block.
   */
  loadExtraState: function (this: any, state: any) {
    if (state.fileName) {
      this.setFieldValue(state.fileName, "FILE");
      this.fileName_ = state.fileName;
    }
    if (state.hasData) {
      this.fileData_ = true;
    }
    if (state.isUploaded) {
      this.isFileUploaded_ = true;
      // Disable FILE field if file was uploaded
      if (this.getField("FILE")) {
        this.getField("FILE").setEnabled(false);
      }
    }
  },
};

/**
 * Helper function to add file upload and download fields to a block
 * Called by Blockly during mutator initialization
 * @this {any} The block instance
 */
export function fileMutatorHelper(this: any) {
  const block = this;

  block
    .getInput("FILE_CONTAINER")
    .appendField(createFileUploadField(block), "UPLOAD_FIELD")
    .appendField(createFileDownloadField(block), "DOWNLOAD_FIELD");

  // Initialize file data storage
  if (!block.fileData_) {
    block.fileData_ = null;
  }
  if (!block.fileName_) {
    block.fileName_ = "";
  }
  if (block.isFileUploaded_ === undefined) {
    block.isFileUploaded_ = false;
  }

  // Ensure the block has the upload/download handlers
  if (!block.handleFileUpload) {
    block.handleFileUpload = fileMutator.handleFileUpload;
  }
  if (!block.handleFileDownload) {
    block.handleFileDownload = fileMutator.handleFileDownload;
  }
}

/**
 * Register the file mutator
 */
export function registerFileMutator() {
  // Register the mutator with the helper function
  Blockly.Extensions.registerMutator(
    "file_mutator",
    fileMutator,
    fileMutatorHelper
  );
}
