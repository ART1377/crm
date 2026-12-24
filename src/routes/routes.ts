export const ROUTES = {
  home: '/',
  leads: {
    list: '/leads',
    new: '/leads/new',
    detail: (id: string) => `/leads/${id}`,
  },
  tasks: '/tasks',
  templates: '/templates',
  settings: '/settings',
  preInvoices: {
    create: '/pre-invoices',
    list: '/pre-invoices/invoices',
    masterData: '/pre-invoices/master-data',
  },
} as const;
