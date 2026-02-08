// SPDX-FileCopyrightText: 2023 Dash0 Inc.
// SPDX-License-Identifier: Apache-2.0

import { memo } from 'react';
import { cn } from '@/lib/utils';

export interface NodeData extends Record<string, unknown> {
  label: string; // e.g., "attributes/example" or "otlp"
}

export const handleStyle = {
  backgroundColor: 'rgb(44 48 70 / 0%)',
  borderColor: 'rgb(44 48 70 / 0%)',
};

interface NodeProps {
  data: NodeData;
  icon: React.ReactNode;
  type: 'receiver' | 'processor' | 'exporter';
  selected?: boolean;
  handle1?: React.ReactNode;
  handle2?: React.ReactNode;
}

// Header background colors by type (normal, hover, selected)
const headerStyles = {
  receiver: {
    normal: 'bg-blue-500',
    hover: 'bg-blue-400',
    selected: 'bg-blue-400',
  },
  processor: {
    normal: 'bg-amber-500',
    hover: 'bg-amber-400',
    selected: 'bg-amber-400',
  },
  exporter: {
    normal: 'bg-green-500',
    hover: 'bg-green-400',
    selected: 'bg-green-400',
  },
};

// Body background colors
const bodyStyles = {
  normal: 'bg-slate-700',
  hover: 'bg-slate-600',
  selected: 'bg-slate-600',
};

// Ring colors for selection by type
const ringColors = {
  receiver: 'ring-blue-400',
  processor: 'ring-amber-400',
  exporter: 'ring-green-400',
};

/**
 * Parse component label into type and optional name
 * e.g., "attributes/example" -> { type: "attributes", name: "example" }
 * e.g., "otlp" -> { type: "otlp", name: undefined }
 */
function parseLabel(label: string): { type: string; name?: string } {
  const slashIndex = label.indexOf('/');
  if (slashIndex === -1) {
    return { type: label, name: 'default' };
  }
  return {
    type: label.substring(0, slashIndex),
    name: label.substring(slashIndex + 1),
  };
}

function NodeComponent({
  data,
  icon,
  type,
  selected,
  handle1,
  handle2,
}: NodeProps) {
  const { type: componentType, name } = parseLabel(data.label || '');

  // Determine current state for styling
  const state = selected ? 'selected' : 'normal';
  const headerColor = headerStyles[type][state];
  const bodyColor = bodyStyles[state];

  return (
    <div
      className={cn(
        'flex h-[60px] w-[120px] flex-col rounded-lg shadow-md overflow-hidden cursor-pointer transition-all duration-150 hover:scale-105 hover:shadow-lg',
        // Selected effect: prominent ring with type-specific color
        selected && [
          'ring-2 ring-offset-2 ring-offset-background scale-105 shadow-xl',
          ringColors[type],
        ]
      )}
    >
      {handle1}
      {/* Header: Icon + Component Type */}
      <div
        className={cn(
          'flex items-center justify-center gap-1.5 px-2 py-1.5 text-white text-xs font-medium transition-colors duration-150',
          headerColor
        )}
      >
        {icon}
        <span className="truncate max-w-[80px]" title={componentType}>
          {componentType}
        </span>
      </div>

      {/* Body: Name (if exists) */}
      <div
        className={cn(
          'flex-1 flex items-center justify-center px-2 relative transition-colors duration-150',
          bodyColor
        )}
      >
        {name && (
          <span
            className="text-[10px] text-slate-300 truncate max-w-[100px]"
            title={name}
          >
            {name}
          </span>
        )}
      </div>
      {handle2}
    </div>
  );
}

export const Node = memo(NodeComponent);
