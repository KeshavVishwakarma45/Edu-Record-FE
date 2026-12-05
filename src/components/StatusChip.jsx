import { Chip } from '@mui/material';
import { DOCUMENT_STATUS_COLORS } from '@/constants/statuses';
import { STUDENT_STATUS_COLORS } from '@/constants/studentStatusColors';

export default function StatusChip({ status, color: colorOverride, variant }) {
  const color =
    colorOverride ?? STUDENT_STATUS_COLORS[status] ?? DOCUMENT_STATUS_COLORS[status] ?? 'default';

  return <Chip label={status || 'Unknown'} color={color} variant={variant} size="small" />;
}
