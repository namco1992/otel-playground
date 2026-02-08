import { ReactNode, useEffect, useState, cloneElement, isValidElement } from 'react';
import {
  Group,
  Panel,
  Separator,
} from 'react-resizable-panels';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Button } from '@/components/ui/button';
import { ChevronUp, ChevronDown } from 'lucide-react';

interface MainLayoutProps {
  editor: ReactNode;
  input: ReactNode;
  pipeline: ReactNode;
  detail: ReactNode;
  hasResults?: boolean;
  selectedNode?: string | null;
  onSave?: () => void;
  isSaving?: boolean;
  isDirty?: boolean;
  shareUrl?: string | null;
}

export function MainLayout({
  editor,
  input,
  pipeline,
  detail,
  hasResults = false,
  selectedNode,
  onSave,
  isSaving,
  isDirty,
  shareUrl,
}: MainLayoutProps) {
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  // Auto-expand detail panel when results arrive
  useEffect(() => {
    if (hasResults) {
      setIsDetailOpen(true);
    }
  }, [hasResults]);

  // Auto-expand detail panel when a node is selected
  useEffect(() => {
    if (selectedNode) {
      setIsDetailOpen(true);
    }
  }, [selectedNode]);

  const handleCopyUrl = () => {
    if (shareUrl) {
      navigator.clipboard.writeText(shareUrl);
    }
  };

  // Clone detail element to inject onCollapse prop
  const detailWithCollapse = isValidElement(detail)
    ? cloneElement(detail, { onCollapse: () => setIsDetailOpen(false) } as Record<string, unknown>)
    : detail;

  return (
    <div className="h-screen flex flex-col">
      {/* Header */}
      <header className="h-12 border-b flex items-center px-4 shrink-0 gap-4">
        <h1 className="text-lg font-semibold">OTel Playground</h1>
        <div className="flex-1" />
        {shareUrl && (
          <Button variant="outline" size="sm" onClick={handleCopyUrl}>
            Copy URL
          </Button>
        )}
        <Button size="sm" onClick={onSave} disabled={isSaving || !isDirty}>
          {isSaving ? 'Saving...' : 'Save'}
        </Button>
      </header>

      {/* Main content */}
      <Group orientation="horizontal" className="flex-1 min-h-0">
        {/* Left: Editor + Input */}
        <Panel defaultSize="30%" minSize="15%" maxSize="60%">
          <div className="flex flex-col h-full border-r">
            <div className="flex-1 min-h-0 border-b">{editor}</div>
            <div className="h-1/3 min-h-0">{input}</div>
          </div>
        </Panel>

        <Separator className="w-1 bg-border hover:bg-primary/50 transition-colors data-[resize-handle-active]:bg-primary/50" />

        {/* Right: Pipeline + Detail */}
        <Panel defaultSize="70%">
          <div className="h-full flex flex-col">
            {/* Pipeline visualization - takes remaining space */}
            <div className={`flex-1 min-h-0 ${isDetailOpen ? 'h-[30%]' : 'h-full'}`}>
              {pipeline}
            </div>

            {/* Detail panel with Collapsible */}
            <Collapsible
              open={isDetailOpen}
              onOpenChange={setIsDetailOpen}
              className="border-t"
            >
              {/* Always visible header/trigger */}
              <CollapsibleTrigger asChild>
                <div className="flex items-center justify-between px-3 py-2 bg-muted/30 cursor-pointer hover:bg-muted/50 transition-colors">
                  <span className="text-sm font-medium">Results</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                  >
                    {isDetailOpen ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronUp className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </CollapsibleTrigger>

              {/* Collapsible content - 70% height when expanded */}
              <CollapsibleContent className="h-[70vh] overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down">
                <div className="h-full overflow-auto">
                  {detailWithCollapse}
                </div>
              </CollapsibleContent>
            </Collapsible>
          </div>
        </Panel>
      </Group>
    </div>
  );
}
