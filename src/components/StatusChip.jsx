import { Chip } from '@mui/material';

import { DOCUMENT_STATUS_COLORS } from '@/constants/statuses';
import { STUDENT_STATUS_COLORS } from '@/constants/studentStatusColors';

const STATUS_STYLES = {
  success: {
    bgcolor: '#E8F5EC',
    color: '#247044',
    borderColor: '#C5E5D0',
  },
  info: {
    bgcolor: '#EAF3FC',
    color: '#245C91',
    borderColor: '#C9DDF2',
  },
  warning: {
    bgcolor: '#FBEEE4',
    color: '#A65A25',
    borderColor: '#F1D2BA',
  },
  error: {
    bgcolor: '#FCEBE7',
    color: '#B54732',
    borderColor: '#F2C9BE',
  },
  secondary: {
    bgcolor: '#EFF0F4',
    color: '#555D6B',
    borderColor: '#DADDE4',
  },
  default: {
    bgcolor: '#F2F3F5',
    color: '#4D5562',
    borderColor: '#E0E2E6',
  },
};

export default function StatusChip({ status, color: colorOverride, variant, sx = {} }) {
  const color =
    colorOverride ?? STUDENT_STATUS_COLORS[status] ?? DOCUMENT_STATUS_COLORS[status] ?? 'default';

  const statusStyle = STATUS_STYLES[color] ?? STATUS_STYLES.default;

  return (
    <Chip
      label={status || 'Unknown'}
      color={color}
      variant={variant}
      size="small"
      sx={{
        height: 26,
        borderRadius: '999px',
        fontSize: 12,
        fontWeight: 600,
        letterSpacing: '0.01em',
        border: '1px solid',
        borderColor: statusStyle.borderColor,
        bgcolor: statusStyle.bgcolor,
        color: statusStyle.color,
        '& .MuiChip-label': {
          px: 1.25,
          py: 0,
        },
        '& .MuiChip-icon': {
          color: 'inherit',
        },
        '& .MuiChip-deleteIcon': {
          color: 'inherit',
        },
        ...sx,
      }}
    />
  );
}
