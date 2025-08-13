export interface Theme {
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  textColor: string;
}

export interface Features {
  dashboard: boolean;
  members: boolean;
  bcEvents: boolean;
  settings: boolean;
}

export interface About {
  description: string;
}

export interface AppConfig {
  appName: string;
  groupName: string;
  theme: Theme;
  features: Features;
  about: About;
  auth?: {
    mode: 'guest' | 'registered' | 'unknown';
    userId?: string | null;
    email?: string | null;
  };
  guest?: {
    isUnlocked: boolean;
    passwordSet: boolean;
  };
}

export interface Member {
  id: string;
  name: string;
  phone: string;
  joinedDate: string;
}

export interface Winner {
  month: number;
  winnerMemberId: string;
  amount: number;
}

export interface Payment {
  month: number;
  memberId: string;
  amountPaid: number;
  paidOn: string;
}

export interface BCEvent {
  id: string;
  title: string;
  startDate: string;
  status: 'ongoing' | 'completed';
  totalMembers: number;
  monthlyContribution: number;
  winners: Winner[];
  payments: Payment[];
}

export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  Settings: undefined;
};

export type MainTabParamList = {
  Dashboard: undefined;
  Members: undefined;
  BCEvents: undefined;
};

