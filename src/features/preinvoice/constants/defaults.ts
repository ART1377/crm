import type { InvoiceDraft, PartyDetails, SavedCompany, SavedUnit } from '../types/preinvoice';

export const EMPTY_PARTY: PartyDetails = {
  name: '',
  economicNumber: '',
  registrationNumber: '',
  postalCode: '',
  nationalId: '',
  address: '',
  phone: '',
};

export const EMPTY_INVOICE: InvoiceDraft = {
  invoiceNumber: '',
  issueDate: '',
  color: '#779ED7',
  outputTemplate: 'original',
  seller: { ...EMPTY_PARTY },
  buyer: { ...EMPTY_PARTY },
  items: [],
  notes: '',
  paymentCondition: 'unspecified',
};

export const MAX_VISIBLE_ITEMS = 10;
export const TAX_RATE = 0.1;

export const DEFAULT_COMPANIES: SavedCompany[] = [
  {
    id: 'seed-seller-orchid',
    role: 'seller',
    details: {
      name: 'شرکت ارکیده کاخ یکتا',
      economicNumber: '14008602273',
      registrationNumber: '552549',
      postalCode: '1988655100',
      nationalId: '14008602273',
      address:
        'استان تهران شهرستان شمیرانات بخش مرکزی شهر تجریش زعفرانیه خیابان آیت اله مکی بن بست گیاهی پلاک 6 طبقه همکف',
      phone: '',
    },
  },
  {
    id: 'seed-buyer-pars',
    role: 'buyer',
    details: {
      name: 'شرکت پارس همراه رسا',
      economicNumber: '14008930445',
      registrationNumber: '553402',
      postalCode: '1138933967',
      nationalId: '14008930445',
      address: 'تهران پاساژ چهارسو',
      phone: '',
    },
  },
];

export const DEFAULT_UNITS: SavedUnit[] = [
  'عدد',
  'دستگاه',
  'کیلوگرم',
  'گرم',
  'تن',
  'متر',
  'متر مربع',
  'متر مکعب',
  'لیتر',
  'بسته',
  'کارتن',
  'جعبه',
  'رول',
  'ست',
  'سرویس',
].map((value) => ({ id: `seed-unit-${value.replaceAll(' ', '-')}`, value }));
