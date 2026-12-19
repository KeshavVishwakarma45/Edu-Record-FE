import { Box, Typography } from '@mui/material';
import InboxOutlinedIcon from '@mui/icons-material/InboxOutlined';

export default function EmptyState({ title = 'Nothing here yet', description, action }) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        py: { xs: 4, sm: 5 },
        px: 2,
        minHeight: 180,
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 56,
          height: 56,
          mb: 2,
          borderRadius: 3,
          bgcolor: 'custom.softBlue',
          color: 'primary.main',
        }}
      >
        <InboxOutlinedIcon sx={{ fontSize: 28 }} aria-hidden="true" />
      </Box>

      <Typography
        component="h3"
        sx={{
          fontSize: 15,
          fontWeight: 600,
          lineHeight: 1.5,
          color: 'text.primary',
        }}
      >
        {title}
      </Typography>

      {description && (
        <Typography
          variant="body2"
          sx={{
            mt: 0.75,
            maxWidth: 380,
            lineHeight: 1.6,
            color: 'text.secondary',
          }}
        >
          {description}
        </Typography>
      )}

      {action && <Box sx={{ mt: 2.5 }}>{action}</Box>}
    </Box>
  );
}
