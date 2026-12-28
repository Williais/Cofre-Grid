export interface Income {
  id: string;
  title: string;
  amount: number;
  monthKey: string;
  receivedDate: string;
  ownerLabel: string;
  createdBy: string | null;
  createdAt: string;
}

export interface CreateIncomeInput {
  title: string;
  amount: number;
  monthKey: string;
  day: number;
  ownerLabel: string;
}
