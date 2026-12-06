export interface ScheduleSlotView {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  room: string;
  status: string;
  order: number;
  studentName?: string;
  thesisTitle?: string;
  committeeName?: string;
  supervisorUserId?: string | null;
  committeeMemberUserIds?: string[];
}
