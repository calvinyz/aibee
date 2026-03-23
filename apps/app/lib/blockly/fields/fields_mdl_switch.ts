import * as Blockly from "blockly/core";

/**
 * Creates a field for switching display name formats
 */
export function createDisplayNameSwitchField(): Blockly.FieldImage {
  const field = new Blockly.FieldImage(
    "data:image/svg+xml,\
    %3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16'%3E\
    %3Crect x='1' y='1' width='14' height='14' rx='2' fill='%23FF9800' stroke='%23F57C00' stroke-width='1'/%3E\
    %3Cpath d='M4 8 L7 5 L7 7 L9 7 L9 5 L12 8 L9 11 L9 9 L7 9 L7 11 Z' fill='white'/%3E\
    %3C/svg%3E",
    16,
    16,
    "Toggle display name under different import formats"
  );
  return field;
}

/**
 * Creates a field for toggling between field and input
 */
export function createFieldInputSwitchField(
  paramIndex: number
): Blockly.FieldImage {
  const field = new Blockly.FieldImage(
    "data:image/svg+xml,\
    %3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16'%3E\
    %3Crect x='1' y='1' width='14' height='14' rx='2' fill='%23607D8B' stroke='%23455A64' stroke-width='1'/%3E\
    %3Cpath d='M8 3 L11 6 L9 6 L9 10 L11 10 L8 13 L5 10 L7 10 L7 6 L5 6 Z' fill='white'/%3E\
    %3C/svg%3E",
    16,
    16,
    "Toggle field/input"
  );
  return field;
}

/**
 * Creates a field for toggling between is super class and is not super class
 */
export function createSuperClassSwitchField(): Blockly.FieldImage {
  const field = new Blockly.FieldImage(
    "data:image/svg+xml,\
    %3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16'%3E\
    %3Crect x='1' y='1' width='14' height='14' rx='2' fill='%23673AB7' stroke='%23512DA8' stroke-width='1'/%3E\
    %3Ctext x='8' y='11' text-anchor='middle' font-family='monospace' font-size='10' font-weight='bold' fill='white'%3E(/)%3C/text%3E\
    %3C/svg%3E",
    16,
    16,
    "Toggle is super class"
  );
  return field;
}
