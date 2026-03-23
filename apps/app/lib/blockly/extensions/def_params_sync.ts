/**
 * @license
 * Copyright 2024 AIBEE
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from "blockly/core";

// Align enum values (from Blockly.Align)
const ALIGN_RIGHT = 1;

/**
 * Extension that syncs parameter changes from function definition blocks to their call blocks
 */
Blockly.Extensions.register('def_params_sync', function(this: Blockly.Block) {
  // Store the original onchange if it exists
  const originalOnchange = this.onchange;
  
  this.onchange = function(event: Blockly.Events.Abstract) {
    // Call original onchange if it exists
    if (originalOnchange) {
      originalOnchange.call(this, event);
    }
    
    // Only proceed if workspace is ready
    if (!this.workspace) {
      return;
    }
    
    // Check if this is a parameter-related change
    const relevantEvents = [
      Blockly.Events.BLOCK_CHANGE,
      Blockly.Events.BLOCK_FIELD_INTERMEDIATE_CHANGE
    ];
    
    if (!relevantEvents.includes(event.type as any)) {
      return;
    }
    
    const blockEvent = event as Blockly.Events.BlockChange;
    
    // Check if this change is to our block and involves parameters
    if (blockEvent.blockId === this.id) {
      // Check if the change is to a parameter field or the params array
      const isParamChange = blockEvent.name?.includes('PARAM_') || 
                           blockEvent.name?.includes('DEFAULT_VALUE_');
      
      if (isParamChange || blockEvent.element === 'mutation') {
        (this as any).syncParametersToCallBlocks();
      }
    }
  };
  
  // Add method to sync parameters to call blocks
  (this as any).syncParametersToCallBlocks = function() {
    const functionName = this.getFieldValue('NAME');
    if (!functionName) return;
    
    // Determine the call block types based on this definition block type
    const callBlockTypes = this.type === 'functions_defreturn' 
      ? ['functions_callreturn'] 
      : ['functions_callnoreturn'];
    
    // Get all blocks in the workspace
    const allBlocks = this.workspace.getAllBlocks(false);
    
    // Find all call blocks with matching function name
    const callBlocks = allBlocks.filter((block: Blockly.Block) => {
      return callBlockTypes.includes(block.type) && 
             block.getFieldValue('NAME') === functionName;
    });
    
    // Get current parameters from the definition block
    const defParams = (this as any).params || [];
    
    // Update each call block
    callBlocks.forEach((callBlock: Blockly.Block) => {
      // Store the current parameter values from the call block
      const paramValues: {[key: string]: any} = {};
      
      // If the call block has a mutator, get its current parameter values
      if ((callBlock as any).params) {
        (callBlock as any).params.forEach((param: any, index: number) => {
          const inputConnection = callBlock.getInput(`PARAM_${index}`)?.connection;
          if (inputConnection && inputConnection.targetBlock()) {
            paramValues[param.name] = inputConnection.targetBlock();
          }
        });
      }
      
      // Update the call block's parameter structure to match the definition
      (callBlock as any).params = defParams.map((param: any) => ({
        name: param.param_name,
        defaultValue: param.default_value
      }));
      
      // If the call block has a mutator, trigger it to update the shape
      if ((callBlock as any).updateShape_) {
        // First remove all existing parameter inputs
        let i = 0;
        while (callBlock.getInput(`PARAM_${i}`)) {
          callBlock.removeInput(`PARAM_${i}`);
          i++;
        }
        
        // Reset parameter count
        (callBlock as any).paramCount_ = 0;
        
        // Add inputs for each parameter
        defParams.forEach((param: any, index: number) => {
          const input = callBlock.appendValueInput(`PARAM_${index}`)
            .setAlign(ALIGN_RIGHT);
          
          // Add parameter name label
          input.appendField(param.param_name);
          
          // Reconnect the previous value if it exists
          if (paramValues[param.param_name]) {
            const targetBlock = paramValues[param.param_name];
            if (targetBlock && !targetBlock.isDisposed() && input.connection) {
              input.connection.connect(targetBlock.outputConnection);
            }
          }
          
          (callBlock as any).paramCount_++;
        });

        // Re-render the block
        (callBlock as any).render();
      }
    });
  };
});