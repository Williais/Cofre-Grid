export type BillKind = 'fixed' | 'variable' | 'installment' | 'one_time';

export type BillStatus = 'pending' | 'paid';

export type BillCategoryId =
  | 'moradia'
  | 'contas'
  | 'alimentacao'
  | 'transporte'
  | 'lazer'
  | 'saude'
  | 'compras'
  | 'outros';

export interface BillCategoryMeta {
  id: BillCategoryId;
  label: string;
  color: string;
}

export const BILL_CATEGORIES: BillCategoryMeta[] = [
  { id: 'moradia', label: 'Moradia', color: '#A855F7' },
  { id: 'contas', label: 'Contas', color: '#22D3EE' },
  { id: 'alimentacao', label: 'Alimentação', color: '#FBBF24' },
  { id: 'transporte', label: 'Transporte', color: '#38BDF8' },
  { id: 'lazer', label: 'Lazer', color: '#FB7185' },
  { id: 'saude', label: 'Saúde', color: '#34D399' },
  { id: 'compras', label: 'Compras', color: '#F97316' },
  { id: 'outros', label: 'Outros', color: '#94A3B8' },
];

export function getCategoryMeta(id: string): BillCategoryMeta {
  return (
    BILL_CATEGORIES.find((c) => c.id === id) ??
    BILL_CATEGORIES[BILL_CATEGORIES.length - 1]
  );
}

export interface Bill {
  id: string;
  title: string;
  kind: BillKind;
  category: BillCategoryId;
  ownerLabel: string;
  defaultAmount: number | null;
  dueDay: number;
  totalInstallments: number | null;
  startMonth: string;
  notifyBeforeDue: boolean;
  active: boolean;
  createdBy: string | null;
  createdAt: string;
}

export interface BillEntryWithBill {
  id: string;
  billId: string;
  monthKey: string;
  dueDate: string;
  installmentNumber: number | null;
  amount: number | null;
  status: BillStatus;
  paidAt: string | null;
  paidBy: string | null;
  bill: Bill;
}

export interface CreateBillInput {
  title: string;
  kind: BillKind;
  category: BillCategoryId;
  ownerLabel: string;
  defaultAmount: number | null;
  dueDay: number;
  totalInstallments: number | null;
  startMonth: string;
  notifyBeforeDue: boolean;
}
