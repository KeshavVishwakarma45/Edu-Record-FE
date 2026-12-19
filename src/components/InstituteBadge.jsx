import { Chip } from '@mui/material';
import { instituteColor } from '@/theme';

// Displays the institute identity using its configured institute colour.
export default function InstituteBadge({ shortCode }) {
  const color = instituteColor(shortCode);

  return (
    <Chip
      label={shortCode || 'Unknown'}
      size="small"
      sx={{
        height: 26,
        borderRadius: '999px',
        backgroundColor: color.background,
        color: color.text,
        fontSize: '0.7rem',
        fontWeight: 700,
        letterSpacing: '0.02em',
        lineHeight: 1,
        cursor: 'inherit',
        '& .MuiChip-label': {
          px: 1.25,
        },
        transition: 'none',
      }}
    />
  );
}
