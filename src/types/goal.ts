export type GoalMode = 'variable' | 'fixed';

export type GoalIconName =
  | 'piggy'
  | 'rocket'
  | 'shield'
  | 'car'
  | 'home'
  | 'plane'
  | 'laptop'
  | 'sparkles';

export interface DepositCell {
  id: string;
  value: number;
  completed: boolean;
  completedAt: string | null;
  completedBy?: string | null;
}

export interface Goal {
  id: string;
  title: string;
  targetAmount: number;
  mode: GoalMode;
  icon?: GoalIconName;
  color?: string;
  createdAt: string;
  cells: DepositCell[];
}
