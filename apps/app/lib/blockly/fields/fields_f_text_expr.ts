import * as Blockly from "blockly/core";

/**
 * Creates a custom field for adding text to the f-string
 */
export function createAddTextField(): Blockly.FieldImage {
  const field = new Blockly.FieldImage(
    "data:image/svg+xml,\
    %3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20'%3E\
    %3Crect x='1' y='1' width='18' height='18' rx='3' fill='%232196F3' stroke='%231976D2' stroke-width='1'/%3E\
    %3Ctext x='10' y='14' text-anchor='middle' font-family='monospace' font-size='11' font-weight='bold' fill='white'%3ET+%3C/text%3E\
    %3C/svg%3E",
    20,
    20,
    "Add text"
  );
  return field;
}

/**
 * Creates a custom field for removing text from the f-string
 */
export function createRemoveTextField(): Blockly.FieldImage {
  const field = new Blockly.FieldImage(
    "data:image/svg+xml,\
    %3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20'%3E\
    %3Crect x='1' y='1' width='18' height='18' rx='3' fill='%23757575' stroke='%23616161' stroke-width='1'/%3E\
    %3Ctext x='10' y='14' text-anchor='middle' font-family='monospace' font-size='11' font-weight='bold' fill='white'%3ET-%3C/text%3E\
    %3C/svg%3E",
    20,
    20,
    "Remove text"
  );
  return field;
}

/**
 * Creates a custom field for adding an expression to the f-string
 */
export function createAddExpressionField(): Blockly.FieldImage {
  const field = new Blockly.FieldImage(
    "data:image/svg+xml,\
    %3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20'%3E\
    %3Crect x='1' y='1' width='18' height='18' rx='3' fill='%239C27B0' stroke='%237B1FA2' stroke-width='1'/%3E\
    %3Ctext x='10' y='13' text-anchor='middle' font-family='monospace' font-size='10' font-weight='bold' fill='white'%3E%7B+%7D%3C/text%3E\
    %3C/svg%3E",
    20,
    20,
    "Add expression"
  );
  return field;
}

/**
 * Creates a custom field for removing an expression from the f-string
 */
export function createRemoveExpressionField(): Blockly.FieldImage {
  const field = new Blockly.FieldImage(
    "data:image/svg+xml,\
    %3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20'%3E\
    %3Crect x='1' y='1' width='18' height='18' rx='3' fill='%23757575' stroke='%23616161' stroke-width='1'/%3E\
    %3Ctext x='10' y='13' text-anchor='middle' font-family='monospace' font-size='10' font-weight='bold' fill='white'%3E%7B-%7D%3C/text%3E\
    %3C/svg%3E",
    20,
    20,
    "Remove expression"
  );
  return field;
}
