// SPDX-FileCopyrightText: 2023 Dash0 Inc.
// SPDX-License-Identifier: Apache-2.0

import { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { Download } from 'lucide-react';
import { Node, handleStyle, NodeData } from './Node';

function ReceiverNodeComponent({ data, selected }: NodeProps) {
  return (
    <Node
      icon={<Download className="w-3 h-3" />}
      data={data as NodeData}
      type="receiver"
      selected={selected}
      handle1={
        <Handle
          type="target"
          position={Position.Left}
          style={handleStyle}
        />
      }
      handle2={
        <Handle
          type="source"
          position={Position.Right}
          style={handleStyle}
        />
      }
    />
  );
}

export const ReceiverNode = memo(ReceiverNodeComponent);
