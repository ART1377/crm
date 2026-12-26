export interface ParsedContact {
  phone: string;
  name: string;
}

/** یک "شخص" که ممکن است چند شماره و نام متفاوت در هر فایل داشته باشد. */
export interface CrossCheckPerson {
  id: string;
  phones: string[];
  nameA: string;
  nameB: string;
  inA: boolean;
  inB: boolean;
}

export interface CrossCheckSourceFile {
  fileName: string;
  contacts: ParsedContact[];
  loadedAt: number;
}

export type CrossCheckFilter = 'all' | 'onlyA' | 'onlyB' | 'shared';

export interface CrossCheckStats {
  totalA: number; // تعداد شماره‌های A
  totalB: number; // تعداد شماره‌های B
  shared: number; // تعداد اشخاص مشترک
  onlyA: number; // تعداد اشخاص فقط در A
  onlyB: number; // تعداد اشخاص فقط در B
  totalUnique: number; // تعداد کل اشخاص یکتا
}
