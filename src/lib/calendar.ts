export const dayOfMonth = (month: number) => Math.round(((month - 1) * 365) / 12);

export const maturityDay = (members: number) => dayOfMonth(members + 1);
