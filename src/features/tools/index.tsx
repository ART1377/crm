'use client';

import { useState } from 'react';

import { Users } from 'lucide-react';

import { PageHeader } from '@/components/shared/page-header';
import { PageWrapper } from '@/components/shared/page-wrapper';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { ContactsCrossCheckTool } from './components/contacts-cross-check-tool';

const TABS = [{ value: 'contacts-cross-check', label: 'تطبیق مخاطبین', icon: Users }] as const;

export function ToolsPage() {
  const [activeTab, setActiveTab] = useState('contacts-cross-check');

  return (
    <PageWrapper
      header={
        <PageHeader title="ابزارها" description="ابزارهای کاربردی برای مدیریت بهتر اطلاعات" />
      }
    >
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col space-y-6">
        <TabsList className="bg-muted/50 w-full flex-nowrap justify-start gap-1 overflow-x-auto rounded-lg p-1">
          {TABS.map(({ value, label, icon: Icon }) => (
            <TabsTrigger key={value} value={value} className="shrink-0 gap-1.5 px-3 py-1.5 text-xs">
              <Icon className="h-3.5 w-3.5" />
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="contacts-cross-check">
          <ContactsCrossCheckTool />
        </TabsContent>
      </Tabs>
    </PageWrapper>
  );
}
