import * as Blockly from "blockly/core";

/**
 * Creates a custom field for adding a method
 */
export function createAddMethodField(): Blockly.FieldImage {
  const field = new Blockly.FieldImage(
    "data:image/svg+xml,\
    %3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20'%3E\
    %3Crect x='1' y='1' width='18' height='18' rx='3' fill='%234CAF50' stroke='%23388E3C' stroke-width='1'/%3E\
    %3Ctext x='10' y='13' text-anchor='middle' font-family='monospace' font-size='10' font-weight='bold' fill='white'%3E%7B+%7D%3C/text%3E\
    %3C/svg%3E",
    20,
    20,
    "Add Method"
  );
  return field;
}

/**
 * Creates a custom field for removing a method
 */
export function createRemoveMethodField(): Blockly.FieldImage {
  const field = new Blockly.FieldImage(
    "data:image/svg+xml,\
    %3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20'%3E\
    %3Crect x='1' y='1' width='18' height='18' rx='3' fill='%23757575' stroke='%23616161' stroke-width='1'/%3E\
    %3Ctext x='10' y='13' text-anchor='middle' font-family='monospace' font-size='10' font-weight='bold' fill='white'%3E%7B-%7D%3C/text%3E\
    %3C/svg%3E",
    20,
    20,
    "Remove Method"
  );
  return field;
}
