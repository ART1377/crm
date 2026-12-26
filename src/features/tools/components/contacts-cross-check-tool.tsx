'use client';

import { RotateCcw, Users } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { useContactsCrossCheck } from '../hooks/use-contacts-cross-check';
import { ResultsSection } from './cross-check/results-section';
import { StatsCards } from './cross-check/stats-cards';
import { UploadSection } from './cross-check/upload-section';

export function ContactsCrossCheckTool() {
  const cc = useContactsCrossCheck();

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
                <Users size={16} />
              </span>
              <div>
                <CardTitle className="text-sm">فایل‌های مخاطبین</CardTitle>
                <p className="text-muted-foreground mt-1 text-xs">
                  دو فایل vCard بارگذاری کنید تا مخاطبین مشترک و یکتا را ببینید
                </p>
              </div>
            </div>
            {(cc.sourceA || cc.sourceB) && (
              <Button type="button" variant="ghost" size="sm" onClick={cc.reset}>
                <RotateCcw size={14} /> پاک کردن همه
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <UploadSection
            sourceA={cc.sourceA}
            sourceB={cc.sourceB}
            onFile={cc.loadFile}
            onClear={cc.clearFile}
          />
        </CardContent>
      </Card>

      {cc.bothLoaded ? (
        <>
          <StatsCards stats={cc.stats} />
          <Card>
            <CardContent className="p-4">
              <ResultsSection items={cc.items} stats={cc.stats} />
            </CardContent>
          </Card>
        </>
      ) : cc.sourceA || cc.sourceB ? (
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-muted-foreground text-sm">
              {cc.sourceA
                ? 'برای مشاهده تطبیق، فایل شخص دوم (B) را بارگذاری کنید'
                : 'برای مشاهده تطبیق، فایل شخص اول (A) را بارگذاری کنید'}
            </p>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
