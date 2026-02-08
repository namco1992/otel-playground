// Visual styling adapted from OTelBin project (Apache-2.0 license)

import { memo } from 'react';
import { NodeProps } from '@xyflow/react';
import { Workflow, BarChart4, ListTree } from 'lucide-react';
import { SignalType } from '@/lib/types';

export interface PipelineGroupData extends Record<string, unknown> {
  label: string;
  pipelineName: string;
  signalType: SignalType;
  width: number;
  height: number;
}

export const pipelineStyles: Record<
  SignalType,
  { bg: string; border: string; tag: string }
> = {
  traces: {
    bg: 'rgba(251, 191, 36, 0.05)',
    border: '#F59E0B',
    tag: '#FBBF24',
  },
  metrics: {
    bg: 'rgba(56, 189, 248, 0.05)',
    border: '#0AA8FF',
    tag: '#38BDF8',
  },
  logs: {
    bg: 'rgba(52, 211, 153, 0.05)',
    border: '#40ad54',
    tag: '#34D399',
  },
  unknown: {
    bg: 'rgba(156, 163, 175, 0.05)',
    border: '#9CA3AF',
    tag: '#9CA3AF',
  },
};

const signalIcons: Record<SignalType, React.ReactNode> = {
  traces: <Workflow className="w-3 h-3" />,
  metrics: <BarChart4 className="w-3 h-3" />,
  logs: <ListTree className="w-3 h-3" />,
  unknown: <Workflow className="w-3 h-3" />,
};

function PipelineGroupNodeComponent({ data }: NodeProps) {
  const groupData = data as PipelineGroupData;
  const style = pipelineStyles[groupData.signalType];

  return (
    <div
      style={{
        backgroundColor: style.bg,
        border: `1px dashed ${style.border}`,
        width: groupData.width,
        height: groupData.height,
      }}
      className="rounded-md relative"
    >
      {/* Tag */}
      <div
        style={{ backgroundColor: style.tag }}
        className="absolute -top-3 left-3 px-2 py-0.5 rounded text-xs font-medium flex items-center gap-1 text-white"
      >
        {signalIcons[groupData.signalType]}
        {groupData.label}
      </div>
    </div>
  );
}

export const PipelineGroupNode = memo(PipelineGroupNodeComponent);
